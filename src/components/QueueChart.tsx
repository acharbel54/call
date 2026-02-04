import { useEffect, useRef } from 'react';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement } from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { BarChart3 } from 'lucide-react';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement);

interface QueueStats {
  [key: string]: {
    total: number;
    answered: number;
    abandoned: number;
    avgWaitTime: number;
    inQueue: number;
  };
}

interface QueueChartProps {
  queueStats: QueueStats;
  darkMode?: boolean;
}

const QueueChart = ({ queueStats, darkMode = true }: QueueChartProps) => {
  const chartRef = useRef<ChartJS<'bar'>>(null);

  useEffect(() => {
    if (chartRef.current) {
      chartRef.current.update('active');
    }
  }, [queueStats]);

  const queues = Object.keys(queueStats);
  const answeredData = queues.map(q => queueStats[q].answered);
  const abandonedData = queues.map(q => queueStats[q].abandoned);
  const inQueueData = queues.map(q => queueStats[q].inQueue);

  const data = {
    labels: queues,
    datasets: [
      {
        label: 'Answered',
        data: answeredData,
        backgroundColor: 'rgba(16, 185, 129, 0.8)',
        borderColor: 'rgba(16, 185, 129, 1)',
        borderWidth: 2,
        borderRadius: 6,
        borderSkipped: false,
      },
      {
        label: 'In Queue',
        data: inQueueData,
        backgroundColor: 'rgba(245, 158, 11, 0.8)',
        borderColor: 'rgba(245, 158, 11, 1)',
        borderWidth: 2,
        borderRadius: 6,
        borderSkipped: false,
      },
      {
        label: 'Abandoned',
        data: abandonedData,
        backgroundColor: 'rgba(239, 68, 68, 0.8)',
        borderColor: 'rgba(239, 68, 68, 1)',
        borderWidth: 2,
        borderRadius: 6,
        borderSkipped: false,
      },
    ],
  };

  const textColor = darkMode ? '#e2e8f0' : '#374151';
  const gridColor = darkMode ? 'rgba(148, 163, 184, 0.1)' : 'rgba(148, 163, 184, 0.2)';

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: {
      duration: 1000,
      easing: 'easeInOutQuart' as const,
    },
    interaction: {
      intersect: false,
      mode: 'index' as const,
    },
    plugins: {
      legend: {
        position: 'top' as const,
        labels: {
          color: textColor,
          font: {
            size: 12,
            weight: '500' as const
          },
          padding: 20,
          usePointStyle: true,
          pointStyle: 'circle',
        }
      },
      title: {
        display: false,
      },
      tooltip: {
        backgroundColor: darkMode ? 'rgba(15, 23, 42, 0.9)' : 'rgba(255, 255, 255, 0.9)',
        titleColor: textColor,
        bodyColor: textColor,
        borderColor: darkMode ? 'rgba(148, 163, 184, 0.2)' : 'rgba(148, 163, 184, 0.3)',
        borderWidth: 1,
        cornerRadius: 8,
        padding: 12,
      }
    },
    scales: {
      x: {
        grid: {
          color: gridColor,
          drawBorder: false,
        },
        ticks: {
          color: textColor,
          font: {
            size: 12,
            weight: '500' as const
          },
          padding: 8
        }
      },
      y: {
        beginAtZero: true,
        grid: {
          color: gridColor,
          drawBorder: false,
        },
        ticks: {
          color: textColor,
          font: {
            size: 12
          },
          stepSize: 1,
          padding: 8
        }
      }
    }
  };

  return (
    <div className={`rounded-xl p-6 border shadow-xl transition-all duration-300 hover:shadow-2xl ${
      darkMode 
        ? 'bg-slate-800 border-slate-700' 
        : 'bg-white border-slate-200'
    }`}>
      <div className="flex items-center gap-3 mb-6">
        <div className="bg-gradient-to-br from-indigo-500 to-purple-600 p-2 rounded-lg shadow-lg">
          <BarChart3 className="w-5 h-5 text-white" />
        </div>
        <h2 className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-slate-900'}`}>
          Queue Statistics
        </h2>
      </div>
      <div className="h-80">
        <Bar ref={chartRef} data={data} options={options} />
      </div>
    </div>
  );
};

export default QueueChart;
