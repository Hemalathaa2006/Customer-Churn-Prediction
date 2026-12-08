import React, { useEffect, useState } from 'react';
import { Save, RefreshCw, Database, Sun, Moon } from 'lucide-react';
import { api } from '../services/api';

export default function Settings({
  darkMode,
  onToggleDarkMode,
  onNotify,
  onDatasetChange,
}) {
  const [highThreshold, setHighThreshold] = useState(0.65);
  const [mediumThreshold, setMediumThreshold] = useState(0.35);
  const [info, setInfo] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .getSettings()
      .then((res) => {
        setHighThreshold(res.high_threshold);
        setMediumThreshold(res.medium_threshold);
        setInfo(res);
      })
      .catch((err) => onNotify?.(err.message, 'error'));
  }, []);

  const handleSaveThresholds = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.updateSettings({
        high_threshold: Number(highThreshold),
        medium_threshold: Number(mediumThreshold),
      });
      onNotify?.(res.message, 'success');
    } catch (err) {
      onNotify?.(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleResetDemo = async () => {
    setSaving(true);
    try {
      const res = await api.loadDemoData();
      onNotify?.(res.message, 'success');
      onDatasetChange?.();
    } catch (err) {
      onNotify?.(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleRetrain = async () => {
    setSaving(true);
    try {
      const res = await api.retrainModels();
      onNotify?.(res.message, 'success');
    } catch (err) {
      onNotify?.(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      {/* Risk Threshold Settings */}
      <form
        onSubmit={handleSaveThresholds}
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-4"
      >
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Risk Classification Thresholds
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Adjust how churn probabilities map to LOW, MEDIUM, and HIGH risk categories.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Medium Risk Cutoff ({Math.round(mediumThreshold * 100)}%)
            </label>
            <input
              type="range"
              min="0.15"
              max="0.55"
              step="0.05"
              value={mediumThreshold}
              onChange={(e) => setMediumThreshold(Number(e.target.value))}
              className="w-full accent-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              High Risk Cutoff ({Math.round(highThreshold * 100)}%)
            </label>
            <input
              type="range"
              min="0.45"
              max="0.90"
              step="0.05"
              value={highThreshold}
              onChange={(e) => setHighThreshold(Number(e.target.value))}
              className="w-full accent-rose-500"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          Save & Rescore Customers
        </button>
      </form>

      {/* Appearance & Dataset Actions */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-4">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Appearance & Data Controls
        </h2>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
          <div>
            <p className="text-sm font-medium">Color Theme</p>
            <p className="text-xs text-slate-500">
              Switch between light and dark dashboard surfaces
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleDarkMode}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            {darkMode ? 'Light Mode' : 'Dark Mode'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            disabled={saving}
            onClick={handleResetDemo}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <Database className="h-4 w-4" />
            Reset Default Dataset
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={handleRetrain}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <RefreshCw className="h-4 w-4" />
            Retrain ML Pipeline
          </button>
        </div>

        {info && (
          <p className="text-xs text-slate-500">
            Active dataset: <strong>{info.dataset_name}</strong> · Active model:{' '}
            <strong>{info.selected_model}</strong>
          </p>
        )}
      </div>
    </div>
  );
}
