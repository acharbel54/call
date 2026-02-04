import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import AsteriskManager from 'asterisk-manager';
import { createClient } from '@supabase/supabase-js';
import { 
  loginAgent, 
  registerAgent, 
  logoutAgent, 
  getAgentProfile, 
  authenticateToken, 
  requireAdmin,
  cleanupExpiredSessions,
  hashPassword,
  verifyToken
} from './auth.js';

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

// Enhanced AMI connection with better error handling and debugging
function connectToAMI() {
  const amiConfig = {
    port: process.env.AMI_PORT || 5038,
    host: process.env.AMI_HOST || 'localhost',
    username: process.env.AMI_USERNAME || 'admin',
    password: process.env.AMI_PASSWORD || 'secret',
    events: 'on'
  };

  console.log(`🔌 Attempting AMI connection to ${amiConfig.host}:${amiConfig.port} as ${amiConfig.username}`);

  ami = new AsteriskManager(
    amiConfig.port,
    amiConfig.host,
    amiConfig.username,
    amiConfig.password,
    true
  );

  ami.keepConnected();

  ami.on('managerevent', async (event) => {
    // Log all events for debugging
    if (process.env.AMI_DEBUG === 'true') {
      console.log('🔍 AMI Event:', event.event, event);
    }
    await handleAMIEvent(event);
  });

  ami.on('connect', () => {
    console.log('✅ Connected to Asterisk AMI successfully');
    console.log('📡 Listening for real-time call center events...');
    io.emit('ami-status', { connected: true, timestamp: new Date().toISOString() });
    
    // Send initial status
    sendAMIStatus();
  });

  ami.on('disconnect', () => {
    console.log('❌ Disconnected from Asterisk AMI');
    io.emit('ami-status', { connected: false, timestamp: new Date().toISOString() });
  });

  ami.on('error', (err) => {
    console.error('💥 AMI Connection Error:', err.message);
    console.log('🔄 Will attempt to reconnect automatically...');
  });

  ami.on('response', (response) => {
    if (process.env.AMI_DEBUG === 'true') {
      console.log('📨 AMI Response:', response);
    }
  });
}

// Send AMI status and queue information
async function sendAMIStatus() {
  if (!ami || !ami.isConnected()) return;

  try {
    // Get queue status
    ami.action({
      action: 'QueueStatus'
    }, (err, res) => {
      if (err) {
        console.error('Error getting queue status:', err);
        return;
      }
      console.log('📊 Queue status retrieved successfully');
    });

    // Get SIP peers status
    ami.action({
      action: 'SIPpeers'
    }, (err, res) => {
      if (err) {
        console.error('Error getting SIP peers:', err);
        return;
      }
      console.log('📞 SIP peers status retrieved successfully');
    });

  } catch (error) {
    console.error('Error sending AMI status:', error);
  }
}

