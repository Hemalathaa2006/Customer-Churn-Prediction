import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  BarChart,
  Bar,
} from 'recharts';
import { Award, RefreshCw, Info } from 'lucide-react';
import ChartCard from '../components/ChartCard';
import LoadingSpinner from '../components/Loading';
import { api } from '../services/api';

export default function ModelPerformance({ onNotify }) {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [retraining, setRetraining] = useState(false);
  const [error, setError] = useState('');

  const fetchModels = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getModels();
      setReport(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchModels();
  }, []);

  const handleRetrain = async () => {
    setRetraining(true);
    try {
      const res = await api.retrainModels();
      setReport(res.report);
      onNotify?.(res.message, 'success');
    } catch (err) {
      onNotify?.(err.message, 'error');
    } finally {
      setRetraining(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading model evaluation metrics..." />;
  if (error) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
        {error}
      </div>
    );
  }

  const selectedMetrics = report.comparison.find((m) => m.selected) || report.comparison[0];
  const cm = report.confusion_matrix;
  const selectedRoc = report.roc_curves?.[report.selected_model] || [];

  return (
    <div className="space-y-6">
      {/* Selected Model Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-5 sm:flex-row sm:items-center dark:border-indigo-900/60 dark:bg-indigo-950/30">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
            <Award className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
              Active Selected Model (Highest ROC-AUC)
            </p>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              {report.selected_model}
            </h2>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
              Trained on {report.train_rows.toLocaleString()} rows · Evaluated on{' '}
              {report.test_rows.toLocaleString()} held-out test rows
            </p>
          </div>
        </div>

        <button
          onClick={handleRetrain}
          disabled={retraining}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${retraining ? 'animate-spin' : ''}`} />
          {retraining ? 'Retraining...' : 'Retrain Models'}
        </button>
      </div>

      {/* Selected Model Metric Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
        {[
          ['Accuracy', `${(selectedMetrics.accuracy * 100).toFixed(1)}%`],
          ['Precision', `${(selectedMetrics.precision * 100).toFixed(1)}%`],
          ['Recall', `${(selectedMetrics.recall * 100).toFixed(1)}%`],
          ['F1 Score', `${(selectedMetrics.f1 * 100).toFixed(1)}%`],
          ['ROC-AUC', selectedMetrics.roc_auc.toFixed(3)],
        ].map(([label, val]) => (
          <div
            key={label}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
          >
            <p className="text-xs font-medium uppercase text-slate-500">{label}</p>
            <p className="mt-1.5 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              {val}
            </p>
          </div>
        ))}
      </div>

      {/* Why Recall & F1 Matter */}
      <div className="flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 p-4 text-sm text-blue-900 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-blue-200">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-blue-600 dark:text-blue-400" />
        <div>
          <p className="font-semibold">Why Recall & F1-Score Matter for Churn</p>
          <p className="mt-0.5 text-xs leading-relaxed">
            {report.why_metrics_matter}
          </p>
        </div>
      </div>

      {/* Model Comparison Table */}
      <ChartCard
        title="Model Comparison"
        subtitle="Real evaluation metrics measured on the 20% test split"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500 dark:border-slate-800">
                <th className="py-3 pr-4">Model</th>
                <th className="py-3 pr-4">Accuracy</th>
                <th className="py-3 pr-4">Precision</th>
                <th className="py-3 pr-4">Recall</th>
                <th className="py-3 pr-4">F1</th>
                <th className="py-3">ROC-AUC</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {report.comparison.map((row) => (
                <tr
                  key={row.model}
                  className={
                    row.selected ? 'bg-indigo-50/60 dark:bg-indigo-950/30' : ''
                  }
                >
                  <td className="py-3 pr-4 font-semibold">
                    {row.model}
                    {row.selected && (
                      <span className="ml-2 rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                        Selected
                      </span>
                    )}
                  </td>
                  <td className="py-3 pr-4 tabular-nums">
                    {(row.accuracy * 100).toFixed(1)}%
                  </td>
                  <td className="py-3 pr-4 tabular-nums">
                    {(row.precision * 100).toFixed(1)}%
                  </td>
                  <td className="py-3 pr-4 tabular-nums">
                    {(row.recall * 100).toFixed(1)}%
                  </td>
                  <td className="py-3 pr-4 tabular-nums">
                    {(row.f1 * 100).toFixed(1)}%
                  </td>
                  <td className="py-3 font-semibold tabular-nums">
                    {row.roc_auc.toFixed(3)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ChartCard>

      {/* Confusion Matrix + ROC Curve */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard
          title="Confusion Matrix"
          subtitle={`Test-set prediction breakdown for ${report.selected_model}`}
        >
          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-center dark:border-emerald-900 dark:bg-emerald-950/30">
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                True Negative (Correct Retained)
              </p>
              <p className="mt-2 text-3xl font-bold tabular-nums text-emerald-900 dark:text-white">
                {cm.tn.toLocaleString()}
              </p>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-center dark:border-amber-900 dark:bg-amber-950/30">
              <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
                False Positive (False Alarm)
              </p>
              <p className="mt-2 text-3xl font-bold tabular-nums text-amber-900 dark:text-white">
                {cm.fp.toLocaleString()}
              </p>
            </div>
            <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4 text-center dark:border-rose-900 dark:bg-rose-950/30">
              <p className="text-xs font-medium text-rose-700 dark:text-rose-300">
                False Negative (Missed Churner)
              </p>
              <p className="mt-2 text-3xl font-bold tabular-nums text-rose-900 dark:text-white">
                {cm.fn.toLocaleString()}
              </p>
            </div>
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 text-center dark:border-indigo-900 dark:bg-indigo-950/30">
              <p className="text-xs font-medium text-indigo-700 dark:text-indigo-300">
                True Positive (Caught Churner)
              </p>
              <p className="mt-2 text-3xl font-bold tabular-nums text-indigo-900 dark:text-white">
                {cm.tp.toLocaleString()}
              </p>
            </div>
          </div>
        </ChartCard>

        <ChartCard
          title="ROC Curve"
          subtitle="True Positive Rate vs. False Positive Rate (higher curve = better separation)"
        >
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={selectedRoc}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="fpr"
                  type="number"
                  domain={[0, 1]}
                  tick={{ fontSize: 12 }}
                  label={{ value: 'False Positive Rate', position: 'insideBottom', offset: -2, fontSize: 11 }}
                />
                <YAxis
                  domain={[0, 1]}
                  tick={{ fontSize: 12 }}
                  label={{ value: 'True Positive Rate', angle: -90, position: 'insideLeft', fontSize: 11 }}
                />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="tpr"
                  name={`${report.selected_model} (AUC ${selectedMetrics.roc_auc.toFixed(3)})`}
                  stroke="#4F46E5"
                  strokeWidth={2.5}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Feature Importance */}
      <ChartCard
        title="Global Feature Importance"
        subtitle="Top customer attributes driving predictions across the model"
      >
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={report.feature_importance} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis type="number" unit="%" tick={{ fontSize: 12 }} />
              <YAxis
                dataKey="label"
                type="category"
                width={155}
                tick={{ fontSize: 12 }}
              />
              <Tooltip formatter={(val) => [`${val}%`, 'Relative Importance']} />
              <Bar dataKey="importance" fill="#4F46E5" radius={[0, 8, 8, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>
    </div>
  );
}
