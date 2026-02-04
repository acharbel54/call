import { ReactNode, useEffect, useState } from 'react';

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: ReactNode;
  color: string;
  trend: string | null;
  darkMode?: boolean;
}

const StatsCard = ({ title, value, icon, color, trend, darkMode = true }: StatsCardProps) => {
  const [displayValue, setDisplayValue] = useState<string | number>(0);
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    if (typeof value === 'number' && typeof displayValue === 'number') {
      if (value !== displayValue) {
        setIsAnimating(true);
        const duration = 800;
        const steps = 20;
        const increment = (value - displayValue) / steps;
        let currentStep = 0;

        const timer = setInterval(() => {
          currentStep++;
          if (currentStep >= steps) {
            setDisplayValue(value);
            setIsAnimating(false);
            clearInterval(timer);
          } else {
            setDisplayValue(prev => 
              typeof prev === 'number' ? Math.round(prev + increment) : value
            );
          }
        }, duration / steps);

        return () => clearInterval(timer);
      }
    } else {
      setDisplayValue(value);
    }
  }, [value, displayValue]);

  return (
    <div className={`rounded-xl p-6 border shadow-xl hover:shadow-2xl hover:scale-105 transition-all duration-300 group ${
      darkMode 
        ? 'bg-slate-800 border-slate-700' 
        : 'bg-white border-slate-200'
    }`}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className={`text-sm font-medium mb-2 group-hover:text-slate-300 transition-colors ${
            darkMode ? 'text-slate-400' : 'text-slate-600'
          }`}>
            {title}
          </p>
          <p className={`text-3xl font-bold mb-1 transition-all duration-300 ${
            isAnimating ? 'scale-110 text-blue-400' : darkMode ? 'text-white' : 'text-slate-900'
          }`}>
            {displayValue}
          </p>
          {trend && (
            <p className="text-green-400 text-sm font-medium animate-pulse">{trend}</p>
          )}
        </div>
        <div className={`${color} p-3 rounded-lg text-white shadow-lg group-hover:shadow-xl transition-all duration-300 group-hover:scale-110`}>
          {icon}
        </div>
      </div>
    </div>
  );
};

export default StatsCard;
