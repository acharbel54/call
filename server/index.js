import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import AsteriskManager from 'asterisk-manager';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST']
  }
});

app.use(cors());
app.use(express.json());

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

const callCenterState = {
  activeCalls: new Map(),
  queuedCalls: new Map(),
  agents: new Map(),
  queueStats: {
    Sales: { total: 0, answered: 0, abandoned: 0, waitTimes: [] },
    Support: { total: 0, answered: 0, abandoned: 0, waitTimes: [] },
    Accounting: { total: 0, answered: 0, abandoned: 0, waitTimes: [] }
  }
};

let ami = null;

function connectToAMI() {
  const amiConfig = {
    port: process.env.AMI_PORT || 5038,
    host: process.env.AMI_HOST || 'localhost',
    username: process.env.AMI_USERNAME || 'admin',
    password: process.env.AMI_PASSWORD || 'secret',
    events: 'on'
  };

  ami = new AsteriskManager(
    amiConfig.port,
    amiConfig.host,
    amiConfig.username,
    amiConfig.password,
    true
  );

  ami.keepConnected();

  ami.on('managerevent', async (event) => {
    await handleAMIEvent(event);
  });

  ami.on('connect', () => {
    console.log('Connected to Asterisk AMI');
    io.emit('ami-status', { connected: true });
  });

  ami.on('disconnect', () => {
    console.log('Disconnected from Asterisk AMI');
    io.emit('ami-status', { connected: false });
  });

  ami.on('error', (err) => {
    console.error('AMI Error:', err);
  });
}

async function handleAMIEvent(event) {
  try {
    switch (event.event) {
      case 'QueueCallerJoin':
        await handleQueueJoin(event);
        break;
      case 'AgentConnect':
        await handleAgentConnect(event);
        break;
      case 'AgentComplete':
        await handleAgentComplete(event);
        break;
      case 'QueueCallerAbandon':
        await handleQueueAbandon(event);
        break;
      case 'AgentCalled':
        await handleAgentCalled(event);
        break;
      case 'QueueMemberStatus':
        await handleAgentStatus(event);
        break;
      case 'Hangup':
        await handleHangup(event);
        break;
      case 'Newchannel':
        await handleNewChannel(event);
        break;
    }
  } catch (error) {
    console.error('Error handling AMI event:', error);
  }
}

async function handleQueueJoin(event) {
  const callId = event.uniqueid;
  const queue = event.queue;
  const callerNumber = event.calleridnum;

  const call = {
    callId,
    callerNumber,
    queue,
    status: 'queued',
    waitStart: new Date(),
    position: parseInt(event.position || 1)
  };

  callCenterState.queuedCalls.set(callId, call);
  callCenterState.queueStats[queue].total++;

  await supabase.from('calls').insert({
    call_id: callId,
    caller_number: callerNumber,
    queue: queue,
    status: 'queued',
    wait_start: new Date().toISOString()
  });

  emitDashboardUpdate();
}

async function handleAgentConnect(event) {
  const callId = event.uniqueid;
  const agentExtension = event.membername;
  const queue = event.queue;
  const holdTime = parseInt(event.holdtime || 0);

  const call = callCenterState.queuedCalls.get(callId);
  if (call) {
    call.status = 'active';
    call.answeredAt = new Date();
    call.queueTime = holdTime;
    call.agentExtension = agentExtension;

    callCenterState.activeCalls.set(callId, call);
    callCenterState.queuedCalls.delete(callId);
    callCenterState.queueStats[queue].answered++;
    callCenterState.queueStats[queue].waitTimes.push(holdTime);

    const { data: agent } = await supabase
      .from('agents')
      .select('id')
      .eq('extension', agentExtension)
      .maybeSingle();

    await supabase
      .from('calls')
      .update({
        status: 'active',
        agent_id: agent?.id,
        answered_at: new Date().toISOString(),
        queue_time: holdTime
      })
      .eq('call_id', callId);

    if (agent) {
      await supabase
        .from('agents')
        .update({
          status: 'busy',
          current_call_id: callId,
          updated_at: new Date().toISOString()
        })
        .eq('id', agent.id);
    }
  }

  emitDashboardUpdate();
}

async function handleAgentComplete(event) {
  const callId = event.uniqueid;
  const agentExtension = event.membername;
  const talkTime = parseInt(event.talktime || 0);

  const call = callCenterState.activeCalls.get(callId);
  if (call) {
    call.status = 'completed';
    call.endedAt = new Date();
    call.talkTime = talkTime;

    callCenterState.activeCalls.delete(callId);

    const { data: agent } = await supabase
      .from('agents')
      .select('id')
      .eq('extension', agentExtension)
      .maybeSingle();

    await supabase
      .from('calls')
      .update({
        status: 'completed',
        ended_at: new Date().toISOString(),
        talk_time: talkTime
      })
      .eq('call_id', callId);

    if (agent) {
      await supabase
        .from('agents')
        .update({
          status: 'available',
          current_call_id: null,
          updated_at: new Date().toISOString()
        })
        .eq('id', agent.id);
    }
  }

  emitDashboardUpdate();
}

