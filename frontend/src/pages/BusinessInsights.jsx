import React, { useEffect, useState } from 'react';
import { Lightbulb, ArrowRight, ShieldCheck } from 'lucide-react';
import LoadingSpinner from '../components/Loading';
import { api } from '../services/api';

export default function BusinessInsights() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getInsights()
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Generating business insights..." />;
  if (error) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
        {error}
      </div>
    );
  }

  const priorityStyle = (priority) => {
    if (priority.includes('HIGH')) {
      return 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800';
    }
    if (priority.includes('MEDIUM')) {
      return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800';
    }
    return 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800';
  };

  return (
    <div className="space-y-6">
      {/* Key Findings */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {data.insights.map((item) => (
          <div
            key={item.id}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-shadow hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${priorityStyle(
                    item.priority
                  )}`}
                >
                  {item.priority}
                </span>
                <span className="text-sm font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                  {item.metric_value}
                </span>
              </div>

              <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
                {item.title}
              </h3>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                {item.finding}
              </p>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                <strong>Business Impact:</strong> {item.impact}
              </p>
            </div>

            <div className="mt-4 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100">
                <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
                Recommended Action
              </p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                {item.recommended_action}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Retention Playbook */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 mb-4">
          <ShieldCheck className="h-5 w-5 text-emerald-500" />
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Retention Recommendation Playbook
            </h3>
            <p className="text-xs text-slate-500">
              Rule-based interventions triggered automatically for high-risk customers
            </p>
          </div>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {data.retention_playbook.map((rule) => (
            <div
              key={rule.trigger}
              className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-center gap-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100">
                <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs dark:bg-slate-800">
                  {rule.trigger}
                </span>
                <ArrowRight className="h-4 w-4 text-slate-400 shrink-0" />
                <span className="font-medium text-indigo-700 dark:text-indigo-300">
                  {rule.recommendation}
                </span>
              </div>
              <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                {rule.expected_effect}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