async function handleAMIEvent(event) {
  try {
    // Log ALL events for debugging
    if (process.env.AMI_DEBUG === 'true') {
      console.log(`🔍 AMI Event: ${event.event}`, event);
    }
    
    // Log important events (including direct calls)
    const importantEvents = [
      'QueueCallerJoin', 'AgentConnect', 'AgentComplete', 'QueueCallerAbandon', 'QueueMemberStatus',
      'Newchannel', 'Dial', 'DialBegin', 'DialEnd', 'Bridge', 'Hangup'
    ];
    if (importantEvents.includes(event.event)) {
      console.log(`🎯 Processing ${event.event}:`, {
        event: event.event,
        channel: event.channel,
        caller: event.calleridnum,
        destination: event.destination || event.dialstring,
        uniqueid: event.uniqueid
      });
    }

    switch (event.event) {
      // Queue-based calls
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
      case 'QueueMemberAdded':
        await handleQueueMemberAdded(event);
        break;
      case 'QueueMemberRemoved':
        await handleQueueMemberRemoved(event);
        break;
      
      // Direct SIP calls
      case 'Newchannel':
        await handleNewChannel(event);
        break;
      case 'Dial':
      case 'DialBegin':
        await handleDialBegin(event);
        break;
      case 'DialEnd':
        await handleDialEnd(event);
        break;
      case 'Bridge':
        await handleBridge(event);
        break;
      case 'Hangup':
        await handleHangup(event);
        break;
      
      // SIP peer status
      case 'PeerStatus':
        await handlePeerStatus(event);
        break;
      case 'Registry':
        await handleRegistry(event);
        break;
      
      // Add more events as needed
      default:
        // Log unknown events for debugging
        if (process.env.AMI_DEBUG === 'true') {
          console.log(`🔍 Unhandled AMI event: ${event.event}`);
        }
    }
  } catch (error) {
    console.error(`💥 Error handling AMI event ${event.event}:`, error);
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

  console.log(`📞 Call ${callId} joined queue ${queue} from ${callerNumber}`);
  emitDashboardUpdate();

  // 🔥 NEW: Automatically try to route the call to an available agent
  setTimeout(() => tryRouteCallToAgent(callId), 1000); // Small delay to ensure database consistency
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

    console.log(`✅ Agent ${agentExtension} connected to call ${callId} (waited ${holdTime}s)`);

    // 🔥 NEW: Auto-complete call after realistic duration (30-120 seconds)
    const callDuration = 30000 + Math.random() * 90000; // 30-120 seconds
    setTimeout(() => autoCompleteCall(callId), callDuration);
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

      console.log(`✅ Agent ${agentExtension} is now available - checking for waiting calls`);
      
      // 🔥 NEW: Try to route waiting calls to the now-available agent
      setTimeout(() => tryRouteWaitingCalls(), 500);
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
  // Handle direct SIP calls (not queue calls)
  if (event.channel && event.channel.includes('SIP/')) {
    const extension = extractExtensionFromChannel(event.channel);
    const callerNum = event.calleridnum || extension;
    
    console.log('📞 New SIP channel detected:', {
      channel: event.channel,
      extension: extension,
      caller: callerNum,
      uniqueid: event.uniqueid,
      state: event.channelstate,
      stateDesc: event.channelstatedesc,
      context: event.context,
      exten: event.exten
    });
    
    // TEMPORARILY REMOVE ALL FILTERS - CREATE ALL CALLS FOR DEBUGGING
    const callId = event.uniqueid;
    
    // Check if call already exists to avoid duplicates
    if (!callCenterState.activeCalls.has(callId)) {
      const call = {
        callId,
        callerNumber: callerNum,
        calledNumber: event.exten || extension, // Who is being called
        queue: 'Direct',
        status: 'ringing',
        waitStart: new Date(),
        channel: event.channel,
        extension: extension
      };
      
      console.log(`📝 Creating call entry: ${callerNum} → ${call.calledNumber} (${callId})`);
      
      // Store in active calls
      callCenterState.activeCalls.set(callId, call);
      
      // Add to database (ignore database errors for now)
      try {
        await supabase.from('calls').insert({
          call_id: callId,
          caller_number: callerNum,
          queue: 'Direct',
          status: 'ringing',
          wait_start: new Date().toISOString()
        });
      } catch (dbError) {
        console.log('⚠️ Database insert failed (continuing anyway):', dbError.message);
      }
      
      emitDashboardUpdate();
    }
  }
}

async function handleDialBegin(event) {
  console.log('📞 Dial begin:', {
    channel: event.channel,
    destination: event.destination,
    dialstring: event.dialstring,
    calleridnum: event.calleridnum,
    uniqueid: event.uniqueid
  });
  
  const callId = event.uniqueid;
  const call = callCenterState.activeCalls.get(callId);
  
  if (call) {
    call.status = 'ringing';
    call.destination = event.destination || event.dialstring;
    
    // Extract called party from destination
    const calledParty = extractExtensionFromDestination(event.destination || event.dialstring);
    if (calledParty) {
      call.calledNumber = calledParty;
      call.calledExtension = calledParty;
    }
    
    await supabase
      .from('calls')
      .update({
        status: 'ringing',
        called_number: call.calledNumber,
        updated_at: new Date().toISOString()
      })
      .eq('call_id', callId);
      
    emitDashboardUpdate();
  }
}

async function handleDialEnd(event) {
  console.log('📞 Dial end:', {
    channel: event.channel,
    dialstatus: event.dialstatus,
    uniqueid: event.uniqueid
  });
  
  const callId = event.uniqueid;
  const call = callCenterState.activeCalls.get(callId);
  
  if (call) {
    if (event.dialstatus === 'ANSWER') {
      call.status = 'active';
      call.answeredAt = new Date();
      
      await supabase
        .from('calls')
        .update({
          status: 'active',
          answered_at: new Date().toISOString()
        })
        .eq('call_id', callId);
    } else {
      // Call failed or was rejected
      call.status = 'failed';
      call.endedAt = new Date();
      
      await supabase
        .from('calls')
        .update({
          status: 'failed',
          ended_at: new Date().toISOString()
        })
        .eq('call_id', callId);
        
      // Remove from active calls
      callCenterState.activeCalls.delete(callId);
    }
    
    emitDashboardUpdate();
  }
}

async function handleBridge(event) {
  console.log('🌉 Bridge event (call answered):', {
    channel1: event.channel1,
    channel2: event.channel2,
    uniqueid1: event.uniqueid1,
    uniqueid2: event.uniqueid2,
    bridgestate: event.bridgestate
  });
  
  // When bridge starts, the call is actually answered
  if (event.bridgestate === 'Link') {
    const callId1 = event.uniqueid1;
    const callId2 = event.uniqueid2;
    
    for (const callId of [callId1, callId2]) {
      const call = callCenterState.activeCalls.get(callId);
      if (call && call.status === 'ringing') {
        console.log(`✅ Call ${callId} answered - changing status from ringing to active`);
        
        call.status = 'active';
        call.answeredAt = new Date();
        
        // Calculate wait time for statistics
        const waitTime = Math.floor((call.answeredAt.getTime() - new Date(call.waitStart).getTime()) / 1000);
        call.waitTime = waitTime;
        
        await supabase
          .from('calls')
          .update({
            status: 'active',
            answered_at: call.answeredAt.toISOString(),
            queue_time: waitTime
          })
          .eq('call_id', callId);
      }
    }
    
    emitDashboardUpdate();
  }
}

async function handleAgentCalled(event) {
  console.log('📞 Agent being called:', {
    agent: event.membername || event.interface,
    queue: event.queue,
    caller: event.calleridnum,
    uniqueid: event.uniqueid
  });
  
  // Update call status to "ringing"
  const callId = event.uniqueid;
  const call = callCenterState.queuedCalls.get(callId);
  
  if (call) {
    call.status = 'ringing';
    call.agentExtension = event.membername || event.interface;
    
    await supabase
      .from('calls')
      .update({
        status: 'ringing',
        updated_at: new Date().toISOString()
      })
      .eq('call_id', callId);
      
    emitDashboardUpdate();
  }
}

async function handleQueueMemberAdded(event) {
  console.log('➕ Queue member added:', {
    queue: event.queue,
    interface: event.interface,
    membername: event.membername
  });
  
  // Update agent status in database if needed
  const extension = extractExtensionFromInterface(event.interface);
  if (extension) {
    await updateAgentStatusByExtension(extension, 'available');
  }
  
  emitDashboardUpdate();
}

async function handleQueueMemberRemoved(event) {
  console.log('➖ Queue member removed:', {
    queue: event.queue,
    interface: event.interface,
    membername: event.membername
  });
  
  // Update agent status in database if needed
  const extension = extractExtensionFromInterface(event.interface);
  if (extension) {
    await updateAgentStatusByExtension(extension, 'unavailable');
  }
  
  emitDashboardUpdate();
}

async function handlePeerStatus(event) {
  console.log('📡 Peer status change:', {
    peer: event.peer,
    peerstatus: event.peerstatus,
    address: event.address
  });
  
  // Update agent availability based on SIP registration
  const extension = extractExtensionFromPeer(event.peer);
  if (extension) {
    const status = event.peerstatus === 'Registered' ? 'available' : 'unavailable';
    await updateAgentStatusByExtension(extension, status);
    emitDashboardUpdate();
  }
}

async function handleRegistry(event) {
  console.log('📋 Registry event:', {
    domain: event.domain,
    username: event.username,
    status: event.status
  });
}

// Helper functions
function extractExtensionFromInterface(interfaceName) {
  // Extract extension from SIP/101 or SIP/syndaw format
  const match = interfaceName?.match(/SIP\/(\w+)/);
  return match ? match[1] : null;
}

function extractExtensionFromPeer(peer) {
  // Extract extension from SIP/101 or SIP/syndaw format
  const match = peer?.match(/SIP\/(\w+)/);
  return match ? match[1] : null;
}

function extractExtensionFromChannel(channel) {
  // Extract extension from SIP/syndaw-00000001 format
  const match = channel?.match(/SIP\/(\w+)-/);
  return match ? match[1] : null;
}

function extractExtensionFromDestination(destination) {
  // Extract extension from SIP/syndaw2 or syndaw2 format
  if (!destination) return null;
  const match = destination.match(/(?:SIP\/)?(\w+)/);
  return match ? match[1] : null;
}

async function updateAgentStatusByExtension(extension, status) {
  try {
    const { data: agent } = await supabase
      .from('agents')
      .select('id, name')
      .eq('extension', extension)
      .maybeSingle();

    if (agent) {
      await supabase
        .from('agents')
        .update({
          status: status,
          updated_at: new Date().toISOString()
        })
        .eq('extension', extension);
        
      console.log(`📊 Agent ${agent.name} (${extension}) status updated to: ${status}`);
    }
  } catch (error) {
    console.error(`Error updating agent status for extension ${extension}:`, error);
  }
}

function getAgentStatus(status, paused) {
  if (paused === '1') return 'paused';
  if (status === '1') return 'available';
  return 'unavailable';
}

// 🔥 NEW: Automatic call routing logic
async function tryRouteCallToAgent(callId) {
  try {
    const call = callCenterState.queuedCalls.get(callId);
    if (!call || call.status !== 'queued') {
      console.log(`⚠️  Call ${callId} not found or not queued, skipping routing`);
      return;
    }

    console.log(`🔍 Looking for available agent for call ${callId} in queue ${call.queue}`);

    // Find available agents for this queue
    const { data: availableAgents } = await supabase
      .from('agents')
      .select('*')
      .eq('status', 'available')
      .is('current_call_id', null);

    console.log(`📊 Found ${availableAgents?.length || 0} available agents:`, 
      availableAgents?.map(a => `${a.name} (${a.extension})`).join(', ') || 'none');

    if (!availableAgents || availableAgents.length === 0) {
      console.log(`❌ No available agents found for call ${callId}. Call remains in queue.`);
      console.log(`💡 Reason: All agents are busy, paused, or unavailable`);
      
      // Log current agent statuses for debugging
      const { data: allAgents } = await supabase.from('agents').select('name, extension, status, current_call_id');
      console.log(`📋 Current agent statuses:`, allAgents?.map(a => 
        `${a.name} (${a.extension}): ${a.status}${a.current_call_id ? ` - handling call ${a.current_call_id}` : ''}`
      ).join(', '));
      
      return;
    }

    // For demo purposes, any available agent can handle any queue
    // In production, you might want queue-specific agent assignments
    const selectedAgent = availableAgents[0]; // Take first available agent
    
    console.log(`✅ Routing call ${callId} to agent ${selectedAgent.name} (${selectedAgent.extension})`);

    // Calculate hold time
    const holdTime = Math.floor((new Date() - call.waitStart) / 1000);

    // Route the call to the agent
    await handleAgentConnect({
      uniqueid: callId,
      queue: call.queue,
      membername: selectedAgent.extension,
      holdtime: holdTime
    });

    console.log(`📞 Call ${callId} successfully routed to agent ${selectedAgent.extension} after ${holdTime}s wait`);

  } catch (error) {
    console.error(`❌ Error routing call ${callId}:`, error);
  }
}

// 🔥 NEW: Auto-complete calls after realistic duration
async function autoCompleteCall(callId) {
  try {
    const call = callCenterState.activeCalls.get(callId);
    if (!call || call.status !== 'active') {
      console.log(`⚠️  Call ${callId} not found or not active, skipping auto-completion`);
      return;
    }

    const talkTime = Math.floor((new Date() - call.answeredAt) / 1000);
    
    console.log(`🏁 Auto-completing call ${callId} after ${talkTime}s talk time`);

    await handleAgentComplete({
      uniqueid: callId,
      membername: call.agentExtension,
      talktime: talkTime
    });

  } catch (error) {
    console.error(`❌ Error auto-completing call ${callId}:`, error);
  }
}

// 🔥 NEW: Route waiting calls when agents become available
async function tryRouteWaitingCalls() {
  try {
    const waitingCalls = Array.from(callCenterState.queuedCalls.values());
    
    if (waitingCalls.length === 0) {
      console.log(`💡 No calls waiting in queue`);
      return;
    }

    console.log(`🔍 Checking ${waitingCalls.length} waiting calls for available agents`);

    // Sort calls by wait time (oldest first)
    waitingCalls.sort((a, b) => new Date(a.waitStart) - new Date(b.waitStart));

    // Try to route each waiting call
    for (const call of waitingCalls) {
      if (call.status === 'queued') {
        await tryRouteCallToAgent(call.callId);
        // Small delay between routing attempts
        await new Promise(resolve => setTimeout(resolve, 200));
      }
    }

  } catch (error) {
    console.error(`❌ Error routing waiting calls:`, error);
  }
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

  // Calculate stats for predefined queues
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

  // Calculate stats for Direct calls (real-time)
  const directCalls = Array.from(callCenterState.activeCalls.values())
    .filter(call => call.queue === 'Direct');
  
  const directQueuedCalls = Array.from(callCenterState.queuedCalls.values())
    .filter(call => call.queue === 'Direct');

  if (directCalls.length > 0 || directQueuedCalls.length > 0) {
    // Calculate average wait time for direct calls
    const allDirectCalls = [...directCalls, ...directQueuedCalls];
    const waitTimes = allDirectCalls
      .filter(call => call.status === 'ringing' || call.answeredAt)
      .map(call => {
        if (call.answeredAt) {
          return Math.floor((new Date(call.answeredAt).getTime() - new Date(call.waitStart).getTime()) / 1000);
        } else {
          return Math.floor((new Date().getTime() - new Date(call.waitStart).getTime()) / 1000);
        }
      });

    const avgWaitTime = waitTimes.length > 0
      ? Math.round(waitTimes.reduce((a, b) => a + b, 0) / waitTimes.length)
      : 0;

    stats['Direct'] = {
      total: allDirectCalls.length,
      answered: directCalls.filter(call => call.status === 'active').length,
      abandoned: 0, // Direct calls don't get abandoned the same way
      avgWaitTime,
      inQueue: directCalls.filter(call => call.status === 'ringing').length
    };
  }

  return stats;
}

app.get('/api/health', (req, res) => {
  const amiConnected = ami?.isConnected() || false;
  
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    amiConnected,
    amiConfig: {
      host: process.env.AMI_HOST || 'localhost',
      port: process.env.AMI_PORT || 5038,
      username: process.env.AMI_USERNAME || 'admin',
      enabled: process.env.AMI_ENABLED !== 'false'
    },
    callCenterState: {
      activeCalls: callCenterState.activeCalls.size,
      queuedCalls: callCenterState.queuedCalls.size,
      totalAgents: callCenterState.agents.size
    }
  });
});