async function handleQueueAbandon(event) {
  const callId = event.uniqueid;
  const queue = event.queue;
  const holdTime = parseInt(event.holdtime || 0);

  const call = callCenterState.queuedCalls.get(callId);
  if (call) {
    call.status = 'abandoned';
    call.endedAt = new Date();
    call.queueTime = holdTime;

    callCenterState.queuedCalls.delete(callId);
    callCenterState.queueStats[queue].abandoned++;

    await supabase
      .from('calls')
      .update({
        status: 'abandoned',
        ended_at: new Date().toISOString(),
        queue_time: holdTime
      })
      .eq('call_id', callId);
  }

  emitDashboardUpdate();
}

async function handleAgentStatus(event) {
  const agentExtension = event.name;
  const status = getAgentStatus(event.status, event.paused);

  const { data: agent } = await supabase
    .from('agents')
    .select('*')
    .eq('extension', agentExtension)
    .maybeSingle();

  if (agent) {
    await supabase
      .from('agents')
      .update({
        status: status,
        updated_at: new Date().toISOString()
      })
      .eq('extension', agentExtension);
  }

  emitDashboardUpdate();
}

async function handleHangup(event) {
  const callId = event.uniqueid;

  if (callCenterState.activeCalls.has(callId)) {
    await handleAgentComplete({ uniqueid: callId, talktime: 0 });
  }
}

async function handleNewChannel(event) {
  console.log('New channel:', event.channel);
}

async function handleAgentCalled(event) {
  console.log('Agent called:', event);
}

function getAgentStatus(status, paused) {
  if (paused === '1') return 'paused';
  if (status === '1') return 'available';
  return 'unavailable';
}

function emitDashboardUpdate() {
  const dashboardData = {
    activeCalls: Array.from(callCenterState.activeCalls.values()),
    queuedCalls: Array.from(callCenterState.queuedCalls.values()),
    queueStats: calculateQueueStats(),
    timestamp: new Date().toISOString()
  };

  io.emit('dashboard-update', dashboardData);
}

function calculateQueueStats() {
  const stats = {};

  for (const [queue, data] of Object.entries(callCenterState.queueStats)) {
    const avgWaitTime = data.waitTimes.length > 0
      ? Math.round(data.waitTimes.reduce((a, b) => a + b, 0) / data.waitTimes.length)
      : 0;

    stats[queue] = {
      total: data.total,
      answered: data.answered,
      abandoned: data.abandoned,
      avgWaitTime,
      inQueue: Array.from(callCenterState.queuedCalls.values())
        .filter(call => call.queue === queue).length
    };
  }

  return stats;
}

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    amiConnected: ami?.isConnected() || false
  });
});

app.get('/api/dashboard', async (req, res) => {
  try {
    const { data: agents } = await supabase
      .from('agents')
      .select('*')
      .order('name');

    const { data: activeCalls } = await supabase
      .from('calls')
      .select('*')
      .eq('status', 'active');

    const { data: queuedCalls } = await supabase
      .from('calls')
      .select('*')
      .eq('status', 'queued');

    res.json({
      agents: agents || [],
      activeCalls: activeCalls || [],
      queuedCalls: queuedCalls || [],
      queueStats: calculateQueueStats()
    });
  } catch (error) {
    console.error('Error fetching dashboard data:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard data' });
  }
});

app.post('/api/simulate-call', async (req, res) => {
  const { queue, callerNumber } = req.body;
  const callId = `SIM-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

  await handleQueueJoin({
    uniqueid: callId,
    queue: queue || 'Sales',
    calleridnum: callerNumber || `555-${Math.floor(1000 + Math.random() * 9000)}`,
    position: 1
  });

  res.json({ success: true, callId });
});

app.post('/api/simulate-answer', async (req, res) => {
  const { callId, agentExtension } = req.body;

  if (!callCenterState.queuedCalls.has(callId)) {
    return res.status(404).json({ error: 'Call not found in queue' });
  }

  const call = callCenterState.queuedCalls.get(callId);
  const holdTime = Math.floor((new Date() - call.waitStart) / 1000);

  await handleAgentConnect({
    uniqueid: callId,
    queue: call.queue,
    membername: agentExtension || '101',
    holdtime: holdTime
  });

  res.json({ success: true });
});

app.post('/api/simulate-hangup', async (req, res) => {
  const { callId } = req.body;

  if (callCenterState.activeCalls.has(callId)) {
    const call = callCenterState.activeCalls.get(callId);
    const talkTime = Math.floor((new Date() - call.answeredAt) / 1000);

    await handleAgentComplete({
      uniqueid: callId,
      membername: call.agentExtension,
      talktime: talkTime
    });

    res.json({ success: true, type: 'completed' });
  } else if (callCenterState.queuedCalls.has(callId)) {
    const call = callCenterState.queuedCalls.get(callId);
    const holdTime = Math.floor((new Date() - call.waitStart) / 1000);

    await handleQueueAbandon({
      uniqueid: callId,
      queue: call.queue,
      holdtime: holdTime
    });

    res.json({ success: true, type: 'abandoned' });
  } else {
    res.status(404).json({ error: 'Call not found' });
  }
});

io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  socket.emit('dashboard-update', {
    activeCalls: Array.from(callCenterState.activeCalls.values()),
    queuedCalls: Array.from(callCenterState.queuedCalls.values()),
    queueStats: calculateQueueStats(),
    timestamp: new Date().toISOString()
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 3001;

httpServer.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);

  if (process.env.AMI_ENABLED !== 'false') {
    connectToAMI();
  } else {
    console.log('AMI connection disabled. Using simulation mode.');
  }
});
