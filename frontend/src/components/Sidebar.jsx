import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Sparkles,
  Compass,
  BarChart3,
  Cpu,
  BrainCircuit,
  Lightbulb,
  FileText,
  Settings,
  UserCheck,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  X,
} from 'lucide-react';

const NAV_GROUPS = [
  {
    title: 'MAIN',
    items: [
      { to: '/dashboard', aliases: ['/'], label: 'Dashboard', icon: LayoutDashboard },
      { to: '/customers', label: 'Customers', icon: Users },
      {
        to: '/predict',
        aliases: ['/predict-churn'],
        label: 'Predict Churn',
        icon: Sparkles,
      },
      {
        to: '/explorer',
        aliases: ['/data-explorer'],
        label: 'Data Explorer',
        icon: Compass,
      },
    ],
  },
  {
    title: 'ANALYSIS',
    items: [
      { to: '/analytics', label: 'Analytics', icon: BarChart3 },
      {
        to: '/models',
        aliases: ['/model-performance'],
        label: 'Model Performance',
        icon: Cpu,
      },
      { to: '/explainability', label: 'Explainability', icon: BrainCircuit },
      {
        to: '/insights',
        aliases: ['/business-insights'],
        label: 'Business Insights',
        icon: Lightbulb,
      },
    ],
  },
  {
    title: 'OTHER',
    items: [
      { to: '/reports', label: 'Reports', icon: FileText },
      {
        to: '/profile',
        aliases: ['/profile/edit'],
        label: 'Profile',
        icon: UserCheck,
      },
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

export default function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) {
  const location = useLocation();

  const renderNavContent = (isMobile = false) => (
    <div className="flex h-full flex-col justify-between bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800">
      <div>
        {/* Brand header */}
        <div className="flex h-16 items-center justify-between px-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <ShieldAlert className="h-5 w-5" />
            </div>
            {(!collapsed || isMobile) && (
              <div className="truncate">
                <p className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">
                  ChurnGuard AI
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Retention Analytics
                </p>
              </div>
            )}
          </div>

          {isMobile ? (
            <button
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
          ) : (
            <button
              onClick={onToggleCollapse}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden lg:flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {collapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </button>
          )}
        </div>

        {/* Grouped navigation */}
        <nav className="space-y-6 px-3 py-5" aria-label="Primary Sidebar">
          {NAV_GROUPS.map((group) => (
            <div key={group.title}>
              {(!collapsed || isMobile) && (
                <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  {group.title}
                </p>
              )}
              <ul className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        onClick={isMobile ? onCloseMobile : undefined}
                        title={collapsed && !isMobile ? item.label : undefined}
                        className={({ isActive }) => {
                          const active =
                            isActive ||
                            (item.aliases && item.aliases.includes(location.pathname));
                          return `group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                            active
                              ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 shadow-sm ring-1 ring-indigo-200/70 dark:ring-indigo-800/60'
                              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                          } ${collapsed && !isMobile ? 'justify-center px-2' : ''}`;
                        }}
                      >
                        <Icon className="h-4.5 w-4.5 shrink-0" />
                        {(!collapsed || isMobile) && (
                          <span className="truncate">{item.label}</span>
                        )}
                        {collapsed && !isMobile && (
                          <span className="pointer-events-none absolute left-full ml-3 z-50 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 dark:bg-slate-700">
                            {item.label}
                          </span>
                        )}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      {/* Bottom tagline */}
      {(!collapsed || isMobile) && (
        <div className="p-4 border-t border-slate-200 dark:border-slate-800">
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
            <p className="text-xs font-medium text-slate-700 dark:text-slate-200">
              Identify customers at risk before they leave.
            </p>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Powered by Scikit-learn & SHAP
            </p>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-all duration-200 ${
          collapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen">{renderNavContent(false)}</div>
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full">
            {renderNavContent(true)}
          </div>
        </div>
      )}
    </>
  );
}