// New endpoint to test AMI actions
app.post('/api/ami/test', async (req, res) => {
  if (!ami || !ami.isConnected()) {
    return res.status(503).json({ 
      error: 'AMI not connected',
      connected: false 
    });
  }

  try {
    // Test AMI with a simple command
    ami.action({
      action: 'Ping'
    }, (err, response) => {
      if (err) {
        console.error('AMI Ping error:', err);
        return res.status(500).json({ 
          error: 'AMI command failed',
          details: err.message 
        });
      }
      
      console.log('✅ AMI Ping successful:', response);
      res.json({
        success: true,
        connected: true,
        response: response,
        timestamp: new Date().toISOString()
      });
    });
  } catch (error) {
    console.error('AMI test error:', error);
    res.status(500).json({ 
      error: 'AMI test failed',
      details: error.message 
    });
  }
});

// Get queue status from AMI
app.get('/api/ami/queues', async (req, res) => {
  if (!ami || !ami.isConnected()) {
    return res.status(503).json({ 
      error: 'AMI not connected' 
    });
  }

  try {
    ami.action({
      action: 'QueueStatus'
    }, (err, response) => {
      if (err) {
        return res.status(500).json({ 
          error: 'Failed to get queue status',
          details: err.message 
        });
      }
      
      res.json({
        success: true,
        queues: response,
        timestamp: new Date().toISOString()
      });
    });
  } catch (error) {
    res.status(500).json({ 
      error: 'Queue status request failed',
      details: error.message 
    });
  }
});

