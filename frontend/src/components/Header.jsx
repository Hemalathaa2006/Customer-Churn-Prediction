import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Menu,
  Search,
  Bell,
  UserCircle2,
  Sun,
  Moon,
  Database,
  ChevronRight,
} from 'lucide-react';

export default function Header({
  title,
  breadcrumb,
  isDemo,
  datasetName,
  darkMode,
  onToggleDarkMode,
  onOpenMobileMenu,
  onLoadDemo,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showNotif, setShowNotif] = useState(false);
  const navigate = useNavigate();

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    navigate(`/customers?search=${encodeURIComponent(searchQuery.trim())}`);
    setSearchQuery('');
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/90 px-4 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90 sm:px-6">
      {/* Left: Mobile button + Title & Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <span>ChurnGuard AI</span>
            <ChevronRight className="h-3 w-3" />
            <span className="truncate">{breadcrumb || title}</span>
          </div>
          <h1 className="truncate text-base font-semibold text-slate-900 dark:text-white sm:text-lg">
            {title}
          </h1>
        </div>
      </div>

      {/* Right: Search, Dataset Badge, Theme Toggle, Notifications, Profile */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        <form onSubmit={handleSearchSubmit} className="relative hidden md:block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search customer ID..."
            aria-label="Search customer ID"
            className="w-48 lg:w-64 rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-9 pr-3 text-sm text-slate-800 placeholder-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-900"
          />
        </form>

        {/* Demo / Active Dataset Pill */}
        <div
          title={datasetName}
          className={`hidden sm:flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium border ${
            isDemo
              ? 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-300'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300'
          }`}
        >
          <Database className="h-3.5 w-3.5" />
          <span>{isDemo ? 'Demo Mode' : 'Custom CSV'}</span>
        </div>

        {/* Theme Switcher */}
        <button
          onClick={onToggleDarkMode}
          title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label="Toggle color theme"
          className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors"
        >
          {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => setShowNotif((prev) => !prev)}
            aria-label="Notifications"
            className="relative rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors"
          >
            <Bell className="h-4 w-4" />
            <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose-500" />
          </button>

          {showNotif && (
            <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl dark:border-slate-700 dark:bg-slate-900 z-50">
              <p className="text-xs font-semibold text-slate-900 dark:text-white mb-2">
                Platform Status
              </p>
              <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                <div className="rounded-lg bg-slate-50 dark:bg-slate-800 p-2">
                  Active dataset: <span className="font-medium">{datasetName}</span>
                </div>
                {isDemo && (
                  <button
                    onClick={() => {
                      setShowNotif(false);
                      onLoadDemo();
                    }}
                    className="w-full rounded-lg bg-indigo-50 dark:bg-indigo-950/60 px-2.5 py-1.5 text-left font-medium text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60"
                  >
                    Reload Demo Dataset & Models
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* User / Analyst Profile */}
        <div className="hidden sm:flex items-center gap-2 pl-1">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
            <UserCircle2 className="h-5 w-5" />
          </div>
          <div className="hidden xl:block leading-tight">
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
              Business Analyst
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Retention Team
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}
