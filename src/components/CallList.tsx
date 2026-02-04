import { ReactNode, useEffect, useState } from 'react';
import { Clock, User } from 'lucide-react';

interface Call {
  callId: string;
  callerNumber: string;
  calledNumber?: string;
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
  darkMode?: boolean;
}

const CallList = ({ title, calls, icon, emptyMessage, darkMode = true }: CallListProps) => {
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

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
    const seconds = Math.floor((currentTime.getTime() - start.getTime()) / 1000);

    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;

    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getDurationColor = (startTime: string) => {
    const start = new Date(startTime);
    const seconds = Math.floor((currentTime.getTime() - start.getTime()) / 1000);
    
    if (seconds > 120) return 'text-red-400';
    if (seconds > 60) return 'text-amber-400';
    return 'text-green-400';
  };

  return (
    <div className={`rounded-xl p-6 border shadow-xl transition-all duration-300 hover:shadow-2xl ${
      darkMode 
        ? 'bg-slate-800 border-slate-700' 
        : 'bg-white border-slate-200'
    }`}>
      <div className="flex items-center gap-3 mb-6">
        <div className="bg-gradient-to-br from-cyan-500 to-blue-600 p-2 rounded-lg text-white shadow-lg">
          {icon}
        </div>
        <h2 className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-slate-900'}`}>
          {title}
        </h2>
        <span className={`ml-auto px-3 py-1 rounded-full text-sm font-semibold transition-all duration-300 ${
          calls.length > 0 
            ? 'bg-blue-500 text-white animate-pulse' 
            : darkMode 
              ? 'bg-slate-700 text-white' 
              : 'bg-slate-200 text-slate-700'
        }`}>
          {calls.length}
        </span>
      </div>
      <div className="space-y-3 max-h-80 overflow-y-auto">
        {calls.length === 0 ? (
          <p className={`text-center py-8 ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
            {emptyMessage}
          </p>
        ) : (
          calls.map((call, index) => (
            <div
              key={call.callId}
              className={`p-4 rounded-lg border transition-all duration-300 hover:scale-[1.02] animate-fadeIn ${
                darkMode 
                  ? 'bg-slate-700/50 border-slate-600 hover:bg-slate-700' 
                  : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
              }`}
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${
                    call.status === 'ringing' ? 'bg-yellow-400 animate-pulse' :
                    call.status === 'active' ? 'bg-green-400 animate-pulse' :
                    'bg-blue-400 animate-pulse'
                  }`}></div>
                  <div>
                    <p className={`font-semibold text-lg ${darkMode ? 'text-white' : 'text-slate-900'}`}>
                      {call.callerNumber}
                      {call.calledNumber && call.calledNumber !== call.callerNumber && (
                        <span className={`text-sm font-normal ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                          {' → '}{call.calledNumber}
                        </span>
                      )}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      {call.agentExtension && (
                        <div className="flex items-center gap-1">
                          <User className="w-3 h-3 text-blue-400" />
                          <p className={`text-sm ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                            Agent: {call.agentExtension}
                          </p>
                        </div>
                      )}
                      <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                        call.status === 'ringing' ? 'bg-yellow-500/20 text-yellow-400' :
                        call.status === 'active' ? 'bg-green-500/20 text-green-400' :
                        'bg-blue-500/20 text-blue-400'
                      }`}>
                        {call.status === 'ringing' ? 'Sonnerie' :
                         call.status === 'active' ? 'En cours' :
                         call.status}
                      </span>
                    </div>
                  </div>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-semibold border transition-all duration-300 ${getQueueColor(call.queue)}`}>
                  {call.queue}
                </span>
              </div>
              <div className={`flex items-center gap-2 text-sm ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                <Clock className="w-4 h-4" />
                <span className={`font-mono font-semibold ${getDurationColor(call.waitStart)}`}>
                  {formatDuration(call.waitStart)}
                </span>
                {call.position && (
                  <span className={`ml-auto px-2 py-1 rounded text-xs ${
                    darkMode ? 'bg-slate-600 text-slate-300' : 'bg-slate-200 text-slate-700'
                  }`}>
                    Position: {call.position}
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

export default CallList;