// Get SIP peers from AMI
app.get('/api/ami/peers', async (req, res) => {
  if (!ami || !ami.isConnected()) {
    return res.status(503).json({ 
      error: 'AMI not connected' 
    });
  }

  try {
    ami.action({
      action: 'SIPpeers'
    }, (err, response) => {
      if (err) {
        return res.status(500).json({ 
          error: 'Failed to get SIP peers',
          details: err.message 
        });
      }
      
      res.json({
        success: true,
        peers: response,
        timestamp: new Date().toISOString()
      });
    });
  } catch (error) {
    res.status(500).json({ 
      error: 'SIP peers request failed',
      details: error.message 
    });
  }
});

// 🔐 Authentication Endpoints

// Login endpoint
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email et mot de passe requis' });
  }

  const result = await loginAgent(email, password);
  
  if (result.success) {
    console.log(`✅ Connexion réussie: ${result.agent.name} (${result.agent.email})`);
    res.json({
      success: true,
      token: result.token,
      agent: result.agent
    });
  } else {
    console.log(`❌ Échec de connexion: ${email} - ${result.error}`);
    res.status(401).json({ error: result.error });
  }
});

// Register endpoint (admin only)
app.post('/api/register', authenticateToken, requireAdmin, async (req, res) => {
  const { name, email, password, department, phone, role } = req.body;

  if (!name || !email || !password || !department) {
    return res.status(400).json({ 
      error: 'Nom, email, mot de passe et département requis' 
    });
  }

  const result = await registerAgent({
    name,
    email,
    password,
    department,
    phone,
    role: role || 'agent'
  });

  if (result.success) {
    console.log(`✅ Nouvel agent créé: ${result.agent.name} (${result.agent.extension})`);
    res.json({
      success: true,
      agent: result.agent
    });
  } else {
    console.log(`❌ Échec création agent: ${email} - ${result.error}`);
    res.status(400).json({ error: result.error });
  }
});

