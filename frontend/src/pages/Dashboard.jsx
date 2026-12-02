import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  TrendingDown,
  AlertTriangle,
  DollarSign,
  ArrowRight,
  Sparkles,
  BarChart3,
  CheckCircle2,
  X,
  Database,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  AreaChart,
  Area,
  Legend,
} from 'recharts';
import StatCard from '../components/StatCard';
import ChartCard from '../components/ChartCard';
import RiskBadge from '../components/RiskBadge';
import { DashboardSkeleton } from '../components/Loading';
import CustomerDetailModal from '../components/CustomerDetailModal';
import { api } from '../services/api';

const PIE_COLORS = ['#10B981', '#EF4444'];
const RISK_COLORS = {
  LOW: '#10B981',
  MEDIUM: '#F59E0B',
  HIGH: '#EF4444',
};

export default function Dashboard({ onNotify, onDatasetChange }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [showOnboarding, setShowOnboarding] = useState(() => {
    return localStorage.getItem('hide_churn_onboarding') !== 'true';
  });

  const fetchDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getDashboard();
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const handleLoadDemo = async () => {
    try {
      const res = await api.loadDemoData();
      onNotify?.(res.message, 'success');
      onDatasetChange?.();
      fetchDashboard();
    } catch (err) {
      onNotify?.(err.message, 'error');
    }
  };

  const dismissOnboarding = () => {
    localStorage.setItem('hide_churn_onboarding', 'true');
    setShowOnboarding(false);
  };

  if (loading) return <DashboardSkeleton />;

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
        <h2 className="text-base font-semibold">Unable to load dashboard</h2>
        <p className="mt-1 text-sm">{error}</p>
        <button
          onClick={fetchDashboard}
          className="mt-4 rounded-xl bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700"
        >
          Retry
        </button>
      </div>
    );
  }

  const kpis = data.kpis;

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-6 text-white shadow-lg sm:p-8">
        <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3 py-1 text-xs font-medium text-indigo-200">
              <Sparkles className="h-3.5 w-3.5" />
              <span>AI-Powered Customer Retention Platform</span>
              {data.is_demo && (
                <span className="ml-1 rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
                  Demo Data
                </span>
              )}
            </div>

            <h2 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
              Predict Customer Churn Before It Happens
            </h2>
            <p className="mt-2 text-sm text-slate-300 sm:text-base">
              Identify customers at risk before they leave. Machine learning models score
              customer behavior, explain key drivers with SHAP, and recommend targeted
              retention actions.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link
                to="/predict"
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-400"
              >
                <Sparkles className="h-4 w-4" />
                Predict Churn
              </Link>
              <Link
                to="/analytics"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/20"
              >
                <BarChart3 className="h-4 w-4" />
                Explore Analytics
              </Link>
              <button
                onClick={handleLoadDemo}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300/30 bg-amber-400/10 px-3.5 py-2.5 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-400/20"
              >
                <Database className="h-3.5 w-3.5" />
                Load Demo Data
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:w-80 shrink-0">
            <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-slate-400">
                Avg Churn Prob.
              </p>
              <p className="mt-1 text-xl font-bold tabular-nums">
                {kpis.avg_churn_probability}%
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-slate-400">
                At-Risk Share
              </p>
              <p className="mt-1 text-xl font-bold tabular-nums text-rose-300">
                {((kpis.high_risk_customers / (kpis.total_customers || 1)) * 100).toFixed(1)}%
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Dismissible First-Time Onboarding Flow */}
      {showOnboarding && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Getting Started in 5 Simple Steps
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Currently showing {data.is_demo ? 'sample demo data' : data.dataset_name}.
                Follow these steps to analyze your own customers:
              </p>
            </div>
            <button
              onClick={dismissOnboarding}
              aria-label="Dismiss guide"
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-5">
            {[
              ['1. Upload Data', '/customers', 'Import your customer CSV'],
              ['2. Explore Patterns', '/explorer', 'Compare churn drivers'],
              ['3. Predict Risk', '/predict', 'Score single or batch rows'],
              ['4. Understand Why', '/explainability', 'Inspect SHAP factors'],
              ['5. Take Action', '/insights', 'Apply retention offers'],
            ].map(([stepTitle, link, desc]) => (
              <Link
                key={stepTitle}
                to={link}
                className="group rounded-xl border border-slate-200 bg-slate-50/70 p-3 transition-all hover:border-indigo-300 hover:bg-indigo-50/40 dark:border-slate-800 dark:bg-slate-800/50 dark:hover:border-indigo-700"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-900 dark:text-white">
                    {stepTitle}
                  </span>
                  <CheckCircle2 className="h-3.5 w-3.5 text-indigo-500 opacity-70 group-hover:opacity-100" />
                </div>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  {desc}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Top 4 KPI Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Customers"
          value={kpis.total_customers.toLocaleString()}
          subtitle={`${kpis.retained_customers.toLocaleString()} retained · ${kpis.churned_customers.toLocaleString()} churned`}
          icon={Users}
          tone="neutral"
        />
        <StatCard
          title="Churn Rate"
          value={`${kpis.churn_rate}%`}
          subtitle="Historical customer attrition"
          icon={TrendingDown}
          tone="warning"
          tooltip="Percentage of customers in the dataset who canceled their subscription."
        />
        <StatCard
          title="High Risk"
          value={kpis.high_risk_customers.toLocaleString()}
          subtitle="Customers needing immediate action"
          icon={AlertTriangle}
          tone="danger"
          tooltip="Customers with predicted churn probability at or above the High Risk threshold."
        />
        <StatCard
          title="Revenue at Risk"
          value={`$${Math.round(kpis.revenue_at_risk).toLocaleString()}`}
          subtitle="Monthly recurring revenue at high risk"
          icon={DollarSign}
          tone="danger"
          tooltip="Sum of Monthly Charges for all customers classified as High Risk."
        />
      </section>

      {/* Main Charts Grid */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard
          title="Churn Overview"
          subtitle="Retained vs. churned customers across active dataset"
        >
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.churn_overview}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={62}
                  outerRadius={92}
                  paddingAngle={4}
                >
                  {data.churn_overview.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={PIE_COLORS[idx % PIE_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val) => [val.toLocaleString(), 'Customers']}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Churn by Contract"
          subtitle="Churn rate (%) across billing commitment tiers"
        >
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.churn_by_contract}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis unit="%" tick={{ fontSize: 12 }} />
                <Tooltip formatter={(val) => [`${val}%`, 'Churn Rate']} />
                <Bar
                  dataKey="churn_rate"
                  name="Churn Rate"
                  fill="#4F46E5"
                  radius={[8, 8, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Churn by Tenure"
          subtitle="Early-lifecycle customers face the highest risk"
        >
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.churn_by_tenure}>
                <defs>
                  <linearGradient id="tenureGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#EF4444" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#EF4444" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis unit="%" tick={{ fontSize: 12 }} />
                <Tooltip formatter={(val) => [`${val}%`, 'Churn Rate']} />
                <Area
                  type="monotone"
                  dataKey="churn_rate"
                  name="Churn Rate"
                  stroke="#EF4444"
                  strokeWidth={2.5}
                  fill="url(#tenureGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Risk Distribution"
          subtitle="ML-scored customers grouped into Low, Medium, and High risk"
        >
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.risk_distribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(val) => [val.toLocaleString(), 'Customers']} />
                <Bar dataKey="value" name="Customers" radius={[8, 8, 0, 0]}>
                  {data.risk_distribution.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={RISK_COLORS[entry.level] || '#64748B'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </section>

      {/* Recent High-Risk Customers Table */}
      <ChartCard
        title="Recent High-Risk Customers"
        subtitle="Click any customer row to inspect detailed SHAP drivers and retention actions"
        action={
          <Link
            to="/customers"
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-700 dark:bg-indigo-600 dark:hover:bg-indigo-500"
          >
            View All Customers
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="py-3 pr-4">Customer ID</th>
                <th className="py-3 pr-4">Risk</th>
                <th className="py-3 pr-4">Probability</th>
                <th className="py-3 pr-4">Monthly</th>
                <th className="py-3">Main Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {data.recent_high_risk.map((c) => (
                <tr
                  key={c.customerID}
                  onClick={() => setSelectedCustomerId(c.customerID)}
                  className="cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                >
                  <td className="py-3 pr-4 font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                    {c.customerID}
                  </td>
                  <td className="py-3 pr-4">
                    <RiskBadge level={c.risk_level} />
                  </td>
                  <td className="py-3 pr-4 font-semibold tabular-nums">
                    {(c.churn_probability * 100).toFixed(1)}%
                  </td>
                  <td className="py-3 pr-4 tabular-nums text-slate-600 dark:text-slate-300">
                    ${c.MonthlyCharges.toFixed(2)}
                  </td>
                  <td className="py-3 text-slate-600 dark:text-slate-300">
                    {c.top_reason}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ChartCard>

      <CustomerDetailModal
        customerId={selectedCustomerId}
        onClose={() => setSelectedCustomerId('')}
      />
    </div>
  );
}
