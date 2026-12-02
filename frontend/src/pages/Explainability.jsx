import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import { BrainCircuit, HelpCircle, AlertTriangle, ShieldCheck } from 'lucide-react';
import ChartCard from '../components/ChartCard';
import RiskBadge from '../components/RiskBadge';
import LoadingSpinner from '../components/Loading';
import { api } from '../services/api';

export default function Explainability() {
  const [selectedId, setSelectedId] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchExplainability = (customerId = '') => {
    setLoading(true);
    setError('');
    api
      .getExplainability(customerId)
      .then((res) => {
        setData(res);
        setSelectedId(res.customer.customerID);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchExplainability('');
  }, []);

  if (loading && !data) {
    return <LoadingSpinner label="Calculating SHAP explanations..." />;
  }

  if (error) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
        {error}
      </div>
    );
  }

  const exp = data.customer_explanation;

  return (
    <div className="space-y-6">
      {/* Plain-English Guide */}
      <div className="flex items-start gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/30">
        <HelpCircle className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-400" />
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            How to Interpret Explainable AI (SHAP)
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            {data.interpretation_guide}
          </p>
        </div>
      </div>

      {/* Global Churn Drivers */}
      <ChartCard
        title="Why Do Customers Churn? (Global Feature Impact)"
        subtitle={`Overall feature importance learned by ${data.selected_model}`}
      >
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.global_importance} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis type="number" unit="%" tick={{ fontSize: 12 }} />
              <YAxis
                dataKey="label"
                type="category"
                width={150}
                tick={{ fontSize: 12 }}
              />
              <Tooltip formatter={(val) => [`${val}%`, 'Impact Share']} />
              <Bar dataKey="importance" fill="#4F46E5" radius={[0, 8, 8, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      {/* Individual Customer SHAP Explanation */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-5">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-4 sm:flex-row sm:items-center dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <BrainCircuit className="h-5 w-5 text-indigo-500" />
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Why Is This Customer at Risk?
              </h3>
              <p className="text-xs text-slate-500">
                Select a high-risk customer to inspect their personal SHAP breakdown
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <select
              value={selectedId}
              onChange={(e) => fetchExplainability(e.target.value)}
              aria-label="Select customer for SHAP explanation"
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-800"
            >
              {data.sample_customers.map((c) => (
                <option key={c.customerID} value={c.customerID}>
                  {c.customerID} — {c.churn_percentage}% ({c.risk_level})
                </option>
              ))}
            </select>
            <RiskBadge level={exp.risk_level} />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* SHAP Impact Chart */}
          <div className="lg:col-span-7 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={exp.factors} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis
                  dataKey="label"
                  type="category"
                  width={140}
                  tick={{ fontSize: 11 }}
                />
                <Tooltip
                  formatter={(val) => [
                    Number(val) >= 0 ? `+${val} (Increases Risk)` : `${val} (Protects)`,
                    'SHAP Impact',
                  ]}
                />
                <Bar dataKey="impact" radius={[0, 6, 6, 0]}>
                  {exp.factors.map((f) => (
                    <Cell
                      key={f.feature}
                      fill={f.impact >= 0 ? '#EF4444' : '#10B981'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Plain-English Positive & Negative Lists */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-4 dark:border-rose-900/60 dark:bg-rose-950/20">
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase text-rose-800 dark:text-rose-300">
                <AlertTriangle className="h-3.5 w-3.5" />
                Positive Contributors (Push Toward Churn)
              </p>
              <ul className="mt-2.5 space-y-1.5 text-xs">
                {exp.positive_factors.map((f) => (
                  <li key={f.feature} className="text-rose-900 dark:text-rose-200">
                    + <strong>{f.label}</strong>: {f.value}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/20">
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase text-emerald-800 dark:text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                Protective Contributors (Reduce Risk)
              </p>
              <ul className="mt-2.5 space-y-1.5 text-xs">
                {exp.negative_factors.length ? (
                  exp.negative_factors.map((f) => (
                    <li key={f.feature} className="text-emerald-900 dark:text-emerald-200">
                      - <strong>{f.label}</strong>: {f.value}
                    </li>
                  ))
                ) : (
                  <li className="text-slate-500">
                    No strong protective attributes present.
                  </li>
                )}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
