import React, { useEffect, useRef, useState } from 'react';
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
  ChevronDown,
  User,
  Edit3,
  Settings,
  LogOut,
  Check,
  CheckCheck,
  Trash2,
  RefreshCw,
  AlertTriangle,
  Info,
  CheckCircle2,
  X,
} from 'lucide-react';

export default function Header({
  title,
  breadcrumb,
  isDemo,
  datasetName,
  darkMode,
  onToggleDarkMode,
  onOpenMobileMenu,
  user,
  onLogout,
  notifications = [],
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onDismissNotification,
  onClearAllNotifications,
  onRefreshNotifications,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showNotif, setShowNotif] = useState(false);
  const [notifFilter, setNotifFilter] = useState('all'); // all | unread
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  const notifRef = useRef(null);
  const profileRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setShowNotif(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setShowProfileMenu(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setShowNotif(false);
        setShowProfileMenu(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    navigate(`/customers?search=${encodeURIComponent(searchQuery.trim())}`);
    setSearchQuery('');
  };

  const initials = (user?.name || 'A')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  const unreadCount = notifications.filter((n) => !n.read).length;
  const visibleNotifications =
    notifFilter === 'unread'
      ? notifications.filter((n) => !n.read)
      : notifications;

  const getSeverityBadge = (type) => {
    if (type === 'high' || type === 'error') {
      return {
        icon: AlertTriangle,
        cls: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400',
      };
    }
    if (type === 'warning') {
      return {
        icon: AlertTriangle,
        cls: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
      };
    }
    if (type === 'success') {
      return {
        icon: CheckCircle2,
        cls: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
      };
    }
    return {
      icon: Info,
      cls: 'bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400',
    };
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

      {/* Right: Search, Dataset Badge, Theme Toggle, Notifications, Profile Dropdown */}
      <div className="flex items-center gap-2 sm:gap-3">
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

        {/* Active Dataset Pill */}
        <div
          title={datasetName}
          className="hidden sm:flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium border border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300"
        >
          <Database className="h-3.5 w-3.5" />
          <span>{isDemo ? 'Active Dataset' : 'Custom CSV'}</span>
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

        {/* Notification Management Center */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => {
              setShowNotif((prev) => !prev);
              setShowProfileMenu(false);
            }}
            aria-label="Notifications"
            aria-expanded={showNotif}
            className="relative rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span
                aria-label={`${unreadCount} unread notifications`}
                className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white shadow-xs"
              >
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {showNotif && (
            <div
              role="region"
              aria-label="Notifications panel"
              className="absolute right-0 mt-2 w-80 sm:w-96 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900 z-50"
            >
              {/* Popover Header */}
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                    Notifications
                  </h2>
                  {unreadCount > 0 && (
                    <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                      {unreadCount} unread
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={onMarkAllNotificationsRead}
                      title="Mark all as read"
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/50"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      Mark all read
                    </button>
                  )}
                  {notifications.length > 0 && (
                    <button
                      type="button"
                      onClick={onClearAllNotifications}
                      title="Clear all notifications"
                      aria-label="Clear all notifications"
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-rose-600 dark:hover:bg-slate-800"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Filter Tabs */}
              <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/60 px-3 py-1.5 text-xs dark:border-slate-800 dark:bg-slate-800/40">
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setNotifFilter('all')}
                    className={`rounded-lg px-2.5 py-1 font-medium transition-colors ${
                      notifFilter === 'all'
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                        : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                    }`}
                  >
                    All ({notifications.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setNotifFilter('unread')}
                    className={`rounded-lg px-2.5 py-1 font-medium transition-colors ${
                      notifFilter === 'unread'
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                        : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                    }`}
                  >
                    Unread ({unreadCount})
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onRefreshNotifications}
                  title="Refresh system alerts"
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <RefreshCw className="h-3 w-3" />
                  Refresh
                </button>
              </div>

              {/* Notification List */}
              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                {visibleNotifications.length === 0 ? (
                  <div className="px-4 py-8 text-center">
                    <Bell className="mx-auto h-7 w-7 text-slate-300 dark:text-slate-600" />
                    <p className="mt-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                      {notifFilter === 'unread'
                        ? 'No unread notifications'
                        : "You're all caught up"}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      Click Refresh to reload active churn alerts.
                    </p>
                  </div>
                ) : (
                  visibleNotifications.map((item) => {
                    const sev = getSeverityBadge(item.type);
                    const Icon = sev.icon;
                    return (
                      <div
                        key={item.id}
                        className={`group flex items-start gap-3 px-4 py-3 transition-colors ${
                          item.read
                            ? 'bg-white dark:bg-slate-900'
                            : 'bg-indigo-50/40 dark:bg-indigo-950/20'
                        } hover:bg-slate-50 dark:hover:bg-slate-800/60`}
                      >
                        <div
                          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${sev.cls}`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            onMarkNotificationRead?.(item.id);
                            if (item.link) {
                              setShowNotif(false);
                              navigate(item.link);
                            }
                          }}
                          className="min-w-0 flex-1 text-left"
                        >
                          <div className="flex items-center gap-1.5">
                            {!item.read && (
                              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-600 dark:bg-indigo-400" />
                            )}
                            <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                              {item.title}
                            </p>
                          </div>
                          <p className="mt-0.5 text-[11px] leading-snug text-slate-600 dark:text-slate-300">
                            {item.message}
                          </p>
                          <p className="mt-1 text-[10px] text-slate-400">
                            {item.timeLabel}
                          </p>
                        </button>

                        <div className="flex shrink-0 items-center gap-1">
                          {!item.read && (
                            <button
                              type="button"
                              onClick={() => onMarkNotificationRead?.(item.id)}
                              title="Mark as read"
                              aria-label={`Mark ${item.title} as read`}
                              className="rounded-md p-1 text-slate-400 hover:bg-slate-200/70 hover:text-indigo-600 dark:hover:bg-slate-700"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onDismissNotification?.(item.id)}
                            title="Dismiss notification"
                            aria-label={`Dismiss ${item.title}`}
                            className="rounded-md p-1 text-slate-400 hover:bg-slate-200/70 hover:text-rose-600 dark:hover:bg-slate-700"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Footer */}
              <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-2 text-[11px] text-slate-500 flex items-center justify-between dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
                <span className="truncate">Dataset: {datasetName}</span>
                <button
                  type="button"
                  onClick={() => {
                    setShowNotif(false);
                    navigate('/settings');
                  }}
                  className="font-medium text-indigo-600 hover:underline dark:text-indigo-400 shrink-0 ml-2"
                >
                  Alert Settings
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Interactive Administrator Profile Dropdown */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => {
              setShowProfileMenu((prev) => !prev);
              setShowNotif(false);
            }}
            aria-label="Open profile menu"
            aria-expanded={showProfileMenu}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-left transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-pink-600 via-purple-600 to-blue-600 text-xs font-bold text-white shadow-xs">
              {user?.name ? initials : <UserCircle2 className="h-4 w-4" />}
            </div>
            <div className="hidden xl:block leading-tight pr-0.5">
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                {user?.name || 'Administrator'}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {user?.role || 'Business Analyst'}
              </p>
            </div>
            <ChevronDown className="hidden sm:block h-3.5 w-3.5 text-slate-400" />
          </button>

          {showProfileMenu && (
            <div
              role="menu"
              aria-label="Profile menu"
              className="absolute right-0 mt-2 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900 z-50"
            >
              <div className="border-b border-slate-100 bg-slate-50/80 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/60">
                <p className="text-[10px] font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
                  PROFILE
                </p>
                <p className="mt-1 truncate text-sm font-bold text-slate-900 dark:text-white">
                  {user?.name}
                </p>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                  {user?.email}
                </p>
                <span className="mt-1.5 inline-block rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                  {user?.role}
                </span>
              </div>

              <div className="p-1.5 space-y-0.5 text-sm">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setShowProfileMenu(false);
                    navigate('/profile');
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <User className="h-4 w-4 text-slate-500" />
                  <span>View Profile</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setShowProfileMenu(false);
                    navigate('/profile/edit');
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Edit3 className="h-4 w-4 text-slate-500" />
                  <span>Edit Profile</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setShowProfileMenu(false);
                    navigate('/settings');
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Settings className="h-4 w-4 text-slate-500" />
                  <span>Settings</span>
                </button>

                <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setShowProfileMenu(false);
                    onLogout?.();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Logout</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
