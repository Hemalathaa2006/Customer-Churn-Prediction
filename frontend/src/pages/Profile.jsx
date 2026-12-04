import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  User,
  Mail,
  Shield,
  Clock,
  CheckCircle2,
  Save,
  AlertCircle,
  Edit3,
} from 'lucide-react';
import { updateUserProfile } from '../services/auth';

function formatLastLogin(isoString) {
  if (!isoString) return 'Not recorded';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Not recorded';
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function Profile({ user, onUserUpdate, onNotify }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nameInputRef = useRef(null);

  const shouldOpenEdit =
    location.pathname === '/profile/edit' || searchParams.get('edit') === '1';

  const [isEditing, setIsEditing] = useState(shouldOpenEdit);
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(user?.name || '');
    setEmail(user?.email || '');
  }, [user]);

  useEffect(() => {
    setIsEditing(shouldOpenEdit);
  }, [shouldOpenEdit]);

  useEffect(() => {
    if (isEditing && nameInputRef.current) {
      nameInputRef.current.focus();
    }
  }, [isEditing]);

  const initials = (user?.name || 'A')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  const handleSave = (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setSaving(true);
    try {
      const updatedUser = updateUserProfile({ name, email });
      onUserUpdate?.(updatedUser);
      setSuccessMsg('Profile updated successfully.');
      onNotify?.('Profile updated successfully.', 'success');
      setIsEditing(false);
      if (location.pathname === '/profile/edit') {
        navigate('/profile', { replace: true });
      }
    } catch (err) {
      setError(err.message);
      onNotify?.(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      {/* Top Enterprise Identity Header */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500" />
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-600 via-purple-600 to-blue-600 text-xl font-bold text-white shadow-md">
              {initials}
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
                PROFILE
              </p>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  {user?.name}
                </h2>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  {user?.status || 'Active'}
                </span>
              </div>
              <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">
                {user?.email}
              </p>
              <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                {user?.role}
              </p>
            </div>
          </div>

          <div className="flex flex-col items-start gap-2.5 sm:items-end">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/60">
              <p className="flex items-center gap-1.5 font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <Clock className="h-3.5 w-3.5" />
                Last Login
              </p>
              <p className="mt-1 font-medium text-slate-800 dark:text-slate-100">
                {formatLastLogin(user?.lastLogin)}
              </p>
            </div>

            {!isEditing && (
              <button
                type="button"
                onClick={() => {
                  setSuccessMsg('');
                  setError('');
                  setIsEditing(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Edit Profile
              </button>
            )}
          </div>
        </div>
      </div>

      {successMsg && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Profile Information */}
        <div
          className={`${
            isEditing ? 'lg:col-span-5' : 'lg:col-span-12'
          } rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-4`}
        >
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Profile Information
          </h3>

          <dl className={`grid grid-cols-1 gap-3 text-sm ${isEditing ? '' : 'sm:grid-cols-2'}`}>
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
              <dt className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Name
              </dt>
              <dd className="mt-1 font-semibold text-slate-900 dark:text-white">
                {user?.name}
              </dd>
            </div>

            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
              <dt className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Email
              </dt>
              <dd className="mt-1 font-semibold text-slate-900 dark:text-white break-all">
                {user?.email}
              </dd>
            </div>

            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
              <dt className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Role
              </dt>
              <dd className="mt-1 flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white">
                <Shield className="h-3.5 w-3.5 text-indigo-500" />
                {user?.role}
              </dd>
            </div>

            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
              <dt className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Account Status
              </dt>
              <dd className="mt-1 flex items-center gap-1.5 font-semibold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {user?.status || 'Active'}
              </dd>
            </div>
          </dl>
        </div>

        {/* Edit Profile Form */}
        {isEditing && (
          <form
            onSubmit={handleSave}
            className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-4"
          >
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Edit Profile
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Update your display name and sign-in email address.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200"
              >
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="profile-name"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5"
              >
                Name
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  ref={nameInputRef}
                  id="profile-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="profile-email"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5"
              >
                Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="profile-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="profile-role"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5"
              >
                Role (Read-Only)
              </label>
              <input
                id="profile-role"
                type="text"
                readOnly
                disabled
                value={user?.role || 'Business Analyst'}
                className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-3 py-2.5 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold tracking-wider text-white shadow-sm transition-colors hover:bg-indigo-500 disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                SAVE CHANGES
              </button>
              <button
                type="button"
                onClick={() => {
                  setName(user?.name || '');
                  setEmail(user?.email || '');
                  setError('');
                  setIsEditing(false);
                  if (location.pathname === '/profile/edit') {
                    navigate('/profile');
                  }
                }}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
