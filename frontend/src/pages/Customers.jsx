import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  UploadCloud,
  Search,
  ChevronLeft,
  ChevronRight,
  Eye,
  Database,
  FileSpreadsheet,
  AlertCircle,
  CheckCircle2,
  ArrowUpDown,
} from 'lucide-react';
import RiskBadge from '../components/RiskBadge';
import LoadingSpinner from '../components/Loading';
import CustomerDetailModal from '../components/CustomerDetailModal';
import { api } from '../services/api';

export default function Customers({ onNotify, onDatasetChange }) {
  const [searchParams] = useSearchParams();
  const [customers, setCustomers] = useState([]);
  const [quality, setQuality] = useState(null);
  const [isDemo, setIsDemo] = useState(true);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState('');

  // Filters & Pagination
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [riskFilter, setRiskFilter] = useState('ALL');
  const [contractFilter, setContractFilter] = useState('ALL');
  const [churnFilter, setChurnFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('churn_probability');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  useEffect(() => {
    const paramSearch = searchParams.get('search');
    if (paramSearch !== null) {
      setSearch(paramSearch);
      setPage(1);
    }
  }, [searchParams]);

  const fetchCustomers = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getCustomers({
        search,
        risk_level: riskFilter,
        contract: contractFilter,
        churn_status: churnFilter,
        sort_by: sortBy,
        sort_order: sortOrder,
        page,
        page_size: 12,
      });
      setCustomers(res.items || []);
      setQuality(res.quality || null);
      setIsDemo(res.is_demo);
      setTotalPages(res.total_pages || 1);
      setTotalCount(res.total || 0);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, [search, riskFilter, contractFilter, churnFilter, sortBy, sortOrder, page]);

  const handleFileUpload = async (file) => {
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const res = await api.uploadDataset(file);
      onNotify?.(res.message, 'success');
      onDatasetChange?.();
      setPage(1);
      fetchCustomers();
    } catch (err) {
      setError(err.message);
      onNotify?.(err.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleLoadDemo = async () => {
    setUploading(true);
    try {
      const res = await api.loadDemoData();
      onNotify?.(res.message, 'success');
      onDatasetChange?.();
      setPage(1);
      fetchCustomers();
    } catch (err) {
      onNotify?.(err.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const toggleSort = (col) => {
    if (sortBy === col) {
      setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(col);
      setSortOrder('desc');
    }
    setPage(1);
  };

  return (
    <div className="space-y-6">
      {/* CSV Upload + Data Quality Summary */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Upload Dropzone */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Upload Customer CSV
            </h2>
            {!isDemo && (
              <button
                onClick={handleLoadDemo}
                className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 hover:bg-amber-100 dark:bg-amber-950/60 dark:text-amber-300"
              >
                <Database className="h-3 w-3" />
                Load Demo Data
              </button>
            )}
          </div>

          <label
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              const file = e.dataTransfer.files?.[0];
              if (file) handleFileUpload(file);
            }}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition-colors ${
              dragActive
                ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40'
                : 'border-slate-300 hover:border-indigo-400 dark:border-slate-700'
            }`}
          >
            <UploadCloud className="h-8 w-8 text-indigo-500" />
            <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-200">
              {uploading ? 'Uploading & scoring customers...' : 'Drag & drop CSV here, or click to browse'}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Requires columns: tenure, Contract, MonthlyCharges, InternetService, PaymentMethod
            </p>
            <input
              type="file"
              accept=".csv"
              className="hidden"
              disabled={uploading}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFileUpload(file);
                e.target.value = '';
              }}
            />
          </label>
        </div>

        {/* Data Quality Summary */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="h-4.5 w-4.5 text-indigo-500" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Dataset Quality Summary
              </h2>
            </div>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                isDemo
                  ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                  : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
              }`}
            >
              {isDemo ? 'Sample Demo Data' : 'Uploaded Dataset'}
            </span>
          </div>

          {quality && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                  <p className="text-[11px] uppercase text-slate-500">Customers</p>
                  <p className="mt-1 text-lg font-bold tabular-nums">
                    {quality.row_count.toLocaleString()}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                  <p className="text-[11px] uppercase text-slate-500">Columns</p>
                  <p className="mt-1 text-lg font-bold tabular-nums">
                    {quality.column_count}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                  <p className="text-[11px] uppercase text-slate-500">Numerical</p>
                  <p className="mt-1 text-lg font-bold tabular-nums">
                    {quality.numeric_columns.length}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                  <p className="text-[11px] uppercase text-slate-500">Categorical</p>
                  <p className="mt-1 text-lg font-bold tabular-nums">
                    {quality.categorical_columns.length}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  Your dataset contains{' '}
                  <strong>{quality.row_count.toLocaleString()} customers</strong>.
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                  <AlertCircle className="h-4 w-4 text-amber-500" />
                  {quality.columns_with_missing === 0
                    ? '0 columns contain missing values.'
                    : `${quality.columns_with_missing} column(s) contain ${quality.total_missing_values} missing values (auto-handled cleanly).`}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
          {error}
        </div>
      )}

      {/* Search, Filter & Customer Table */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by ID, contract, payment..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={riskFilter}
              onChange={(e) => {
                setRiskFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by risk level"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="ALL">All Risk Levels</option>
              <option value="HIGH">High Risk</option>
              <option value="MEDIUM">Medium Risk</option>
              <option value="LOW">Low Risk</option>
            </select>

            <select
              value={contractFilter}
              onChange={(e) => {
                setContractFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by contract"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="ALL">All Contracts</option>
              <option value="Month-to-month">Month-to-month</option>
              <option value="One year">One year</option>
              <option value="Two year">Two year</option>
            </select>

            <select
              value={churnFilter}
              onChange={(e) => {
                setChurnFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by churn status"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="ALL">All Statuses</option>
              <option value="Yes">Churned (Yes)</option>
              <option value="No">Retained (No)</option>
            </select>
          </div>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading customers..." />
        ) : customers.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
              No customers match your current filters.
            </p>
            <button
              onClick={() => {
                setSearch('');
                setRiskFilter('ALL');
                setContractFilter('ALL');
                setChurnFilter('ALL');
              }}
              className="mt-3 rounded-xl bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-300"
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <th className="py-3 pr-4">
                      <button
                        onClick={() => toggleSort('customerID')}
                        className="inline-flex items-center gap-1 hover:text-slate-800 dark:hover:text-white"
                      >
                        Customer ID <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="py-3 pr-4">
                      <button
                        onClick={() => toggleSort('tenure')}
                        className="inline-flex items-center gap-1 hover:text-slate-800 dark:hover:text-white"
                      >
                        Tenure <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="py-3 pr-4">Contract</th>
                    <th className="py-3 pr-4">
                      <button
                        onClick={() => toggleSort('MonthlyCharges')}
                        className="inline-flex items-center gap-1 hover:text-slate-800 dark:hover:text-white"
                      >
                        Monthly Charges <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="py-3 pr-4">
                      <button
                        onClick={() => toggleSort('churn_probability')}
                        className="inline-flex items-center gap-1 hover:text-slate-800 dark:hover:text-white"
                      >
                        Churn Probability <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="py-3 pr-4">Risk</th>
                    <th className="py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {customers.map((c) => (
                    <tr
                      key={c.customerID}
                      onClick={() => setSelectedCustomerId(c.customerID)}
                      className="cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    >
                      <td className="py-3 pr-4 font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                        {c.customerID}
                      </td>
                      <td className="py-3 pr-4 tabular-nums">{c.tenure} mo</td>
                      <td className="py-3 pr-4">{c.Contract}</td>
                      <td className="py-3 pr-4 tabular-nums">
                        ${c.MonthlyCharges.toFixed(2)}
                      </td>
                      <td className="py-3 pr-4 font-semibold tabular-nums">
                        {(c.churn_probability * 100).toFixed(1)}%
                      </td>
                      <td className="py-3 pr-4">
                        <RiskBadge level={c.risk_level} />
                      </td>
                      <td className="py-3 text-right">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedCustomerId(c.customerID);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <span>
                Showing page <strong>{page}</strong> of <strong>{totalPages}</strong> (
                {totalCount.toLocaleString()} matching customers)
              </span>
              <div className="flex items-center gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-medium disabled:opacity-40 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Prev
                </button>
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-medium disabled:opacity-40 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                >
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      <CustomerDetailModal
        customerId={selectedCustomerId}
        onClose={() => setSelectedCustomerId('')}
      />
    </div>
  );
}
