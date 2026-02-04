import { Users, Circle, Phone } from 'lucide-react';

interface Agent {
  id: string;
  name: string;
  extension: string;
  status: string;
  current_call_id: string | null;
}

interface AgentListProps {
  agents: Agent[];
  darkMode?: boolean;
}

const AgentList = ({ agents, darkMode = true }: AgentListProps) => {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'available':
        return 'text-green-400 bg-green-500/20 border-green-500/30';
      case 'busy':
        return 'text-red-400 bg-red-500/20 border-red-500/30';
      case 'paused':
        return 'text-amber-400 bg-amber-500/20 border-amber-500/30';
      default:
        return 'text-slate-400 bg-slate-500/20 border-slate-500/30';
    }
  };

  const getStatusDotColor = (status: string) => {
    switch (status) {
      case 'available':
        return 'bg-green-400 shadow-green-400/50';
      case 'busy':
        return 'bg-red-400 shadow-red-400/50';
      case 'paused':
        return 'bg-amber-400 shadow-amber-400/50';
      default:
        return 'bg-slate-400 shadow-slate-400/50';
    }
  };

  const getStatusAnimation = (status: string) => {
    switch (status) {
      case 'available':
        return 'animate-pulse';
      case 'busy':
        return 'animate-ping';
      default:
        return '';
    }
  };

  return (
    <div className={`rounded-xl p-6 border shadow-xl transition-all duration-300 hover:shadow-2xl ${
      darkMode 
        ? 'bg-slate-800 border-slate-700' 
        : 'bg-white border-slate-200'
    }`}>
      <div className="flex items-center gap-3 mb-6">
        <div className="bg-gradient-to-br from-emerald-500 to-teal-600 p-2 rounded-lg shadow-lg">
          <Users className="w-5 h-5 text-white" />
        </div>
        <h2 className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-slate-900'}`}>
          Agent Status
        </h2>
      </div>
      <div className="space-y-3 max-h-80 overflow-y-auto">
        {agents.length === 0 ? (
          <p className={`text-center py-8 ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
            No agents available
          </p>
        ) : (
          agents.map((agent) => (
            <div
              key={agent.id}
              className={`flex items-center justify-between p-4 rounded-lg border transition-all duration-300 hover:scale-[1.02] ${
                darkMode 
                  ? 'bg-slate-700/50 border-slate-600 hover:bg-slate-700' 
                  : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className={`w-4 h-4 rounded-full ${getStatusDotColor(agent.status)} shadow-lg`}>
                    <div className={`absolute inset-0 w-4 h-4 rounded-full ${getStatusDotColor(agent.status)} ${getStatusAnimation(agent.status)}`}></div>
                  </div>
                  {agent.current_call_id && (
                    <div className="absolute -top-1 -right-1">
                      <Phone className="w-3 h-3 text-blue-400 animate-bounce" />
                    </div>
                  )}
                </div>
                <div>
                  <p className={`font-semibold ${darkMode ? 'text-white' : 'text-slate-900'}`}>
                    {agent.name}
                  </p>
                  <p className={`text-sm ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                    Ext: {agent.extension}
                  </p>
                </div>
              </div>
              <div className="flex flex-col items-end gap-1">
                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold uppercase border transition-all duration-300 ${getStatusColor(
                    agent.status
                  )}`}
                >
                  {agent.status}
                </span>
                {agent.current_call_id && (
                  <span className="text-xs text-blue-400 font-medium">
                    On Call
                  </span>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default AgentList;
