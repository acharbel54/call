import { useState, useEffect } from 'react';
import { User, Phone, Mail, Calendar, Clock, BarChart3, MessageSquare, LogOut, Settings } from 'lucide-react';

interface Agent {
  id: string;
  name: string;
  email: string;
  extension: string;
  role: string;
  department: string;
  phone: string;
  status: string;
  hire_date: string;
  last_login: string;
  active_calls: number;
  calls_today: number;
  avg_talk_time_today: number;
}

interface Call {
  id: string;
  call_id: string;
  caller_number: string;
  queue: string;
  status: string;
  talk_time: number;
  created_at: string;
  ended_at: string;
}

interface AgentProfileProps {
  agent: Agent;
  token: string;
  darkMode: boolean;
  onLogout: () => void;
  onStatusChange: (status: string, reason?: string) => void;
}

const AgentProfile = ({ agent, token, darkMode, onLogout, onStatusChange }: AgentProfileProps) => {
  const [calls, setCalls] = useState<Call[]>([]);
  const [loading, setLoading] = useState(true);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [newStatus, setNewStatus] = useState(agent.status);
  const [pauseReason, setPauseReason] = useState('');

  useEffect(() => {
    fetchCallHistory();
  }, []);

  const fetchCallHistory = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/agent/calls`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();
      if (data.success) {
        setCalls(data.calls);
      }
    } catch (error) {
      console.error('Error fetching call history:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/agent/status`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          status: newStatus,
          pause_reason: newStatus === 'paused' ? pauseReason : null
        })
      });

      const data = await response.json();
      if (data.success) {
        onStatusChange(newStatus, pauseReason);
        setShowStatusModal(false);
        setPauseReason('');
      }
    } catch (error) {
      console.error('Error updating status:', error);
    }
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'available': return 'text-green-500';
      case 'busy': return 'text-blue-500';
      case 'paused': return 'text-yellow-500';
      case 'unavailable': return 'text-red-500';
      default: return 'text-gray-500';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'available': return 'Disponible';
      case 'busy': return 'Occupé';
      case 'paused': return 'En pause';
      case 'unavailable': return 'Indisponible';
      default: return status;
    }
  };

  const cardClasses = darkMode
    ? "bg-slate-800/50 backdrop-blur-sm border border-slate-700"
    : "bg-white/80 backdrop-blur-sm border border-slate-200 shadow-lg";

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="space-y-6">
      {/* Profile Header */}
      <div className={`${cardClasses} rounded-xl p-6`}>
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-blue-600 rounded-full">
              <User className="w-8 h-8 text-white" />
            </div>
            <div>
              <h2 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-slate-900'}`}>
                {agent.name}
              </h2>
              <p className={`${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                {agent.role === 'admin' ? 'Administrateur' : 'Agent'} • {agent.department}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowStatusModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
            >
              <Settings className="w-4 h-4" />
              Statut
            </button>
            <button
              onClick={onLogout}
              className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Déconnexion
            </button>
          </div>
        </div>

        {/* Agent Info Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="flex items-center gap-3">
            <Phone className={`w-5 h-5 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`} />
            <div>
              <p className={`text-sm ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>Extension</p>
              <p className={`font-medium ${darkMode ? 'text-white' : 'text-slate-900'}`}>{agent.extension}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <Mail className={`w-5 h-5 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`} />
            <div>
              <p className={`text-sm ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>Email</p>
              <p className={`font-medium ${darkMode ? 'text-white' : 'text-slate-900'}`}>{agent.email}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <Calendar className={`w-5 h-5 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`} />
            <div>
              <p className={`text-sm ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>Embauché le</p>
              <p className={`font-medium ${darkMode ? 'text-white' : 'text-slate-900'}`}>
                {formatDate(agent.hire_date)}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <div className={`w-3 h-3 rounded-full ${getStatusColor(agent.status).replace('text-', 'bg-')}`}></div>
            <div>
              <p className={`text-sm ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>Statut</p>
              <p className={`font-medium ${getStatusColor(agent.status)}`}>
                {getStatusLabel(agent.status)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className={`${cardClasses} rounded-xl p-6`}>
          <div className="flex items-center gap-3 mb-2">
            <Phone className="w-6 h-6 text-blue-500" />
            <h3 className={`font-semibold ${darkMode ? 'text-white' : 'text-slate-900'}`}>
              Appels Actifs
            </h3>
          </div>
          <p className={`text-3xl font-bold text-blue-500`}>
            {agent.active_calls || 0}
          </p>
        </div>

        <div className={`${cardClasses} rounded-xl p-6`}>
          <div className="flex items-center gap-3 mb-2">
            <BarChart3 className="w-6 h-6 text-green-500" />
            <h3 className={`font-semibold ${darkMode ? 'text-white' : 'text-slate-900'}`}>
              Appels Aujourd'hui
            </h3>
          </div>
          <p className={`text-3xl font-bold text-green-500`}>
            {agent.calls_today || 0}
          </p>
        </div>

        <div className={`${cardClasses} rounded-xl p-6`}>
          <div className="flex items-center gap-3 mb-2">
            <Clock className="w-6 h-6 text-purple-500" />
            <h3 className={`font-semibold ${darkMode ? 'text-white' : 'text-slate-900'}`}>
              Durée Moyenne
            </h3>
          </div>
          <p className={`text-3xl font-bold text-purple-500`}>
            {agent.avg_talk_time_today ? formatDuration(Math.round(agent.avg_talk_time_today)) : '0:00'}
          </p>
        </div>
      </div>

      {/* Call History */}
      <div className={`${cardClasses} rounded-xl p-6`}>
        <div className="flex items-center gap-3 mb-6">
          <MessageSquare className="w-6 h-6 text-blue-500" />
          <h3 className={`text-xl font-semibold ${darkMode ? 'text-white' : 'text-slate-900'}`}>
            Historique des Appels
          </h3>
        </div>

        {loading ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto"></div>
            <p className={`mt-2 ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
              Chargement...
            </p>
          </div>
        ) : calls.length === 0 ? (
          <div className="text-center py-8">
            <MessageSquare className={`w-12 h-12 mx-auto mb-4 ${darkMode ? 'text-slate-600' : 'text-slate-400'}`} />
            <p className={`${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
              Aucun appel dans l'historique
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {calls.slice(0, 10).map((call) => (
              <div
                key={call.id}
                className={`p-4 rounded-lg border ${
                  darkMode ? 'border-slate-700 bg-slate-700/30' : 'border-slate-200 bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className={`w-3 h-3 rounded-full ${
                      call.status === 'completed' ? 'bg-green-500' : 
                      call.status === 'abandoned' ? 'bg-red-500' : 'bg-yellow-500'
                    }`}></div>
                    <div>
                      <p className={`font-medium ${darkMode ? 'text-white' : 'text-slate-900'}`}>
                        {call.caller_number}
                      </p>
                      <p className={`text-sm ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                        {call.queue} • {formatDate(call.created_at)}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`font-medium ${darkMode ? 'text-white' : 'text-slate-900'}`}>
                      {call.talk_time ? formatDuration(call.talk_time) : '-'}
                    </p>
                    <p className={`text-sm capitalize ${
                      call.status === 'completed' ? 'text-green-500' : 
                      call.status === 'abandoned' ? 'text-red-500' : 'text-yellow-500'
                    }`}>
                      {call.status === 'completed' ? 'Terminé' : 
                       call.status === 'abandoned' ? 'Abandonné' : call.status}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Status Change Modal */}
      {showStatusModal && (
        <div className="modal-overlay bg-black/50 flex items-center justify-center">
          <div className={`${cardClasses} rounded-xl p-6 w-full max-w-md mx-4`}>
            <h3 className={`text-xl font-semibold mb-4 ${darkMode ? 'text-white' : 'text-slate-900'}`}>
              Changer le Statut
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className={`block text-sm font-medium mb-2 ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                  Nouveau statut
                </label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  className={`w-full p-3 rounded-lg border ${
                    darkMode 
                      ? 'bg-slate-700 border-slate-600 text-white' 
                      : 'bg-white border-slate-300 text-slate-900'
                  }`}
                >
                  <option value="available">Disponible</option>
                  <option value="paused">En pause</option>
                  <option value="unavailable">Indisponible</option>
                </select>
              </div>

              {newStatus === 'paused' && (
                <div>
                  <label className={`block text-sm font-medium mb-2 ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                    Raison de la pause
                  </label>
                  <input
                    type="text"
                    value={pauseReason}
                    onChange={(e) => setPauseReason(e.target.value)}
                    placeholder="Ex: Pause déjeuner, Formation..."
                    className={`w-full p-3 rounded-lg border ${
                      darkMode 
                        ? 'bg-slate-700 border-slate-600 text-white placeholder-slate-400' 
                        : 'bg-white border-slate-300 text-slate-900 placeholder-slate-500'
                    }`}
                  />
                </div>
              )}
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowStatusModal(false)}
                className={`flex-1 py-2 px-4 rounded-lg border ${
                  darkMode 
                    ? 'border-slate-600 text-slate-300 hover:bg-slate-700' 
                    : 'border-slate-300 text-slate-700 hover:bg-slate-50'
                } transition-colors`}
              >
                Annuler
              </button>
              <button
                onClick={handleStatusChange}
                className="flex-1 py-2 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
              >
                Confirmer
              </button>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
};

export default AgentProfile;