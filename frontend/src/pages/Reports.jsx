import React, { useEffect, useState } from 'react';
import { Download, FileText, FileSpreadsheet } from 'lucide-react';
import RiskBadge from '../components/RiskBadge';
import LoadingSpinner from '../components/Loading';
import { api } from '../services/api';

export default function Reports() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getReportSummary()
      .then(setSummary)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Preparing executive report..." />;
  if (error) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
        {error}
      </div>
    );
  }

  const ds = summary.dataset_summary;
  const mp = summary.model_performance;
  const bestModel = mp.comparison?.find((m) => m.selected);

  return (
    <div className="space-y-6">
      {/* Header + Download Actions */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Executive Churn Summary Report
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Generated {summary.generated_at} · Source: {ds.dataset_name}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <a
            href={api.getCsvDownloadUrl()}
            download="churn_risk_report.csv"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            Download Risk CSV
          </a>

          <a
            href={api.getPdfDownloadUrl()}
            download="customer_churn_executive_report.pdf"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-500"
          >
            <Download className="h-4 w-4" />
            Download PDF Report
          </a>
        </div>
      </div>

      {/* Dataset & Model Summary Cards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 mb-4">
            <FileText className="h-4.5 w-4.5 text-indigo-500" />
            <h3 className="text-sm font-semibold">1. Dataset & Risk Summary</h3>
          </div>
          <dl className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-xs text-slate-500">Total Customers</dt>
              <dd className="mt-1 font-bold tabular-nums">
                {ds.total_customers.toLocaleString()}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Churn Rate</dt>
              <dd className="mt-1 font-bold tabular-nums">{ds.churn_rate}%</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">High-Risk Customers</dt>
              <dd className="mt-1 font-bold tabular-nums text-rose-600 dark:text-rose-400">
                {ds.high_risk_customers.toLocaleString()}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Monthly Revenue at Risk</dt>
              <dd className="mt-1 font-bold tabular-nums">
                ${ds.revenue_at_risk.toLocaleString()}
              </dd>
            </div>
          </dl>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-semibold mb-4">
            2. Selected Model Performance ({mp.selected_model})
          </h3>
          {bestModel && (
            <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-xs text-slate-500">Accuracy</dt>
                <dd className="mt-1 font-bold tabular-nums">
                  {(bestModel.accuracy * 100).toFixed(1)}%
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Precision</dt>
                <dd className="mt-1 font-bold tabular-nums">
                  {(bestModel.precision * 100).toFixed(1)}%
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Recall</dt>
                <dd className="mt-1 font-bold tabular-nums">
                  {(bestModel.recall * 100).toFixed(1)}%
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">F1 Score</dt>
                <dd className="mt-1 font-bold tabular-nums">
                  {(bestModel.f1 * 100).toFixed(1)}%
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">ROC-AUC</dt>
                <dd className="mt-1 font-bold tabular-nums">
                  {bestModel.roc_auc.toFixed(3)}
                </dd>
              </div>
            </dl>
          )}
        </div>
      </div>

      {/* Important Factors & Recommendations */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-semibold mb-3">3. Top Churn Drivers</h3>
          <ul className="space-y-2.5 text-sm">
            {summary.important_factors.map((f) => (
              <li key={f.feature} className="flex items-center justify-between">
                <span>{f.label}</span>
                <span className="font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                  {f.importance}%
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-semibold mb-3">4. Business Recommendations</h3>
          <ul className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
            {summary.recommendations.map((rec) => (
              <li key={rec.id} className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                <strong className="text-slate-900 dark:text-white">
                  [{rec.priority}] {rec.title}:
                </strong>{' '}
                {rec.recommended_action}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Top High-Risk Preview */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h3 className="text-sm font-semibold mb-3">
          Top 10 Highest-Risk Customers (Full List in CSV)
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800">
                <th className="py-2 pr-4">Customer ID</th>
                <th className="py-2 pr-4">Contract</th>
                <th className="py-2 pr-4">Monthly</th>
                <th className="py-2 pr-4">Probability</th>
                <th className="py-2">Risk</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {summary.top_high_risk_customers.map((c) => (
                <tr key={c.customerID}>
                  <td className="py-2.5 pr-4 font-mono text-xs font-semibold">
                    {c.customerID}
                  </td>
                  <td className="py-2.5 pr-4">{c.Contract}</td>
                  <td className="py-2.5 pr-4 tabular-nums">
                    ${c.MonthlyCharges.toFixed(2)}
                  </td>
                  <td className="py-2.5 pr-4 font-semibold tabular-nums">
                    {(c.churn_probability * 100).toFixed(1)}%
                  </td>
                  <td className="py-2.5">
                    <RiskBadge level={c.risk_level} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
