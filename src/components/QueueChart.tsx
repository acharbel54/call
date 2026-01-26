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
}

const QueueChart = ({ queueStats }: QueueChartProps) => {
  const chartRef = useRef<ChartJS<'bar'>>(null);

  useEffect(() => {
    if (chartRef.current) {
      chartRef.current.update('none');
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
        backgroundColor: 'rgba(34, 197, 94, 0.8)',
        borderColor: 'rgba(34, 197, 94, 1)',
        borderWidth: 2,
      },
      {
        label: 'In Queue',
        data: inQueueData,
        backgroundColor: 'rgba(251, 191, 36, 0.8)',
        borderColor: 'rgba(251, 191, 36, 1)',
        borderWidth: 2,
      },
      {
        label: 'Abandoned',
        data: abandonedData,
        backgroundColor: 'rgba(239, 68, 68, 0.8)',
        borderColor: 'rgba(239, 68, 68, 1)',
        borderWidth: 2,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: {
      duration: 0
    },
    plugins: {
      legend: {
        position: 'top' as const,
        labels: {
          color: '#e2e8f0',
          font: {
            size: 12,
            weight: '500' as const
          },
          padding: 15
        }
      },
      title: {
        display: false,
      },
    },
    scales: {
      x: {
        grid: {
          color: 'rgba(148, 163, 184, 0.1)',
        },
        ticks: {
          color: '#94a3b8',
          font: {
            size: 12
          }
        }
      },
      y: {
        beginAtZero: true,
        grid: {
          color: 'rgba(148, 163, 184, 0.1)',
        },
        ticks: {
          color: '#94a3b8',
          font: {
            size: 12
          },
          stepSize: 1
        }
      }
    }
  };

  return (
    <div className="bg-slate-800 rounded-xl p-6 border border-slate-700 shadow-xl">
      <div className="flex items-center gap-3 mb-6">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 p-2 rounded-lg">
          <BarChart3 className="w-5 h-5 text-white" />
        </div>
        <h2 className="text-xl font-bold text-white">Queue Statistics</h2>
      </div>
      <div className="h-80">
        <Bar ref={chartRef} data={data} options={options} />
      </div>
    </div>
  );
};

export default QueueChart;
