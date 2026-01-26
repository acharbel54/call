import { ReactNode } from 'react';
import { Clock } from 'lucide-react';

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

interface CallListProps {
  title: string;
  calls: Call[];
  icon: ReactNode;
  emptyMessage: string;
}

const CallList = ({ title, calls, icon, emptyMessage }: CallListProps) => {
  const getQueueColor = (queue: string) => {
    switch (queue) {
      case 'Sales':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/50';
      case 'Support':
        return 'bg-green-500/20 text-green-400 border-green-500/50';
      case 'Accounting':
        return 'bg-purple-500/20 text-purple-400 border-purple-500/50';
      default:
        return 'bg-slate-500/20 text-slate-400 border-slate-500/50';
    }
  };

  const formatDuration = (startTime: string) => {
    const start = new Date(startTime);
    const now = new Date();
    const seconds = Math.floor((now.getTime() - start.getTime()) / 1000);

    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;

    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="bg-slate-800 rounded-xl p-6 border border-slate-700 shadow-xl">
      <div className="flex items-center gap-3 mb-6">
        <div className="bg-gradient-to-br from-cyan-500 to-cyan-600 p-2 rounded-lg text-white">
          {icon}
        </div>
        <h2 className="text-xl font-bold text-white">{title}</h2>
        <span className="ml-auto bg-slate-700 px-3 py-1 rounded-full text-sm font-semibold text-white">
          {calls.length}
        </span>
      </div>
      <div className="space-y-3 max-h-80 overflow-y-auto">
        {calls.length === 0 ? (
          <p className="text-slate-400 text-center py-8">{emptyMessage}</p>
        ) : (
          calls.map((call) => (
            <div
              key={call.callId}
              className="p-4 bg-slate-700/50 rounded-lg border border-slate-600 hover:bg-slate-700 transition-colors duration-200"
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="text-white font-semibold text-lg">{call.callerNumber}</p>
                  {call.agentExtension && (
                    <p className="text-slate-400 text-sm">Agent: {call.agentExtension}</p>
                  )}
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${getQueueColor(call.queue)}`}>
                  {call.queue}
                </span>
              </div>
              <div className="flex items-center gap-2 text-slate-300 text-sm">
                <Clock className="w-4 h-4" />
                <span>{formatDuration(call.waitStart)}</span>
                {call.position && (
                  <span className="ml-auto text-slate-400">Position: {call.position}</span>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default CallList;
