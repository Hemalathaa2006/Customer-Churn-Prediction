import React, { useState } from 'react';
import {
  Sparkles,
  UploadCloud,
  Download,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  FileSpreadsheet,
} from 'lucide-react';
import RiskBadge from '../components/RiskBadge';
import { api } from '../services/api';
import {
  DEFAULT_PREDICTION_FORM,
  FORM_OPTIONS,
  SAMPLE_PRESETS,
} from '../data/demoData';

export default function PredictChurn({ onNotify }) {
  const [activeTab, setActiveTab] = useState('single');

  // Single prediction state
  const [form, setForm] = useState(DEFAULT_PREDICTION_FORM);
  const [predicting, setPredicting] = useState(false);
  const [result, setResult] = useState(null);
  const [formError, setFormError] = useState('');

  // Batch prediction state
  const [batchFile, setBatchFile] = useState(null);
  const [batchLoading, setBatchLoading] = useState(false);
  const [batchResult, setBatchResult] = useState(null);
  const [batchError, setBatchError] = useState('');

  const updateField = (key, value) => {
    setForm((prev) => {
      const updated = { ...prev, [key]: value };
      if (key === 'tenure' || key === 'MonthlyCharges') {
        const t = Number(key === 'tenure' ? value : prev.tenure) || 0;
        const m = Number(key === 'MonthlyCharges' ? value : prev.MonthlyCharges) || 0;
        updated.TotalCharges = Number((t * m).toFixed(2));
      }
      return updated;
    });
  };

  const handleSinglePredict = async (e) => {
    e.preventDefault();
    setFormError('');

    if (Number(form.tenure) < 0 || Number(form.MonthlyCharges) <= 0) {
      setFormError('Tenure must be 0 or greater, and Monthly Charges must be greater than $0.');
      return;
    }

    setPredicting(true);
    try {
      const res = await api.predictSingle({
        ...form,
        SeniorCitizen: Number(form.SeniorCitizen),
        tenure: Number(form.tenure),
        MonthlyCharges: Number(form.MonthlyCharges),
        TotalCharges: Number(form.TotalCharges),
      });
      setResult(res);
      onNotify?.('Prediction completed successfully.', 'success');
    } catch (err) {
      setFormError(err.message);
      onNotify?.(err.message, 'error');
    } finally {
      setPredicting(false);
    }
  };

  const handleBatchUpload = async (file) => {
    if (!file) return;
    setBatchFile(file);
    setBatchError('');
    setBatchLoading(true);
    try {
      const res = await api.predictBatch(file);
      setBatchResult(res);
      onNotify?.(res.message, 'success');
    } catch (err) {
      setBatchError(err.message);
      setBatchResult(null);
      onNotify?.(err.message, 'error');
    } finally {
      setBatchLoading(false);
    }
  };

  const downloadBatchCsv = () => {
    if (!batchResult?.results?.length) return;
    const headers = [
      'customerID',
      'tenure',
      'Contract',
      'MonthlyCharges',
      'InternetService',
      'churn_percentage',
      'risk_level',
      'recommended_action',
    ];
    const rows = batchResult.results.map((r) =>
      headers
        .map((h) => `"${String(r[h] ?? '').replace(/"/g, '""')}"`)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'batch_churn_predictions.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Mode Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          <button
            onClick={() => setActiveTab('single')}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
              activeTab === 'single'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            Single Customer
          </button>
          <button
            onClick={() => setActiveTab('batch')}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
              activeTab === 'batch'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            Batch CSV Prediction
          </button>
        </div>

        {activeTab === 'single' && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-500">Quick presets:</span>
            {SAMPLE_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => setForm(preset.data)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                {preset.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {activeTab === 'single' ? (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Customer Input Form */}
          <form
            onSubmit={handleSinglePredict}
            className="xl:col-span-7 space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900"
          >
            {formError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
                {formError}
              </div>
            )}

            {/* Section 1: Customer Information */}
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white border-b border-slate-200 pb-2 dark:border-slate-800">
                1. Customer Information
              </h3>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Gender
                  </label>
                  <select
                    value={form.gender}
                    onChange={(e) => updateField('gender', e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  >
                    {FORM_OPTIONS.gender.map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Senior Citizen
                  </label>
                  <select
                    value={form.SeniorCitizen}
                    onChange={(e) => updateField('SeniorCitizen', Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value={0}>No</option>
                    <option value={1}>Yes</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Tenure (Months)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="120"
                    value={form.tenure}
                    onChange={(e) => updateField('tenure', e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Partner / Dependents
                  </label>
                  <select
                    value={form.Partner}
                    onChange={(e) => updateField('Partner', e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  >
                    {FORM_OPTIONS.yesNo.map((v) => (
                      <option key={v} value={v}>Partner: {v}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Section 2: Service Information */}
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white border-b border-slate-200 pb-2 dark:border-slate-800">
                2. Service Information
              </h3>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Internet Service
                  </label>
                  <select
                    value={form.InternetService}
                    onChange={(e) => updateField('InternetService', e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  >
                    {FORM_OPTIONS.internetService.map((v) => (
                      <option key={v} value={v}>{v}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Tech Support
                  </label>
                  <select
                    value={form.TechSupport}
                    onChange={(e) => updateField('TechSupport', e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  >
                    {FORM_OPTIONS.internetAddon.map((v) => (
                      <option key={v} value={v}>{v}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Online Security
                  </label>
                  <select
                    value={form.OnlineSecurity}
                    onChange={(e) => updateField('OnlineSecurity', e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  >
                    {FORM_OPTIONS.internetAddon.map((v) => (
                      <option key={v} value={v}>{v}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Streaming TV
                  </label>
                  <select
                    value={form.StreamingTV}
                    onChange={(e) => updateField('StreamingTV', e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  >
                    {FORM_OPTIONS.internetAddon.map((v) => (
                      <option key={v} value={v}>{v}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Section 3: Billing Information */}
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white border-b border-slate-200 pb-2 dark:border-slate-800">
                3. Billing Information
              </h3>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Contract Type
                  </label>
                  <select
                    value={form.Contract}
                    onChange={(e) => updateField('Contract', e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  >
                    {FORM_OPTIONS.contract.map((v) => (
                      <option key={v} value={v}>{v}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Payment Method
                  </label>
                  <select
                    value={form.PaymentMethod}
                    onChange={(e) => updateField('PaymentMethod', e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  >
                    {FORM_OPTIONS.paymentMethod.map((v) => (
                      <option key={v} value={v}>{v}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Monthly Charges ($)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    max="500"
                    value={form.MonthlyCharges}
                    onChange={(e) => updateField('MonthlyCharges', e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Total Charges ($)
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    value={form.TotalCharges}
                    onChange={(e) => updateField('TotalCharges', e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={predicting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-500 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              {predicting ? 'Running AI Prediction...' : 'Predict Churn'}
            </button>
          </form>

          {/* Result Card */}
          <div className="xl:col-span-5">
            {!result ? (
              <div className="flex h-full min-h-[380px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900">
                <Sparkles className="h-10 w-10 text-indigo-400" />
                <h3 className="mt-3 text-base font-semibold text-slate-900 dark:text-white">
                  Ready to Predict
                </h3>
                <p className="mt-1 max-w-xs text-sm text-slate-500 dark:text-slate-400">
                  Fill out the customer details or choose a preset, then click{' '}
                  <strong>Predict Churn</strong> to view probability, SHAP drivers, and
                  retention actions.
                </p>
              </div>
            ) : (
              <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="text-center border-b border-slate-200 pb-5 dark:border-slate-800">
                  <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
                    CHURN RISK
                  </p>
                  <div className="mt-2 flex justify-center">
                    <RiskBadge level={result.risk_level} />
                  </div>
                  <p className="mt-4 text-5xl font-extrabold tabular-nums text-slate-900 dark:text-white">
                    {result.churn_percentage}%
                  </p>
                  <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                    Probability of Churn · Confidence {result.confidence}%
                  </p>

                  <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        result.risk_level === 'HIGH'
                          ? 'bg-rose-500'
                          : result.risk_level === 'MEDIUM'
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                      }`}
                      style={{
                        width: `${Math.min(100, Math.max(4, result.churn_percentage))}%`,
                      }}
                    />
                  </div>
                </div>

                {/* Main Contributing Factors */}
                <div>
                  <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Main Risk Factors
                  </h4>
                  <ul className="mt-2 space-y-1.5 text-sm">
                    {result.main_risk_factors?.length ? (
                      result.main_risk_factors.map((bullet) => (
                        <li
                          key={bullet}
                          className="rounded-lg bg-rose-50/70 px-3 py-1.5 text-rose-900 dark:bg-rose-950/30 dark:text-rose-200"
                        >
                          {bullet}
                        </li>
                      ))
                    ) : (
                      <li className="text-xs text-slate-500">
                        No strong risk-increasing factors.
                      </li>
                    )}
                  </ul>

                  {result.protective_factors?.length > 0 && (
                    <>
                      <h4 className="mt-4 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Protective Factors
                      </h4>
                      <ul className="mt-2 space-y-1.5 text-sm">
                        {result.protective_factors.map((bullet) => (
                          <li
                            key={bullet}
                            className="rounded-lg bg-emerald-50/70 px-3 py-1.5 text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200"
                          >
                            {bullet}
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </div>

                {/* Recommendation */}
                <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/30">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-800 dark:text-indigo-300">
                    <CheckCircle2 className="h-4 w-4" />
                    Recommended Action
                  </div>
                  <p className="mt-1.5 text-sm font-medium text-slate-800 dark:text-slate-100">
                    {result.recommended_action}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Batch Prediction Tab */
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Batch Customer Churn Prediction
            </h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Upload a CSV of customers (with or without a Churn column). We validate the
              columns, score every row, and let you download the enriched results.
            </p>

            <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 p-8 text-center transition-colors hover:border-indigo-400 dark:border-slate-700">
              <UploadCloud className="h-9 w-9 text-indigo-500" />
              <p className="mt-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
                {batchLoading
                  ? 'Scoring customers...'
                  : batchFile
                  ? `Selected: ${batchFile.name}`
                  : 'Click to upload CSV for batch prediction'}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Required columns: tenure, Contract, MonthlyCharges, InternetService, PaymentMethod
              </p>
              <input
                type="file"
                accept=".csv"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleBatchUpload(file);
                  e.target.value = '';
                }}
              />
            </label>

            {batchError && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
                {batchError}
              </div>
            )}
          </div>

          {batchResult && (
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <FileSpreadsheet className="h-5 w-5 text-indigo-500" />
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                      {batchResult.total_customers.toLocaleString()} Customers Scored
                    </h4>
                    <p className="text-xs text-slate-500">
                      High: {batchResult.high_risk_count} · Medium:{' '}
                      {batchResult.medium_risk_count} · Low: {batchResult.low_risk_count} · Avg{' '}
                      {batchResult.average_churn_probability}%
                    </p>
                  </div>
                </div>

                <button
                  onClick={downloadBatchCsv}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                >
                  <Download className="h-4 w-4" />
                  Download CSV
                </button>
              </div>

              <div className="overflow-x-auto max-h-96">
                <table className="w-full text-left text-sm">
                  <thead className="sticky top-0 bg-white dark:bg-slate-900">
                    <tr className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500 dark:border-slate-800">
                      <th className="py-3 pr-4">Customer ID</th>
                      <th className="py-3 pr-4">Contract</th>
                      <th className="py-3 pr-4">Monthly</th>
                      <th className="py-3 pr-4">Churn Probability</th>
                      <th className="py-3 pr-4">Risk Level</th>
                      <th className="py-3">Recommended Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {batchResult.results.slice(0, 100).map((row) => (
                      <tr key={row.customerID}>
                        <td className="py-2.5 pr-4 font-mono text-xs font-semibold">
                          {row.customerID}
                        </td>
                        <td className="py-2.5 pr-4">{row.Contract}</td>
                        <td className="py-2.5 pr-4 tabular-nums">
                          ${row.MonthlyCharges.toFixed(2)}
                        </td>
                        <td className="py-2.5 pr-4 font-semibold tabular-nums">
                          {row.churn_percentage}%
                        </td>
                        <td className="py-2.5 pr-4">
                          <RiskBadge level={row.risk_level} />
                        </td>
                        <td className="py-2.5 text-xs text-slate-600 dark:text-slate-300">
                          {row.recommended_action}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
