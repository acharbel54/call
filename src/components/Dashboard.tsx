import { useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { 
  Phone, PhoneIncoming, Clock, TrendingUp, 
  Play, RotateCcw, Sun, Moon, Zap, UserPlus 
} from 'lucide-react';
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
  department?: string;
  role?: string;
}

interface DashboardData {
  activeCalls: Call[];
  queuedCalls: Call[];
  queueStats: QueueStats;
  timestamp: string;
  userRole?: string;
}

interface DashboardProps {
  token: string | null;
  agent: any;
  darkMode: boolean;
  setDarkMode: (dark: boolean) => void;
}

const Dashboard = ({ token, agent, darkMode, setDarkMode }: DashboardProps) => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [amiConnected, setAmiConnected] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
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
      console.log('✅ Connected to server');
      setConnected(true);
    });

    newSocket.on('disconnect', () => {
      console.log('❌ Disconnected from server');
      setConnected(false);
      setAmiConnected(false);
    });

    newSocket.on('dashboard-update', (data: DashboardData) => {
      console.log('📊 Dashboard update received:', data);
      setDashboardData(data);
    });

    newSocket.on('ami-status', (status: { connected: boolean; timestamp: string }) => {
      console.log('📡 AMI status update:', status);
      setAmiConnected(status.connected);
    });

    setSocket(newSocket);

    // Fetch initial data with authentication if available
    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/dashboard`, {
      headers
    })
      .then(res => res.json())
      .then(data => {
        setAgents(data.agents || []);
        setDashboardData({
          activeCalls: data.activeCalls || [],
          queuedCalls: data.queuedCalls || [],
          queueStats: data.queueStats || {},
          timestamp: new Date().toISOString(),
          userRole: data.userRole
        });
      })
      .catch(err => console.error('Error fetching initial data:', err));

    return () => {
      newSocket.close();
    };
  }, [token]);

  const simulateCall = async () => {
    const queues = ['Sales', 'Support', 'Accounting'];
    const randomQueue = queues[Math.floor(Math.random() * queues.length)];
    
    // Generate Senegalese phone number
    const generateSenegalPhoneNumber = () => {
      const prefixes = ['77', '78', '76', '70'];
      const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
      const number1 = Math.floor(100 + Math.random() * 900);
      const number2 = Math.floor(10 + Math.random() * 90);
      const number3 = Math.floor(10 + Math.random() * 90);
      return `+221 ${prefix} ${number1} ${number2} ${number3}`;
    };
    
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/simulate-call`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          queue: randomQueue,
          callerNumber: generateSenegalPhoneNumber()
        })
      });
      
      if (response.ok) {
        console.log('Call simulated successfully');
      }
    } catch (error) {
      console.error('Error simulating call:', error);
    }
  };

  const simulateMultipleCalls = async () => {
    setIsSimulating(true);
    for (let i = 0; i < 3; i++) {
      await simulateCall();
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    setIsSimulating(false);
  };

  const resetSimulation = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/reset-simulation`, {
        method: 'POST'
      });
      
      if (response.ok) {
        console.log('Simulation reset successfully');
      }
    } catch (error) {
      console.error('Error resetting simulation:', error);
    }
  };

  const totalActiveCalls = dashboardData.activeCalls.length;
  const totalQueuedCalls = dashboardData.queuedCalls.length;

  const avgWaitTime = Object.values(dashboardData.queueStats).reduce((sum, stat) => {
    return sum + (stat.avgWaitTime || 0);
  }, 0) / Math.max(Object.keys(dashboardData.queueStats).length, 1);

  const totalCalls = Object.values(dashboardData.queueStats).reduce((sum, stat) => {
    return sum + stat.total;
  }, 0);

  const isAdmin = agent?.role === 'admin';

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className={`text-4xl font-bold mb-2 ${darkMode ? 'text-white' : 'text-slate-900'}`}>
            Tableau de Bord
          </h1>
          <div className="flex items-center gap-4">
            <p className={`${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
              Surveillance et analytiques en temps réel
            </p>
            
            {/* Connection Status Indicators */}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1">
                <div className={`w-2 h-2 rounded-full ${connected ? 'bg-green-500' : 'bg-red-500'}`}></div>
                <span className={`text-xs ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                  {connected ? 'Connecté' : 'Déconnecté'}
                </span>
              </div>
              
              <div className="flex items-center gap-1">
                <div className={`w-2 h-2 rounded-full ${amiConnected ? 'bg-green-500' : 'bg-yellow-500'}`}></div>
                <span className={`text-xs ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                  AMI {amiConnected ? 'Actif' : 'Simulation'}
                </span>
              </div>
            </div>
          </div>
        </div>
          
          <div className="flex items-center gap-4">
            {/* Theme Toggle */}
            <button
              onClick={() => setDarkMode(!darkMode)}
              className={`p-3 rounded-lg transition-all duration-300 ${
                darkMode 
                  ? 'bg-slate-800 text-yellow-400 hover:bg-slate-700' 
                  : 'bg-white text-slate-600 hover:bg-slate-100 shadow-md'
              }`}
            >
              {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>

            {/* Admin Controls */}
            {isAdmin && (
              <button
                onClick={() => setShowRegisterModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-all duration-300 hover:scale-105"
              >
                <UserPlus className="w-4 h-4" />
                Nouvel Agent
              </button>
            )}

            {/* Simulation Controls */}
            <div className="flex gap-2">
              <button
                onClick={simulateCall}
                disabled={isSimulating}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed hover:scale-105"
              >
                <Play className="w-4 h-4" />
                Simuler Appel
              </button>
              
              <button
                onClick={simulateMultipleCalls}
                disabled={isSimulating}
                className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed hover:scale-105"
              >
                <Zap className="w-4 h-4" />
                {isSimulating ? 'Simulation...' : 'Multi-Appels'}
              </button>
              
              <button
                onClick={resetSimulation}
                className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-all duration-300 hover:scale-105"
              >
                <RotateCcw className="w-4 h-4" />
                Réinitialiser
              </button>
            </div>

            {/* Connection Status */}
            <div className={`flex items-center gap-2 px-4 py-2 rounded-lg border ${
              darkMode 
                ? 'bg-slate-800 border-slate-700' 
                : 'bg-white border-slate-200 shadow-md'
            }`}>
              <div className={`w-3 h-3 rounded-full ${connected ? 'bg-green-500' : 'bg-red-500'} animate-pulse`}></div>
              <span className={`font-medium ${darkMode ? 'text-white' : 'text-slate-900'}`}>
                {connected ? 'Connecté' : 'Déconnecté'}
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatsCard
            title="Appels Actifs"
            value={totalActiveCalls}
            icon={<Phone className="w-8 h-8" />}
            color="bg-gradient-to-br from-blue-500 to-blue-600"
            trend={null}
            darkMode={darkMode}
          />
          <StatsCard
            title="En Attente"
            value={totalQueuedCalls}
            icon={<PhoneIncoming className="w-8 h-8" />}
            color="bg-gradient-to-br from-amber-500 to-amber-600"
            trend={null}
            darkMode={darkMode}
          />
          <StatsCard
            title="Temps d'Attente Moyen"
            value={`${Math.round(avgWaitTime)}s`}
            icon={<Clock className="w-8 h-8" />}
            color="bg-gradient-to-br from-purple-500 to-purple-600"
            trend={null}
            darkMode={darkMode}
          />
          <StatsCard
            title="Total Appels"
            value={totalCalls}
            icon={<TrendingUp className="w-8 h-8" />}
            color="bg-gradient-to-br from-green-500 to-green-600"
            trend={null}
            darkMode={darkMode}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <QueueChart queueStats={dashboardData.queueStats} darkMode={darkMode} />
          <AgentList agents={agents} darkMode={darkMode} />
        </div>

<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <CallList
          title="Appels Actifs"
          calls={dashboardData.activeCalls}
          icon={<Phone className="w-5 h-5" />}
          emptyMessage="Aucun appel actif"
          darkMode={darkMode}
        />
        <CallList
          title="Appels en Attente"
          calls={dashboardData.queuedCalls}
          icon={<PhoneIncoming className="w-5 h-5" />}
          emptyMessage="Aucun appel en attente"
          darkMode={darkMode}
        />
      </div>

      {/* Register Agent Modal */}
      {showRegisterModal && (
        <RegisterAgentModal 
          token={token!} 
          darkMode={darkMode} 
          onClose={() => setShowRegisterModal(false)}
          onSuccess={() => {
            setShowRegisterModal(false);
            window.location.reload(); // Refresh agents list
          }}
        />
      )}
    </div>
  );
};

// Register Agent Modal Component
const RegisterAgentModal = ({ token, darkMode, onClose, onSuccess }: {
  token: string;
  darkMode: boolean;
  onClose: () => void;
  onSuccess: () => void;
}) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    department: 'Sales',
    phone: '',
    role: 'agent'
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      const data = await response.json();

      if (data.success) {
        onSuccess();
      } else {
        setError(data.error || 'Erreur lors de la création');
      }
    } catch (error) {
      console.error('Registration error:', error);
      setError('Erreur de connexion au serveur');
    } finally {
      setLoading(false);
    }
  };

  const cardClasses = darkMode
    ? "bg-slate-800/95 backdrop-blur-sm border border-slate-700"
    : "bg-white/95 backdrop-blur-sm border border-slate-200 shadow-xl";

  return (
    <div className="modal-overlay bg-black/50 flex items-center justify-center">
      <div className={`${cardClasses} rounded-xl p-6 w-full max-w-md mx-4`}>
        <h3 className={`text-xl font-semibold mb-4 ${darkMode ? 'text-white' : 'text-slate-900'}`}>
          Créer un Nouvel Agent
        </h3>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className={`block text-sm font-medium mb-1 ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
              Nom complet
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              className={`w-full p-3 rounded-lg border ${
                darkMode 
                  ? 'bg-slate-700 border-slate-600 text-white placeholder-slate-400' 
                  : 'bg-white border-slate-300 text-slate-900 placeholder-slate-500'
              }`}
              placeholder="Ex: Fatou Sall"
              required
            />
          </div>

          <div>
            <label className={`block text-sm font-medium mb-1 ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
              Email
            </label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({...formData, email: e.target.value})}
              className={`w-full p-3 rounded-lg border ${
                darkMode 
                  ? 'bg-slate-700 border-slate-600 text-white placeholder-slate-400' 
                  : 'bg-white border-slate-300 text-slate-900 placeholder-slate-500'
              }`}
              placeholder="fatou.sall@callcenter.sn"
              required
            />
          </div>

          <div>
            <label className={`block text-sm font-medium mb-1 ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
              Mot de passe
            </label>
            <input
              type="password"
              value={formData.password}
              onChange={(e) => setFormData({...formData, password: e.target.value})}
              className={`w-full p-3 rounded-lg border ${
                darkMode 
                  ? 'bg-slate-700 border-slate-600 text-white placeholder-slate-400' 
                  : 'bg-white border-slate-300 text-slate-900 placeholder-slate-500'
              }`}
              placeholder="Mot de passe sécurisé"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={`block text-sm font-medium mb-1 ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                Département
              </label>
              <select
                value={formData.department}
                onChange={(e) => setFormData({...formData, department: e.target.value})}
                className={`w-full p-3 rounded-lg border ${
                  darkMode 
                    ? 'bg-slate-700 border-slate-600 text-white' 
                    : 'bg-white border-slate-300 text-slate-900'
                }`}
              >
                <option value="Sales">Sales</option>
                <option value="Support">Support</option>
                <option value="Accounting">Accounting</option>
              </select>
            </div>

            <div>
              <label className={`block text-sm font-medium mb-1 ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                Rôle
              </label>
              <select
                value={formData.role}
                onChange={(e) => setFormData({...formData, role: e.target.value})}
                className={`w-full p-3 rounded-lg border ${
                  darkMode 
                    ? 'bg-slate-700 border-slate-600 text-white' 
                    : 'bg-white border-slate-300 text-slate-900'
                }`}
              >
                <option value="agent">Agent</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>

          <div>
            <label className={`block text-sm font-medium mb-1 ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
              Téléphone (optionnel)
            </label>
            <input
              type="tel"
              value={formData.phone}
              onChange={(e) => setFormData({...formData, phone: e.target.value})}
              className={`w-full p-3 rounded-lg border ${
                darkMode 
                  ? 'bg-slate-700 border-slate-600 text-white placeholder-slate-400' 
                  : 'bg-white border-slate-300 text-slate-900 placeholder-slate-500'
              }`}
              placeholder="+221 77 123 45 67"
            />
          </div>

          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
              <span className="text-red-500 text-sm">{error}</span>
            </div>
          )}

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className={`flex-1 py-2 px-4 rounded-lg border ${
                darkMode 
                  ? 'border-slate-600 text-slate-300 hover:bg-slate-700' 
                  : 'border-slate-300 text-slate-700 hover:bg-slate-50'
              } transition-colors`}
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-2 px-4 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-lg transition-colors"
            >
              {loading ? 'Création...' : 'Créer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Dashboard;
