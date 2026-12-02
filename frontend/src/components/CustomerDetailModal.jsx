import React, { useEffect, useState } from 'react';
import { X, Sparkles, CheckCircle2, AlertTriangle, ShieldCheck } from 'lucide-react';
import RiskBadge from './RiskBadge';
import LoadingSpinner from './Loading';
import { api } from '../services/api';

export default function CustomerDetailModal({ customerId, onClose }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!customerId) return;
    let active = true;
    setLoading(true);
    setError('');
    api
      .getCustomerDetail(customerId)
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
  }, [customerId]);

  if (!customerId) return null;

  const customer = data?.customer;
  const prediction = data?.prediction;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Top bar */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white/95 px-6 py-4 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/95">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Customer Profile & Risk Analysis
            </p>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {customerId}
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close customer details"
            className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          {loading && <LoadingSpinner label="Analyzing customer profile & SHAP drivers..." />}

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300">
              {error}
            </div>
          )}

          {!loading && !error && customer && prediction && (
            <div className="space-y-6">
              {/* Churn Prediction Highlight */}
              <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-800/50">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Churn Prediction
                  </p>
                  <div className="mt-1.5 flex items-baseline gap-3">
                    <span className="text-4xl font-bold tabular-nums text-slate-900 dark:text-white">
                      {prediction.churn_percentage}%
                    </span>
                    <RiskBadge level={prediction.risk_level} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Model: {prediction.model_used} · Confidence: {prediction.confidence}%
                  </p>
                </div>

                <div className="w-full sm:w-56">
                  <div className="flex justify-between text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    <span>Risk Meter</span>
                    <span>{prediction.churn_percentage}%</span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                    <div
                      className={`h-full rounded-full transition-all ${
                        prediction.risk_level === 'HIGH'
                          ? 'bg-rose-500'
                          : prediction.risk_level === 'MEDIUM'
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                      }`}
                      style={{ width: `${Math.min(100, Math.max(4, prediction.churn_percentage))}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Customer Information Grid */}
              <div>
                <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">
                  Customer Information
                </h3>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {[
                    ['Tenure', `${customer.tenure} months`],
                    ['Contract', customer.Contract],
                    ['Monthly Charges', `$${customer.MonthlyCharges.toFixed(2)}`],
                    ['Total Charges', `$${customer.TotalCharges.toFixed(2)}`],
                    ['Payment Method', customer.PaymentMethod],
                    ['Internet Service', customer.InternetService],
                    ['Tech Support', customer.TechSupport],
                    ['Online Security', customer.OnlineSecurity],
                    ['Paperless Billing', customer.PaperlessBilling],
                  ].map(([label, val]) => (
                    <div
                      key={label}
                      className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
                    >
                      <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                        {label}
                      </p>
                      <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-slate-100">
                        {val}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Why? (SHAP Factors) */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-2xl border border-rose-200/70 bg-rose-50/50 p-4 dark:border-rose-900/60 dark:bg-rose-950/20">
                  <div className="flex items-center gap-2 text-sm font-semibold text-rose-800 dark:text-rose-300">
                    <AlertTriangle className="h-4 w-4" />
                    <span>Why Risk Increases</span>
                  </div>
                  <ul className="mt-3 space-y-2 text-sm">
                    {prediction.positive_factors?.length ? (
                      prediction.positive_factors.map((f) => (
                        <li
                          key={f.feature}
                          className="flex items-center justify-between text-rose-900 dark:text-rose-200"
                        >
                          <span>
                            + {f.label}: <strong>{f.value}</strong>
                          </span>
                          <span className="text-xs font-mono text-rose-600 dark:text-rose-400">
                            +{Math.abs(f.impact).toFixed(2)}
                          </span>
                        </li>
                      ))
                    ) : (
                      <li className="text-xs text-slate-500">
                        No strong churn risk drivers detected.
                      </li>
                    )}
                  </ul>
                </div>

                <div className="rounded-2xl border border-emerald-200/70 bg-emerald-50/50 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/20">
                  <div className="flex items-center gap-2 text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                    <ShieldCheck className="h-4 w-4" />
                    <span>Protective Factors</span>
                  </div>
                  <ul className="mt-3 space-y-2 text-sm">
                    {prediction.negative_factors?.length ? (
                      prediction.negative_factors.map((f) => (
                        <li
                          key={f.feature}
                          className="flex items-center justify-between text-emerald-900 dark:text-emerald-200"
                        >
                          <span>
                            - {f.label}: <strong>{f.value}</strong>
                          </span>
                          <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400">
                            -{Math.abs(f.impact).toFixed(2)}
                          </span>
                        </li>
                      ))
                    ) : (
                      <li className="text-xs text-slate-500">
                        Few retention protections currently active.
                      </li>
                    )}
                  </ul>
                </div>
              </div>

              {/* Recommended Actions */}
              <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/30">
                <div className="flex items-center gap-2 text-sm font-semibold text-indigo-900 dark:text-indigo-200">
                  <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  <span>Recommended Retention Actions</span>
                </div>
                <div className="mt-3 space-y-2.5">
                  {prediction.recommendations?.map((rec, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-2.5 rounded-xl bg-white/80 p-3 dark:bg-slate-900/80"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
                      <div>
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">
                          {rec.title}
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          {rec.action}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