// Logout endpoint
app.post('/api/logout', authenticateToken, async (req, res) => {
  const token = req.headers['authorization']?.split(' ')[1];
  
  const result = await logoutAgent(token);
  
  if (result.success) {
    console.log(`✅ Déconnexion réussie: ${req.user.name}`);
    res.json({ success: true, message: 'Déconnexion réussie' });
  } else {
    res.status(400).json({ error: result.error });
  }
});

// Get current user profile
app.get('/api/me', authenticateToken, async (req, res) => {
  const result = await getAgentProfile(req.user.id);
  
  if (result.success) {
    res.json({
      success: true,
      agent: result.agent
    });
  } else {
    res.status(404).json({ error: result.error });
  }
});

// Update agent status (for manual status changes)
app.post('/api/agent/status', authenticateToken, async (req, res) => {
  const { status, pause_reason } = req.body;
  
  if (!['available', 'paused', 'unavailable'].includes(status)) {
    return res.status(400).json({ error: 'Statut invalide' });
  }

  try {
    const updateData = { 
      status, 
      updated_at: new Date().toISOString() 
    };
    
    if (status === 'paused' && pause_reason) {
      updateData.pause_reason = pause_reason;
    } else {
      updateData.pause_reason = null;
    }

    await supabase
      .from('agents')
      .update(updateData)
      .eq('id', req.user.id);

    console.log(`📊 Statut mis à jour: ${req.user.name} → ${status}`);
    res.json({ success: true, status });
    
    // Emit status change to dashboard
    emitDashboardUpdate();
    
  } catch (error) {
    console.error('Erreur mise à jour statut:', error);
    res.status(500).json({ error: 'Erreur interne du serveur' });
  }
});

