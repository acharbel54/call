import { ReactNode } from 'react';

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: ReactNode;
  color: string;
  trend: string | null;
}

const StatsCard = ({ title, value, icon, color, trend }: StatsCardProps) => {
  return (
    <div className="bg-slate-800 rounded-xl p-6 border border-slate-700 shadow-xl hover:shadow-2xl transition-shadow duration-300">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-slate-400 text-sm font-medium mb-2">{title}</p>
          <p className="text-white text-3xl font-bold mb-1">{value}</p>
          {trend && (
            <p className="text-green-400 text-sm font-medium">{trend}</p>
          )}
        </div>
        <div className={`${color} p-3 rounded-lg text-white shadow-lg`}>
          {icon}
        </div>
      </div>
    </div>
  );
};

export default StatsCard;
