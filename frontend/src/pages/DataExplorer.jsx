import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import ChartCard from '../components/ChartCard';
import LoadingSpinner from '../components/Loading';
import { EXPLORER_COLUMNS } from '../data/demoData';
import { api } from '../services/api';

const PIE_COLORS = ['#4F46E5', '#10B981', '#F59E0B', '#EF4444', '#06B6D4'];

export default function DataExplorer() {
  const [column, setColumn] = useState('Contract');
  const [chartType, setChartType] = useState('churn_rate');
  const [contractFilter, setContractFilter] = useState('ALL');
  const [riskFilter, setRiskFilter] = useState('ALL');
  const [internetFilter, setInternetFilter] = useState('ALL');

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api
      .exploreData({
        column,
        contract_filter: contractFilter,
        risk_filter: riskFilter,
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
  }, [column, contractFilter, riskFilter, internetFilter]);

  const currentColLabel =
    EXPLORER_COLUMNS.find((c) => c.value === column)?.label || column;

  return (
    <div className="space-y-6">
      {/* Interactive Controls */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              Feature / Column
            </label>
            <select
              value={column}
              onChange={(e) => setColumn(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              {EXPLORER_COLUMNS.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              Chart View
            </label>
            <select
              value={chartType}
              onChange={(e) => setChartType(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="churn_rate">Churn Rate (%)</option>
              <option value="stacked">Churned vs Retained Count</option>
              <option value="pie">Customer Share (Pie)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              Filter: Contract
            </label>
            <select
              value={contractFilter}
              onChange={(e) => setContractFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="ALL">All Contracts</option>
              <option value="Month-to-month">Month-to-month</option>
              <option value="One year">One year</option>
              <option value="Two year">Two year</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              Filter: Internet
            </label>
            <select
              value={internetFilter}
              onChange={(e) => setInternetFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="ALL">All Internet Types</option>
              <option value="Fiber optic">Fiber optic</option>
              <option value="DSL">DSL</option>
              <option value="No">No Internet</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              Filter: Risk Level
            </label>
            <select
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="ALL">All Risk Levels</option>
              <option value="HIGH">High Risk</option>
              <option value="MEDIUM">Medium Risk</option>
              <option value="LOW">Low Risk</option>
            </select>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Exploring feature relationships..." />
      ) : data?.total_matching === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
            No customers match this filter combination.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <ChartCard
            className="lg:col-span-8"
            title={`${currentColLabel} vs. Churn`}
            subtitle={`Showing ${data.total_matching.toLocaleString()} customers (${data.churn_rate_filtered}% churn rate in selection)`}
          >
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                {chartType === 'churn_rate' ? (
                  <BarChart data={data.data}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis unit="%" tick={{ fontSize: 12 }} />
                    <Tooltip formatter={(val) => [`${val}%`, 'Churn Rate']} />
                    <Bar
                      dataKey="churn_rate"
                      name="Churn Rate (%)"
                      fill="#4F46E5"
                      radius={[8, 8, 0, 0]}
                    />
                  </BarChart>
                ) : chartType === 'stacked' ? (
                  <BarChart data={data.data}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Legend />
                    <Bar
                      dataKey="retained"
                      stackId="a"
                      name="Retained"
                      fill="#10B981"
                    />
                    <Bar
                      dataKey="churned"
                      stackId="a"
                      name="Churned"
                      fill="#EF4444"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                ) : (
                  <PieChart>
                    <Pie
                      data={data.data}
                      dataKey="total"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={110}
                      label
                    >
                      {data.data.map((entry, idx) => (
                        <Cell
                          key={entry.name}
                          fill={PIE_COLORS[idx % PIE_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val) => [val.toLocaleString(), 'Customers']} />
                    <Legend />
                  </PieChart>
                )}
              </ResponsiveContainer>
            </div>
          </ChartCard>

          <ChartCard
            className="lg:col-span-4"
            title="Segment Breakdown"
            subtitle="Exact counts and churn rates per category"
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 uppercase text-slate-500 dark:border-slate-800">
                    <th className="py-2 pr-2">Segment</th>
                    <th className="py-2 pr-2 text-right">Total</th>
                    <th className="py-2 pr-2 text-right">Churned</th>
                    <th className="py-2 text-right">Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {data.data.map((row) => (
                    <tr key={row.name}>
                      <td className="py-2.5 pr-2 font-medium text-slate-800 dark:text-slate-100">
                        {row.name}
                      </td>
                      <td className="py-2.5 pr-2 text-right tabular-nums">
                        {row.total.toLocaleString()}
                      </td>
                      <td className="py-2.5 pr-2 text-right tabular-nums text-rose-600 dark:text-rose-400">
                        {row.churned.toLocaleString()}
                      </td>
                      <td className="py-2.5 text-right font-semibold tabular-nums">
                        {row.churn_rate}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </ChartCard>
        </div>
      )}
    </div>
  );
}
