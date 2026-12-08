import React, { useCallback, useEffect, useState } from 'react';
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

const READ_NOTIFS_KEY = 'churnintel_read_notifications';
const DISMISSED_NOTIFS_KEY = 'churnintel_dismissed_notifications';

function loadStoredIdSet(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? new Set(JSON.parse(raw)) : new Set();
  } catch {
    return new Set();
  }
}

function saveStoredIdSet(key, set) {
  localStorage.setItem(key, JSON.stringify([...set]));
}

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
  notifications,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onDismissNotification,
  onClearAllNotifications,
  onRefreshNotifications,
}) {
  const location = useLocation();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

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
          user={user}
          onLogout={onLogout}
          notifications={notifications}
          onMarkNotificationRead={onMarkNotificationRead}
          onMarkAllNotificationsRead={onMarkAllNotificationsRead}
          onDismissNotification={onDismissNotification}
          onClearAllNotifications={onClearAllNotifications}
          onRefreshNotifications={onRefreshNotifications}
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
                  onToggleDarkMode={() => setDarkMode((d) => !d)}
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
  const [notifications, setNotifications] = useState([]);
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

  const buildSystemNotifications = useCallback((statusRes, dashRes, healthRes) => {
    const readIds = loadStoredIdSet(READ_NOTIFS_KEY);
    const dismissedIds = loadStoredIdSet(DISMISSED_NOTIFS_KEY);

    const kpis = dashRes?.kpis;
    const quality = statusRes?.quality;
    const items = [];

    if (kpis) {
      items.push({
        id: 'sys-high-risk',
        type: 'high',
        title: `${kpis.high_risk_customers.toLocaleString()} High-Risk Customers`,
        message: `$${Math.round(kpis.revenue_at_risk).toLocaleString()}/mo recurring revenue requires proactive retention outreach.`,
        timeLabel: 'Live risk scan',
        link: '/customers',
      });

      items.push({
        id: 'sys-churn-rate',
        type: 'warning',
        title: `Overall Churn Rate: ${kpis.churn_rate}%`,
        message: 'Review prioritized retention recommendations to protect at-risk cohorts.',
        timeLabel: 'Analytics summary',
        link: '/business-insights',
      });
    }

    if (healthRes?.selected_model && kpis) {
      items.push({
        id: 'sys-model-ready',
        type: 'info',
        title: `AI Engine Ready (${healthRes.selected_model})`,
        message: `Scored ${kpis.total_customers.toLocaleString()} customer profiles with SHAP explainability.`,
        timeLabel: 'Model pipeline',
        link: '/model-performance',
      });
    }

    if (quality?.columns_with_missing > 0) {
      items.push({
        id: 'sys-data-quality',
        type: 'info',
        title: 'Data Quality Check Completed',
        message: `${quality.columns_with_missing} column(s) had ${quality.total_missing_values} missing values auto-handled cleanly.`,
        timeLabel: 'Dataset check',
        link: '/customers',
      });
    }

    return items
      .filter((item) => !dismissedIds.has(item.id))
      .map((item) => ({ ...item, read: readIds.has(item.id) }));
  }, []);

  const refreshStatus = useCallback(async () => {
    try {
      const [statusRes, dashRes, healthRes] = await Promise.all([
        api.getDatasetStatus(),
        api.getDashboard().catch(() => null),
        api.health().catch(() => null),
      ]);
      setDatasetInfo({
        isDemo: statusRes.is_demo,
        datasetName: statusRes.dataset_name,
      });

      const sysItems = buildSystemNotifications(statusRes, dashRes, healthRes);
      setNotifications((prev) => {
        const activityItems = prev.filter((n) => !n.id.startsWith('sys-'));
        return [...activityItems, ...sysItems];
      });
    } catch {
      // Keep UI functional even if backend poll fails transiently
    }
  }, [buildSystemNotifications]);

  useEffect(() => {
    if (user) {
      refreshStatus();
    }
  }, [user, refreshStatus]);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4500);

    // Also log action into the notification center so users can review recent activity
    const newId = `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const nowTime = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    setNotifications((prev) => [
      {
        id: newId,
        type: type === 'error' ? 'error' : 'success',
        title: type === 'error' ? 'Action Failed' : 'System Activity',
        message,
        timeLabel: nowTime,
        read: false,
      },
      ...prev.slice(0, 14),
    ]);
  };

  const handleMarkNotificationRead = (id) => {
    const readIds = loadStoredIdSet(READ_NOTIFS_KEY);
    readIds.add(id);
    saveStoredIdSet(READ_NOTIFS_KEY, readIds);
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const handleMarkAllNotificationsRead = () => {
    const readIds = loadStoredIdSet(READ_NOTIFS_KEY);
    notifications.forEach((n) => readIds.add(n.id));
    saveStoredIdSet(READ_NOTIFS_KEY, readIds);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleDismissNotification = (id) => {
    if (id.startsWith('sys-')) {
      const dismissedIds = loadStoredIdSet(DISMISSED_NOTIFS_KEY);
      dismissedIds.add(id);
      saveStoredIdSet(DISMISSED_NOTIFS_KEY, dismissedIds);
    }
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const handleClearAllNotifications = () => {
    const dismissedIds = loadStoredIdSet(DISMISSED_NOTIFS_KEY);
    notifications.forEach((n) => {
      if (n.id.startsWith('sys-')) dismissedIds.add(n.id);
    });
    saveStoredIdSet(DISMISSED_NOTIFS_KEY, dismissedIds);
    setNotifications([]);
  };

  const handleRefreshNotifications = async () => {
    localStorage.removeItem(DISMISSED_NOTIFS_KEY);
    localStorage.removeItem(READ_NOTIFS_KEY);
    await refreshStatus();
  };

  const handleLoginSuccess = (authenticatedUser) => {
    setUser(authenticatedUser);
    refreshStatus();
  };

  const handleLogout = () => {
    logoutSession();
    setUser(null);
    navigate('/login', { replace: true });
    setToast({ message: 'Signed out successfully.', type: 'success' });
    setTimeout(() => {
      setToast((prev) =>
        prev?.message === 'Signed out successfully.' ? null : prev
      );
    }, 3500);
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
              notifications={notifications}
              onMarkNotificationRead={handleMarkNotificationRead}
              onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
              onDismissNotification={handleDismissNotification}
              onClearAllNotifications={handleClearAllNotifications}
              onRefreshNotifications={handleRefreshNotifications}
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
