import { Users, Circle } from 'lucide-react';

interface Agent {
  id: string;
  name: string;
  extension: string;
  status: string;
  current_call_id: string | null;
}

interface AgentListProps {
  agents: Agent[];
}

const AgentList = ({ agents }: AgentListProps) => {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'available':
        return 'text-green-400 bg-green-500/20';
      case 'busy':
        return 'text-red-400 bg-red-500/20';
      case 'paused':
        return 'text-amber-400 bg-amber-500/20';
      default:
        return 'text-slate-400 bg-slate-500/20';
    }
  };

  const getStatusDotColor = (status: string) => {
    switch (status) {
      case 'available':
        return 'bg-green-400';
      case 'busy':
        return 'bg-red-400';
      case 'paused':
        return 'bg-amber-400';
      default:
        return 'bg-slate-400';
    }
  };

  return (
    <div className="bg-slate-800 rounded-xl p-6 border border-slate-700 shadow-xl">
      <div className="flex items-center gap-3 mb-6">
        <div className="bg-gradient-to-br from-purple-500 to-purple-600 p-2 rounded-lg">
          <Users className="w-5 h-5 text-white" />
        </div>
        <h2 className="text-xl font-bold text-white">Agent Status</h2>
      </div>
      <div className="space-y-3 max-h-80 overflow-y-auto">
        {agents.length === 0 ? (
          <p className="text-slate-400 text-center py-8">No agents available</p>
        ) : (
          agents.map((agent) => (
            <div
              key={agent.id}
              className="flex items-center justify-between p-4 bg-slate-700/50 rounded-lg border border-slate-600 hover:bg-slate-700 transition-colors duration-200"
            >
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-full ${getStatusDotColor(agent.status)}`}>
                  <Circle className="w-3 h-3 fill-current" />
                </div>
                <div>
                  <p className="text-white font-semibold">{agent.name}</p>
                  <p className="text-slate-400 text-sm">Ext: {agent.extension}</p>
                </div>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-xs font-semibold uppercase ${getStatusColor(
                  agent.status
                )}`}
              >
                {agent.status}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default AgentList;
