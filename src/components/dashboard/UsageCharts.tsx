import React, { useState, useEffect } from 'react';
import { Line, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import BillingAlert from './BillingAlert';
import { toast } from '../ui/Toast';

// Register ChartJS modules
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

interface LogItem {
  id: string;
  provider: string;
  model: string;
  prompt_tokens: number;
  completion_tokens: number;
  cost_usd: number;
  created_at: string;
}

interface Stats {
  totalTokensMonth: number;
  totalCostMonth: number;
  mostUsedModel: string;
  totalRequestsToday: number;
  monthlyCap: number;
}

export default function UsageCharts() {
  const [logs, setLogs] = useState<LogItem[]>([]);
  const [stats, setStats] = useState<Stats>({
    totalTokensMonth: 0,
    totalCostMonth: 0,
    mostUsedModel: 'None',
    totalRequestsToday: 0,
    monthlyCap: 10.00
  });
  const [providerCosts, setProviderCosts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  // Sorting state for bottom table
  const [sortField, setSortField] = useState<keyof LogItem>('created_at');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  useEffect(() => {
    async function loadUsage() {
      try {
        const res = await fetch('/api/usage');
        if (res.ok) {
          const data = await res.json();
          setLogs(data.logs || []);
          setStats(data.stats);
          setProviderCosts(data.providerCosts || {});
        }
      } catch (err) {
        toast.error('Failed to retrieve usage stats.');
      } finally {
        setLoading(false);
      }
    }
    loadUsage();
  }, []);

  // Format big numbers
  const formatNum = (num: number) => {
    return new Intl.NumberFormat().format(num);
  };

  // Daily token usage aggregation (past 30 days)
  const getDailyUsageData = () => {
    const dailyData: Record<string, number> = {};
    
    // Pre-populate last 30 days
    for (let i = 29; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const label = d.toLocaleDateString([], { month: 'short', day: 'numeric' });
      dailyData[label] = 0;
    }

    logs.forEach(log => {
      const label = new Date(log.created_at).toLocaleDateString([], { month: 'short', day: 'numeric' });
      if (label in dailyData) {
        dailyData[label] += (log.prompt_tokens || 0) + (log.completion_tokens || 0);
      }
    });

    return {
      labels: Object.keys(dailyData),
      datasets: [
        {
          label: 'Daily Tokens',
          data: Object.values(dailyData),
          borderColor: '#0070f3',
          backgroundColor: 'rgba(0, 112, 243, 0.05)',
          fill: true,
          tension: 0.3,
          borderWidth: 2,
          pointRadius: 2,
          pointHoverRadius: 5,
        }
      ]
    };
  };

  // Provider cost breakdown doughnut
  const getProviderCostData = () => {
    const providers = ['openai', 'anthropic', 'google', 'openrouter', 'nvidia', 'mistral', 'cohere'];
    const labels = ['OpenAI', 'Anthropic', 'Google', 'OpenRouter', 'NVIDIA NIM', 'Mistral AI', 'Cohere'];
    const colors = ['#0070f3', '#7928ca', '#f5a623', '#10b981', '#eb367f', '#29bc9b', '#ab570a'];

    const data = providers.map(p => Number((providerCosts[p] || 0).toFixed(4)));

    return {
      labels,
      datasets: [
        {
          data,
          backgroundColor: colors,
          borderWidth: 1,
          borderColor: '#ffffff'
        }
      ]
    };
  };

  // Sort handler
  const handleSort = (field: keyof LogItem) => {
    if (sortField === field) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const sortedLogs = [...logs].sort((a, b) => {
    let aVal = a[sortField];
    let bVal = b[sortField];

    if (typeof aVal === 'string') {
      return sortDirection === 'asc' 
        ? (aVal as string).localeCompare(bVal as string)
        : (bVal as string).localeCompare(aVal as string);
    }

    if (typeof aVal === 'number') {
      return sortDirection === 'asc'
        ? (aVal as number) - (bVal as number)
        : (bVal as number) - (aVal as number);
    }

    return 0;
  });

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="skeleton-shimmer h-12 w-full rounded-xl"></div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="skeleton-shimmer h-24 rounded-2xl"></div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="skeleton-shimmer h-[300px] rounded-2xl"></div>
          <div className="skeleton-shimmer h-[300px] rounded-2xl"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 select-none text-star">
      
      {/* Alert banner */}
      <BillingAlert totalCostMonth={stats.totalCostMonth} monthlyCap={stats.monthlyCap} />

      {/* Title */}
      <div>
        <h1 className="font-inter text-2xl font-bold tracking-tight text-star">
          ANALYTICS & USAGE
        </h1>
        <p className="text-xs text-dim font-inter mt-1">
          Monitor your cumulative tokens, queries, and spending details across all keys.
        </p>
      </div>

      {/* Top Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        
        {/* Cost this month */}
        <div className="hover-glow p-6 rounded-2xl border border-border bg-nebula shadow-sm hover:border-star/20">
          <div className="text-[10px] font-mono font-bold text-dim tracking-wider uppercase">
            COST THIS MONTH
          </div>
          <div className="text-2xl font-inter font-bold text-pulsar mt-2 tracking-tight">
            ${stats.totalCostMonth.toFixed(2)}
          </div>
          <div className="text-[10px] text-dim font-inter mt-1">
            Cap: ${stats.monthlyCap.toFixed(2)}
          </div>
        </div>

        {/* Tokens this month */}
        <div className="hover-glow p-6 rounded-2xl border border-border bg-nebula shadow-sm hover:border-star/20">
          <div className="text-[10px] font-mono font-bold text-dim tracking-wider uppercase">
            TOKENS THIS MONTH
          </div>
          <div className="text-2xl font-inter font-bold text-star mt-2 tracking-tight">
            {formatNum(stats.totalTokensMonth)}
          </div>
          <div className="text-[10px] text-dim font-inter mt-1">
            Prompt + Completion
          </div>
        </div>

        {/* Most used model */}
        <div className="hover-glow p-6 rounded-2xl border border-border bg-nebula overflow-hidden shadow-sm hover:border-star/20">
          <div className="text-[10px] font-mono font-bold text-dim tracking-wider uppercase">
            MOST USED MODEL
          </div>
          <div className="text-sm font-mono font-bold text-star mt-3 truncate uppercase tracking-wider">
            {stats.mostUsedModel !== 'None' ? (stats.mostUsedModel.includes('/') ? stats.mostUsedModel.split('/')[1] : stats.mostUsedModel) : 'None'}
          </div>
          <div className="text-[10px] text-dim font-inter mt-1">
            Based on monthly calls
          </div>
        </div>

        {/* Requests today */}
        <div className="hover-glow p-6 rounded-2xl border border-border bg-nebula shadow-sm hover:border-star/20">
          <div className="text-[10px] font-mono font-bold text-dim tracking-wider uppercase">
            REQUESTS TODAY
          </div>
          <div className="text-2xl font-inter font-bold text-star mt-2 tracking-tight">
            {stats.totalRequestsToday}
          </div>
          <div className="text-[10px] text-dim font-inter mt-1">
            API calls sent today
          </div>
        </div>

      </div>

      {/* Middle Section Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Line Chart */}
        <div className="lg:col-span-2 p-6 rounded-2xl border border-border bg-nebula shadow-sm">
          <h3 className="font-mono font-bold text-xs tracking-wider text-dim mb-4 uppercase">
            DAILY TOKEN CONSUMPTION (LAST 30 DAYS)
          </h3>
          <div className="h-[240px]">
            <Line
              data={getDailyUsageData()}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: { display: false }
                },
                scales: {
                  x: {
                    grid: { display: false },
                    ticks: { color: '#888888', font: { size: 9, family: 'JetBrains Mono' } }
                  },
                  y: {
                    grid: { color: '#ebebeb' },
                    ticks: { color: '#888888', font: { size: 9, family: 'JetBrains Mono' } }
                  }
                }
              }}
            />
          </div>
        </div>

        {/* Doughnut Chart */}
        <div className="p-6 rounded-2xl border border-border bg-nebula shadow-sm">
          <h3 className="font-mono font-bold text-xs tracking-wider text-dim mb-4 uppercase">
            COST BY PROVIDER
          </h3>
          <div className="h-[240px] flex items-center justify-center">
            {Object.values(providerCosts).some(val => val > 0) ? (
              <Doughnut
                data={getProviderCostData()}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: {
                      position: 'bottom',
                      labels: {
                        color: '#888888',
                        boxWidth: 8,
                        padding: 12,
                        font: { size: 9, family: 'Inter' }
                      }
                    }
                  }
                }}
              />
            ) : (
              <span className="text-xs text-dim font-inter">No expenditures logged yet.</span>
            )}
          </div>
        </div>

      </div>

      {/* Bottom Table Section */}
      <div className="space-y-4">
        <h3 className="font-mono font-bold text-xs tracking-wider text-dim uppercase">
          USAGE TRANSACTION LOGS
        </h3>

        <div className="overflow-x-auto rounded-2xl border border-border bg-nebula shadow-sm">
          <table className="w-full text-left border-collapse font-inter text-sm">
            <thead>
              <tr className="border-b border-border bg-void">
                <th
                  onClick={() => handleSort('provider')}
                  className="p-4 font-mono font-bold text-[10px] tracking-wider text-dim cursor-pointer select-none"
                >
                  PROVIDER {sortField === 'provider' ? (sortDirection === 'asc' ? '▲' : '▼') : ''}
                </th>
                <th
                  onClick={() => handleSort('model')}
                  className="p-4 font-mono font-bold text-[10px] tracking-wider text-dim cursor-pointer select-none"
                >
                  MODEL {sortField === 'model' ? (sortDirection === 'asc' ? '▲' : '▼') : ''}
                </th>
                <th
                  onClick={() => handleSort('prompt_tokens')}
                  className="p-4 font-mono font-bold text-[10px] tracking-wider text-dim cursor-pointer select-none"
                >
                  TOKENS {sortField === 'prompt_tokens' ? (sortDirection === 'asc' ? '▲' : '▼') : ''}
                </th>
                <th
                  onClick={() => handleSort('cost_usd')}
                  className="p-4 font-mono font-bold text-[10px] tracking-wider text-dim cursor-pointer select-none"
                >
                  COST {sortField === 'cost_usd' ? (sortDirection === 'asc' ? '▲' : '▼') : ''}
                </th>
                <th
                  onClick={() => handleSort('created_at')}
                  className="p-4 font-mono font-bold text-[10px] tracking-wider text-dim cursor-pointer select-none"
                >
                  DATE {sortField === 'created_at' ? (sortDirection === 'asc' ? '▲' : '▼') : ''}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {sortedLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-xs text-dim font-inter">
                    No transactions recorded in the past 30 days.
                  </td>
                </tr>
              ) : (
                sortedLogs.map((log) => {
                  const totalTokens = (log.prompt_tokens || 0) + (log.completion_tokens || 0);
                  const date = new Date(log.created_at).toLocaleDateString([], {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  });

                  return (
                    <tr key={log.id} className="hover:bg-void/60 transition-colors">
                      <td className="p-4 text-star font-semibold uppercase text-xs">{log.provider}</td>
                      <td className="p-4 text-star font-mono text-xs uppercase">{log.model.includes('/') ? log.model.split('/')[1] : log.model}</td>
                      <td className="p-4 text-star font-mono text-xs">{formatNum(totalTokens)}</td>
                      <td className="p-4 text-emerald-600 font-mono text-xs">${Number(log.cost_usd || 0).toFixed(5)}</td>
                      <td className="p-4 text-dim text-xs font-mono">{date}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
