import React, { useEffect, useState } from 'react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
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
import Profile from './pages/Profile';
import Login from './pages/Login';
import { api } from './services/api';
import { getCurrentUser, logoutSession } from './services/auth';

const PAGE_META = {
  '/': { title: 'Dashboard', breadcrumb: 'Overview' },
  '/dashboard': { title: 'Dashboard', breadcrumb: 'Overview' },
  '/customers': { title: 'Customers', breadcrumb: 'Customer Data' },
  '/predict': { title: 'Predict Churn', breadcrumb: 'Single & Batch Scoring' },
  '/predict-churn': { title: 'Predict Churn', breadcrumb: 'Single & Batch Scoring' },
  '/explorer': { title: 'Data Explorer', breadcrumb: 'Interactive Exploration' },
  '/data-explorer': { title: 'Data Explorer', breadcrumb: 'Interactive Exploration' },
  '/analytics': { title: 'Analytics', breadcrumb: 'Churn Patterns' },
  '/models': { title: 'Model Performance', breadcrumb: 'ML Evaluation' },
  '/model-performance': { title: 'Model Performance', breadcrumb: 'ML Evaluation' },
  '/explainability': { title: 'Explainability', breadcrumb: 'SHAP Insights' },
  '/insights': { title: 'Business Insights', breadcrumb: 'Retention Strategy' },
  '/business-insights': { title: 'Business Insights', breadcrumb: 'Retention Strategy' },
  '/reports': { title: 'Reports', breadcrumb: 'Executive Exports' },
  '/profile': { title: 'Administrator Profile', breadcrumb: 'Account' },
  '/profile/edit': { title: 'Edit Profile', breadcrumb: 'Account' },
  '/settings': { title: 'Settings', breadcrumb: 'Configuration' },
};

function ProtectedShell({
  user,
  onUserUpdate,
  onLogout,
  darkMode,
  onToggleDarkMode,
  datasetInfo,
  onRefreshStatus,
  onNotify,
}) {
  const location = useLocation();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const handleLoadDemo = async () => {
    try {
      const res = await api.loadDemoData();
      onNotify(res.message, 'success');
      onRefreshStatus();
    } catch (err) {
      onNotify(err.message, 'error');
    }
  };

  const meta = PAGE_META[location.pathname] || PAGE_META['/dashboard'];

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
          onToggleDarkMode={onToggleDarkMode}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onLoadDemo={handleLoadDemo}
          user={user}
          onLogout={onLogout}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route
              path="/dashboard"
              element={
                <Dashboard
                  onNotify={onNotify}
                  onDatasetChange={onRefreshStatus}
                />
              }
            />
            <Route
              path="/customers"
              element={
                <Customers
                  onNotify={onNotify}
                  onDatasetChange={onRefreshStatus}
                />
              }
            />
            <Route
              path="/predict"
              element={<PredictChurn onNotify={onNotify} />}
            />
            <Route
              path="/predict-churn"
              element={<PredictChurn onNotify={onNotify} />}
            />
            <Route path="/explorer" element={<DataExplorer />} />
            <Route path="/data-explorer" element={<DataExplorer />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route
              path="/models"
              element={<ModelPerformance onNotify={onNotify} />}
            />
            <Route
              path="/model-performance"
              element={<ModelPerformance onNotify={onNotify} />}
            />
            <Route path="/explainability" element={<Explainability />} />
            <Route path="/insights" element={<BusinessInsights />} />
            <Route path="/business-insights" element={<BusinessInsights />} />
            <Route path="/reports" element={<Reports />} />
            <Route
              path="/profile"
              element={
                <Profile
                  user={user}
                  onUserUpdate={onUserUpdate}
                  onNotify={onNotify}
                />
              }
            />
            <Route
              path="/profile/edit"
              element={
                <Profile
                  user={user}
                  onUserUpdate={onUserUpdate}
                  onNotify={onNotify}
                />
              }
            />
            <Route
              path="/settings"
              element={
                <Settings
                  darkMode={darkMode}
                  onToggleDarkMode={onToggleDarkMode}
                  onNotify={onNotify}
                  onDatasetChange={onRefreshStatus}
                />
              }
            />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

function AppRouter() {
  const navigate = useNavigate();
  const [user, setUser] = useState(() => getCurrentUser());
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('churn_theme') === 'dark';
  });
  const [datasetInfo, setDatasetInfo] = useState({
    isDemo: true,
    datasetName: 'Customer Churn Dataset',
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
    if (user) {
      refreshStatus();
    }
  }, [user]);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  };

  const handleLoginSuccess = (authenticatedUser) => {
    setUser(authenticatedUser);
    refreshStatus();
  };

  const handleLogout = () => {
    logoutSession();
    setUser(null);
    navigate('/login', { replace: true });
    showToast('Signed out successfully.', 'success');
  };

  return (
    <>
      <Routes>
        <Route
          path="/login"
          element={
            user ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <Login onLoginSuccess={handleLoginSuccess} />
            )
          }
        />
        <Route
          path="/*"
          element={
            <ProtectedShell
              user={user}
              onUserUpdate={setUser}
              onLogout={handleLogout}
              darkMode={darkMode}
              onToggleDarkMode={() => setDarkMode((d) => !d)}
              datasetInfo={datasetInfo}
              onRefreshStatus={refreshStatus}
              onNotify={showToast}
            />
          }
        />
      </Routes>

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
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRouter />
    </BrowserRouter>
  );
}
