import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LineChart,
  Line,
} from 'recharts';
import { Users, TrendingDown, AlertTriangle, DollarSign } from 'lucide-react';
import StatCard from '../components/StatCard';
import ChartCard from '../components/ChartCard';
import LoadingSpinner from '../components/Loading';
import { api } from '../services/api';

export default function Analytics() {
  const [contractFilter, setContractFilter] = useState('ALL');
  const [internetFilter, setInternetFilter] = useState('ALL');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getAnalytics({
        contract_filter: contractFilter,
        internet_filter: internetFilter,
      })
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [contractFilter, internetFilter]);

  if (loading) return <LoadingSpinner label="Loading business analytics..." />;
  if (error) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
        {error}
      </div>
    );
  }

  const s = data.summary;

  return (
    <div className="space-y-6">
      {/* Segment Filters */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Segment Filters
          </h2>
          <p className="text-xs text-slate-500">
            Slice churn analytics by contract commitment or internet tier
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={contractFilter}
            onChange={(e) => setContractFilter(e.target.value)}
            aria-label="Contract filter"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="ALL">All Contracts</option>
            <option value="Month-to-month">Month-to-month</option>
            <option value="One year">One year</option>
            <option value="Two year">Two year</option>
          </select>

          <select
            value={internetFilter}
            onChange={(e) => setInternetFilter(e.target.value)}
            aria-label="Internet service filter"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="ALL">All Internet Services</option>
            <option value="Fiber optic">Fiber optic</option>
            <option value="DSL">DSL</option>
            <option value="No">No Internet</option>
          </select>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Segment Customers"
          value={s.matching_customers.toLocaleString()}
          icon={Users}
          tone="neutral"
        />
        <StatCard
          title="Segment Churn Rate"
          value={`${s.overall_churn_rate}%`}
          icon={TrendingDown}
          tone="warning"
        />
        <StatCard
          title="High-Risk Count"
          value={s.high_risk_count.toLocaleString()}
          icon={AlertTriangle}
          tone="danger"
        />
        <StatCard
          title="Avg. Monthly Charge"
          value={`$${s.avg_monthly_charges.toFixed(2)}`}
          icon={DollarSign}
          tone="neutral"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard title="Churn by Contract Type" subtitle="Annual plans dramatically stabilize retention">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.churn_by_contract}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis unit="%" tick={{ fontSize: 12 }} />
                <Tooltip formatter={(val) => [`${val}%`, 'Churn Rate']} />
                <Bar dataKey="churn_rate" fill="#4F46E5" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Churn by Tenure" subtitle="Churn declines sharply after the first year">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.churn_by_tenure}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis unit="%" tick={{ fontSize: 12 }} />
                <Tooltip formatter={(val) => [`${val}%`, 'Churn Rate']} />
                <Line
                  type="monotone"
                  dataKey="churn_rate"
                  stroke="#EF4444"
                  strokeWidth={3}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Churn by Payment Method" subtitle="Manual billing methods carry higher attrition">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.churn_by_payment} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" unit="%" tick={{ fontSize: 12 }} />
                <YAxis
                  dataKey="name"
                  type="category"
                  width={150}
                  tick={{ fontSize: 11 }}
                />
                <Tooltip formatter={(val) => [`${val}%`, 'Churn Rate']} />
                <Bar dataKey="churn_rate" fill="#F59E0B" radius={[0, 8, 8, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Churn by Monthly Charges" subtitle="Higher monthly spend correlates with increased risk">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.churn_by_charges}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis unit="%" tick={{ fontSize: 12 }} />
                <Tooltip formatter={(val) => [`${val}%`, 'Churn Rate']} />
                <Bar dataKey="churn_rate" fill="#EF4444" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* High-Risk Segments Table */}
      <ChartCard
        title="Highest-Risk Customer Segments"
        subtitle="Combined Contract & Internet Service cohorts ranked by churn rate"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800">
                <th className="py-3 pr-4">Segment</th>
                <th className="py-3 pr-4">Customers</th>
                <th className="py-3 pr-4">Churn Rate</th>
                <th className="py-3 pr-4">High-Risk Share</th>
                <th className="py-3">Avg Monthly Charge</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.high_risk_segments.map((seg) => (
                <tr key={seg.segment}>
                  <td className="py-3 pr-4 font-medium">{seg.segment}</td>
                  <td className="py-3 pr-4 tabular-nums">
                    {seg.customers.toLocaleString()}
                  </td>
                  <td className="py-3 pr-4 font-semibold tabular-nums text-rose-600 dark:text-rose-400">
                    {seg.churn_rate}%
                  </td>
                  <td className="py-3 pr-4 tabular-nums">{seg.high_risk_pct}%</td>
                  <td className="py-3 tabular-nums">${seg.avg_charge.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ChartCard>
    </div>
  );
}
