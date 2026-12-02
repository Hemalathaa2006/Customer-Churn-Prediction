import React, { useEffect, useState } from 'react';
import {
  BrowserRouter,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './pages/Dashboard';
import Customers from './pages/Customers';
import PredictChurn from './pages/PredictChurn';
import DataExplorer from './pages/DataExplorer';
import Analytics from './pages/Analytics';
import ModelPerformance from './pages/ModelPerformance';
import Explainability from './pages/Explainability';
import BusinessInsights from './pages/BusinessInsights';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import { api } from './services/api';

const PAGE_META = {
  '/': { title: 'Dashboard', breadcrumb: 'Overview' },
  '/customers': { title: 'Customers', breadcrumb: 'Customer Data' },
  '/predict': { title: 'Predict Churn', breadcrumb: 'Single & Batch Scoring' },
  '/explorer': { title: 'Data Explorer', breadcrumb: 'Interactive Exploration' },
  '/analytics': { title: 'Analytics', breadcrumb: 'Churn Patterns' },
  '/models': { title: 'Model Performance', breadcrumb: 'ML Evaluation' },
  '/explainability': { title: 'Explainability', breadcrumb: 'SHAP Insights' },
  '/insights': { title: 'Business Insights', breadcrumb: 'Retention Strategy' },
  '/reports': { title: 'Reports', breadcrumb: 'Executive Exports' },
  '/settings': { title: 'Settings', breadcrumb: 'Configuration' },
};

function AppShell() {
  const location = useLocation();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('churn_theme') === 'dark';
  });
  const [datasetInfo, setDatasetInfo] = useState({
    isDemo: true,
    datasetName: 'Demo Telco Dataset',
  });
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('churn_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('churn_theme', 'light');
    }
  }, [darkMode]);

  const refreshStatus = () => {
    api
      .getDatasetStatus()
      .then((res) => {
        setDatasetInfo({
          isDemo: res.is_demo,
          datasetName: res.dataset_name,
        });
      })
      .catch(() => {});
  };

  useEffect(() => {
    refreshStatus();
  }, []);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  };

  const handleLoadDemo = async () => {
    try {
      const res = await api.loadDemoData();
      showToast(res.message, 'success');
      refreshStatus();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const meta = PAGE_META[location.pathname] || PAGE_META['/'];

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          title={meta.title}
          breadcrumb={meta.breadcrumb}
          isDemo={datasetInfo.isDemo}
          datasetName={datasetInfo.datasetName}
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode((d) => !d)}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onLoadDemo={handleLoadDemo}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          <Routes>
            <Route
              path="/"
              element={
                <Dashboard
                  onNotify={showToast}
                  onDatasetChange={refreshStatus}
                />
              }
            />
            <Route
              path="/customers"
              element={
                <Customers
                  onNotify={showToast}
                  onDatasetChange={refreshStatus}
                />
              }
            />
            <Route
              path="/predict"
              element={<PredictChurn onNotify={showToast} />}
            />
            <Route path="/explorer" element={<DataExplorer />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route
              path="/models"
              element={<ModelPerformance onNotify={showToast} />}
            />
            <Route path="/explainability" element={<Explainability />} />
            <Route path="/insights" element={<BusinessInsights />} />
            <Route path="/reports" element={<Reports />} />
            <Route
              path="/settings"
              element={
                <Settings
                  darkMode={darkMode}
                  onToggleDarkMode={() => setDarkMode((d) => !d)}
                  onNotify={showToast}
                  onDatasetChange={refreshStatus}
                />
              }
            />
          </Routes>
        </main>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-medium shadow-xl ${
            toast.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-200'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="h-4.5 w-4.5 shrink-0" />
          ) : (
            <CheckCircle2 className="h-4.5 w-4.5 shrink-0" />
          )}
          <span>{toast.message}</span>
          <button
            onClick={() => setToast(null)}
            aria-label="Close notification"
            className="ml-1 rounded-lg p-0.5 hover:bg-black/5"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  );
}