// Get agent call history
app.get('/api/agent/calls', authenticateToken, async (req, res) => {
  try {
    const { data: calls, error } = await supabase
      .from('calls')
      .select('*')
      .eq('agent_id', req.user.id)
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) throw error;

    res.json({
      success: true,
      calls: calls || []
    });

  } catch (error) {
    console.error('Erreur récupération historique:', error);
    res.status(500).json({ error: 'Erreur interne du serveur' });
  }
});

// Add call note
app.post('/api/calls/:callId/notes', authenticateToken, async (req, res) => {
  const { callId } = req.params;
  const { note } = req.body;

  if (!note || note.trim().length === 0) {
    return res.status(400).json({ error: 'Note requise' });
  }

  try {
    const { data, error } = await supabase
      .from('call_notes')
      .insert({
        call_id: callId,
        agent_id: req.user.id,
        note: note.trim()
      })
      .select()
      .single();

    if (error) throw error;

    console.log(`📝 Note ajoutée par ${req.user.name} pour l'appel ${callId}`);
    res.json({
      success: true,
      note: data
    });

  } catch (error) {
    console.error('Erreur ajout note:', error);
    res.status(500).json({ error: 'Erreur interne du serveur' });
  }
});

// Initialize default admin password if needed
async function initializeDefaultPasswords() {
  try {
    // Check if admin already has a proper password
    const { data: admin } = await supabase
      .from('agents')
      .select('password_hash')
      .eq('email', 'awa.diop@callcenter.sn')
      .single();

    if (admin && admin.password_hash === '$2b$10$rQZ8kqVZ8qVZ8qVZ8qVZ8O8qVZ8qVZ8qVZ8qVZ8qVZ8qVZ8qVZ8qV') {
      // Update with proper hashed password
      const hashedPassword = await hashPassword('password123');
      
      await supabase
        .from('agents')
        .update({ password_hash: hashedPassword })
        .eq('email', 'awa.diop@callcenter.sn');

      console.log('🔐 Mot de passe administrateur initialisé');
    }
  } catch (error) {
    console.error('Erreur initialisation mot de passe:', error);
  }
}

