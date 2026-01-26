import { useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { Phone, PhoneIncoming, PhoneOff, Users, Clock, TrendingUp } from 'lucide-react';
import StatsCard from './StatsCard';
import QueueChart from './QueueChart';
import AgentList from './AgentList';
import CallList from './CallList';

interface Call {
  callId: string;
  callerNumber: string;
  queue: string;
  status: string;
  waitStart: string;
  answeredAt?: string;
  position?: number;
  agentExtension?: string;
}

interface QueueStats {
  [key: string]: {
    total: number;
    answered: number;
    abandoned: number;
    avgWaitTime: number;
    inQueue: number;
  };
}

interface Agent {
  id: string;
  name: string;
  extension: string;
  status: string;
  current_call_id: string | null;
}

interface DashboardData {
  activeCalls: Call[];
  queuedCalls: Call[];
  queueStats: QueueStats;
  timestamp: string;
}

const Dashboard = () => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [dashboardData, setDashboardData] = useState<DashboardData>({
    activeCalls: [],
    queuedCalls: [],
    queueStats: {},
    timestamp: new Date().toISOString()
  });
  const [agents, setAgents] = useState<Agent[]>([]);

  useEffect(() => {
    const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3001';
    const newSocket = io(socketUrl);

    newSocket.on('connect', () => {
      console.log('Connected to server');
      setConnected(true);
    });

    newSocket.on('disconnect', () => {
      console.log('Disconnected from server');
      setConnected(false);
    });

    newSocket.on('dashboard-update', (data: DashboardData) => {
      setDashboardData(data);
    });

    setSocket(newSocket);

    fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/dashboard`)
      .then(res => res.json())
      .then(data => {
        setAgents(data.agents || []);
      })
      .catch(err => console.error('Error fetching initial data:', err));

    return () => {
      newSocket.close();
    };
  }, []);

  const totalActiveCalls = dashboardData.activeCalls.length;
  const totalQueuedCalls = dashboardData.queuedCalls.length;

  const avgWaitTime = Object.values(dashboardData.queueStats).reduce((sum, stat) => {
    return sum + (stat.avgWaitTime || 0);
  }, 0) / Math.max(Object.keys(dashboardData.queueStats).length, 1);

  const totalCalls = Object.values(dashboardData.queueStats).reduce((sum, stat) => {
    return sum + stat.total;
  }, 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <div className="container mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold text-white mb-2">
              Call Center Dashboard
            </h1>
            <p className="text-slate-400">Real-time monitoring and analytics</p>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-slate-800 rounded-lg border border-slate-700">
            <div className={`w-3 h-3 rounded-full ${connected ? 'bg-green-500' : 'bg-red-500'} animate-pulse`}></div>
            <span className="text-white font-medium">
              {connected ? 'Connected' : 'Disconnected'}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatsCard
            title="Active Calls"
            value={totalActiveCalls}
            icon={<Phone className="w-8 h-8" />}
            color="bg-gradient-to-br from-blue-500 to-blue-600"
            trend={null}
          />
          <StatsCard
            title="Calls in Queue"
            value={totalQueuedCalls}
            icon={<PhoneIncoming className="w-8 h-8" />}
            color="bg-gradient-to-br from-amber-500 to-amber-600"
            trend={null}
          />
          <StatsCard
            title="Avg Wait Time"
            value={`${Math.round(avgWaitTime)}s`}
            icon={<Clock className="w-8 h-8" />}
            color="bg-gradient-to-br from-purple-500 to-purple-600"
            trend={null}
          />
          <StatsCard
            title="Total Calls"
            value={totalCalls}
            icon={<TrendingUp className="w-8 h-8" />}
            color="bg-gradient-to-br from-green-500 to-green-600"
            trend={null}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <QueueChart queueStats={dashboardData.queueStats} />
          <AgentList agents={agents} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <CallList
            title="Active Calls"
            calls={dashboardData.activeCalls}
            icon={<Phone className="w-5 h-5" />}
            emptyMessage="No active calls"
          />
          <CallList
            title="Calls in Queue"
            calls={dashboardData.queuedCalls}
            icon={<PhoneIncoming className="w-5 h-5" />}
            emptyMessage="No calls in queue"
          />
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