app.get('/api/dashboard', async (req, res) => {
  try {
    // Check if user is authenticated (optional for dashboard)
    const authHeader = req.headers['authorization'];
    let userRole = null;
    let userId = null;
    
    if (authHeader) {
      const token = authHeader.split(' ')[1];
      const decoded = verifyToken(token);
      if (decoded) {
        userRole = decoded.role;
        userId = decoded.id;
      }
    }

    // Get agents data
    let agentsQuery = supabase.from('agents').select('*');
    
    // If user is not admin, only show basic agent info
    if (userRole !== 'admin') {
      agentsQuery = agentsQuery.select('id, name, extension, status, department');
    }
    
    const { data: agents } = await agentsQuery.order('name');

    // Get calls data
    const { data: activeCalls } = await supabase
      .from('calls')
      .select('*')
      .eq('status', 'active');

    const { data: queuedCalls } = await supabase
      .from('calls')
      .select('*')
      .eq('status', 'queued');

    // Filter calls for non-admin users (show only their calls)
    let filteredActiveCalls = activeCalls || [];
    let filteredQueuedCalls = queuedCalls || [];
    
    if (userRole === 'agent' && userId) {
      filteredActiveCalls = activeCalls?.filter(call => call.agent_id === userId) || [];
      // Agents can see all queued calls (they might get assigned)
    }

    res.json({
      agents: agents || [],
      activeCalls: filteredActiveCalls,
      queuedCalls: filteredQueuedCalls,
      queueStats: calculateQueueStats(),
      userRole: userRole
    });
  } catch (error) {
    console.error('Error fetching dashboard data:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard data' });
  }
});

app.post('/api/simulate-call', async (req, res) => {
  const { queue, callerNumber } = req.body;
  const callId = `SIM-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  const finalQueue = queue || 'Sales';
  
  // Generate Senegalese phone number if not provided
  const finalCallerNumber = callerNumber || generateSenegalPhoneNumber();

  try {
    await handleQueueJoin({
      uniqueid: callId,
      queue: finalQueue,
      calleridnum: finalCallerNumber,
      position: 1
    });

    console.log(`📞 Nouvel appel simulé: ${finalCallerNumber} → ${finalQueue} (${callId})`);
    res.json({ success: true, callId, queue: finalQueue, callerNumber: finalCallerNumber });
  } catch (error) {
    console.error('❌ Erreur lors de la simulation d\'appel:', error);
    res.status(500).json({ error: 'Failed to simulate call' });
  }
});

// Helper function to generate Senegalese phone numbers
function generateSenegalPhoneNumber() {
  const prefixes = ['77', '78', '76', '70']; // Common Senegalese mobile prefixes
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
  const number1 = Math.floor(100 + Math.random() * 900);
  const number2 = Math.floor(10 + Math.random() * 90);
  const number3 = Math.floor(10 + Math.random() * 90);
  
  return `+221 ${prefix} ${number1} ${number2} ${number3}`;
}

app.post('/api/simulate-answer', async (req, res) => {
  const { callId, agentExtension } = req.body;

  try {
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

    console.log(`📞 Agent ${agentExtension || '101'} answered call ${callId} after ${holdTime}s`);
    res.json({ success: true });
  } catch (error) {
    console.error('❌ Error simulating answer:', error);
    res.status(500).json({ error: 'Failed to simulate answer' });
  }
});

app.post('/api/simulate-hangup', async (req, res) => {
  const { callId } = req.body;

  try {
    if (callCenterState.activeCalls.has(callId)) {
      const call = callCenterState.activeCalls.get(callId);
      const talkTime = Math.floor((new Date() - call.answeredAt) / 1000);

      await handleAgentComplete({
        uniqueid: callId,
        membername: call.agentExtension,
        talktime: talkTime
      });

      console.log(`📞 Call ${callId} completed after ${talkTime}s`);
      res.json({ success: true, type: 'completed' });
    } else if (callCenterState.queuedCalls.has(callId)) {
      const call = callCenterState.queuedCalls.get(callId);
      const holdTime = Math.floor((new Date() - call.waitStart) / 1000);

      await handleQueueAbandon({
        uniqueid: callId,
        queue: call.queue,
        holdtime: holdTime
      });

      console.log(`📞 Call ${callId} abandoned after ${holdTime}s in queue`);
      res.json({ success: true, type: 'abandoned' });
    } else {
      console.warn(`⚠️  Call ${callId} not found for hangup`);
      res.status(404).json({ error: 'Call not found' });
    }
  } catch (error) {
    console.error('❌ Error hanging up call:', error);
    res.status(500).json({ error: 'Failed to hang up call' });
  }
});

app.post('/api/simulate-all', async (req, res) => {
  const { count = 5 } = req.body;
  const queues = ['Sales', 'Support', 'Accounting'];
  const results = [];

  try {
    for (let i = 0; i < count; i++) {
      const randomQueue = queues[Math.floor(Math.random() * queues.length)];
      const callId = `SIM-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      
      await handleQueueJoin({
        uniqueid: callId,
        queue: randomQueue,
        calleridnum: `555-${Math.floor(1000 + Math.random() * 9000)}`,
        position: 1
      });

      results.push({ callId, queue: randomQueue });
      
      // Add small delay between calls
      await new Promise(resolve => setTimeout(resolve, 200));
    }

    console.log(`✅ Simulated ${count} calls successfully`);
    res.json({ success: true, calls: results });
  } catch (error) {
    console.error('❌ Error simulating multiple calls:', error);
    res.status(500).json({ error: 'Failed to simulate calls' });
  }
});

app.get('/api/agent-summary', async (req, res) => {
  try {
    const { data: agents } = await supabase
      .from('agents')
      .select('*')
      .order('name');

    const { data: calls } = await supabase
      .from('calls')
      .select('*')
      .not('agent_id', 'is', null);

    const agentSummary = agents?.map(agent => {
      const agentCalls = calls?.filter(call => call.agent_id === agent.id) || [];
      const activeCalls = agentCalls.filter(call => call.status === 'active');
      const completedCalls = agentCalls.filter(call => call.status === 'completed');
      
      const totalTalkTime = completedCalls.reduce((sum, call) => sum + (call.talk_time || 0), 0);
      const avgTalkTime = completedCalls.length > 0 ? Math.round(totalTalkTime / completedCalls.length) : 0;

      return {
        ...agent,
        stats: {
          activeCalls: activeCalls.length,
          completedCalls: completedCalls.length,
          totalCalls: agentCalls.length,
          avgTalkTime,
          totalTalkTime
        }
      };
    }) || [];

    console.log(`📊 Generated agent summary for ${agentSummary.length} agents`);
    res.json({ agents: agentSummary });
  } catch (error) {
    console.error('❌ Error generating agent summary:', error);
    res.status(500).json({ error: 'Failed to generate agent summary' });
  }
});

app.post('/api/reset-simulation', async (req, res) => {
  try {
    // Clear in-memory state
    callCenterState.activeCalls.clear();
    callCenterState.queuedCalls.clear();
    
    // Reset queue stats
    Object.keys(callCenterState.queueStats).forEach(queue => {
      callCenterState.queueStats[queue] = {
        total: 0,
        answered: 0,
        abandoned: 0,
        waitTimes: []
      };
    });

    // Clear database simulation data
    await supabase
      .from('calls')
      .delete()
      .like('call_id', 'SIM-%');

    // Reset agent statuses
    await supabase
      .from('agents')
      .update({
        status: 'available',
        current_call_id: null,
        updated_at: new Date().toISOString()
      })
      .neq('id', '00000000-0000-0000-0000-000000000000'); // Don't update if no real agents

    console.log('🔄 Simulation reset successfully');
    emitDashboardUpdate();
    
    res.json({ success: true, message: 'Simulation reset successfully' });
  } catch (error) {
    console.error('❌ Error resetting simulation:', error);
    res.status(500).json({ error: 'Failed to reset simulation' });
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

// 🔁 Routage automatique périodique
setInterval(async () => {
  for (const [callId, call] of callCenterState.queuedCalls) {
    await tryRouteCallToAgent(callId);
  }
}, 2000); // Toutes les 2 secondes


httpServer.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);

  // Initialize authentication system
  initializeDefaultPasswords();

  // Clean expired sessions every hour
  setInterval(cleanupExpiredSessions, 60 * 60 * 1000);

  if (process.env.AMI_ENABLED !== 'false') {
    connectToAMI();
  } else {
    console.log('AMI connection disabled. Using simulation mode.');
  }
});
