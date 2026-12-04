import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Lock,
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowDown,
  Activity,
  Cpu,
  Layers,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  KeyRound,
  X,
} from 'lucide-react';
import { loginWithEmail } from '../services/auth';

const VERTICAL_STREAMS = [
  { left: '6%', duration: '14s', delay: '0s', color: 'blue', mobile: true },
  { left: '15%', duration: '18s', delay: '-6s', color: 'pink', mobile: false },
  { left: '26%', duration: '12s', delay: '-3s', color: 'blue', mobile: true },
  { left: '38%', duration: '16s', delay: '-9s', color: 'pink', mobile: false },
  { left: '52%', duration: '15s', delay: '-2s', color: 'blue', mobile: true },
  { left: '66%', duration: '19s', delay: '-7s', color: 'pink', mobile: false },
  { left: '79%', duration: '13s', delay: '-4s', color: 'blue', mobile: true },
  { left: '91%', duration: '17s', delay: '-10s', color: 'pink', mobile: false },
];

const TELEMETRY_DROPS = [
  { left: '4%', text: '0.88 AUC', duration: '16s', delay: '-2s', tone: 'blue' },
  { left: '49%', text: 'RISK 94%', duration: '15s', delay: '-5s', tone: 'blue' },
  { left: '56%', text: 'AI NODE', duration: '21s', delay: '-11s', tone: 'pink' },
  { left: '94%', text: 'COHORT', duration: '18s', delay: '-7s', tone: 'pink' },
];

const CAPABILITIES = [
  {
    label: 'CUSTOMERS ANALYZED',
    detail: 'Multi-factor cohort profiling',
    icon: Layers,
    accent: 'blue',
  },
  {
    label: 'CHURN RISK',
    detail: 'Real-time probability scoring',
    icon: Activity,
    accent: 'pink',
  },
  {
    label: 'PREDICTION ENGINE',
    detail: 'Scikit-learn classification',
    icon: Cpu,
    accent: 'blue',
  },
  {
    label: 'RETENTION INSIGHTS',
    detail: 'SHAP explainable drivers',
    icon: TrendingUp,
    accent: 'pink',
  },
];

export default function Login({ onLoginSuccess }) {
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [authPhase, setAuthPhase] = useState('idle'); // idle | authenticating | granted
  const [showForgotDialog, setShowForgotDialog] = useState(false);

  const handleLogin = (e) => {
    e.preventDefault();
    if (authPhase !== 'idle') return;
    setError('');
    setAuthPhase('authenticating');

    setTimeout(() => {
      try {
        const user = loginWithEmail(email, password, rememberMe);
        setAuthPhase('granted');
        setTimeout(() => {
          onLoginSuccess?.(user);
          navigate('/dashboard', { replace: true });
        }, 420);
      } catch (err) {
        setAuthPhase('idle');
        setError(err.message || 'Invalid email or password.');
      }
    }, 450);
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#050816] text-slate-100 selection:bg-pink-500/30 selection:text-white">
      {/* Moving technical grid (GPU transform top -> bottom) */}
      <div
        aria-hidden="true"
        className="animate-grid-fall pointer-events-none absolute -top-14 inset-x-0 bottom-0 opacity-[0.18]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(59,130,246,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(236,72,153,0.16) 1px, transparent 1px)',
          backgroundSize: '56px 56px',
        }}
      />

      {/* Restrained Electric Blue & Pink/Magenta atmospheric corner glows (zero-cost radial gradients) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(620px circle at 10% 12%, rgba(37, 99, 235, 0.22), transparent 65%), radial-gradient(640px circle at 90% 88%, rgba(236, 72, 153, 0.20), transparent 65%)',
        }}
      />

      {/* Continuous Top -> Bottom Vertical Data Stream Background */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {VERTICAL_STREAMS.map((stream, idx) => (
          <div
            key={idx}
            style={{ left: stream.left }}
            className={`absolute inset-y-0 w-px bg-white/[0.05] ${
              stream.mobile ? 'block' : 'hidden md:block'
            }`}
          >
            <div
              style={{
                animationDuration: stream.duration,
                animationDelay: stream.delay,
              }}
              className={`animate-data-stream h-36 w-[2px] -translate-x-[0.5px] rounded-full ${
                stream.color === 'blue'
                  ? 'bg-gradient-to-b from-transparent via-blue-400/80 to-transparent shadow-[0_0_10px_rgba(59,130,246,0.8)]'
                  : 'bg-gradient-to-b from-transparent via-pink-400/80 to-transparent shadow-[0_0_10px_rgba(236,72,153,0.8)]'
              }`}
            />
          </div>
        ))}

        {/* Small descending analytical particles & telemetry tags */}
        {TELEMETRY_DROPS.map((item) => (
          <div
            key={item.text}
            style={{
              left: item.left,
              animationDuration: item.duration,
              animationDelay: item.delay,
            }}
            className="animate-particle-fall hidden sm:flex absolute top-0 flex-col items-center gap-1"
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                item.tone === 'blue'
                  ? 'bg-blue-400 shadow-[0_0_8px_#3b82f6]'
                  : 'bg-pink-400 shadow-[0_0_8px_#ec4899]'
              }`}
            />
            <span className="font-mono text-[10px] tracking-widest text-slate-400/55">
              {item.text}
            </span>
          </div>
        ))}

        {/* Subtle slow horizontal scanning line */}
        <div className="animate-scan-beam absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-blue-400/45 to-transparent" />
      </div>

      {/* Main Two-Column Industrial Composition */}
      <div className="relative z-10 mx-auto flex min-h-screen max-w-7xl flex-col justify-center px-5 py-10 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* LEFT SIDE: Visual / Branding & Platform Capabilities */}
          <section className="lg:col-span-7 space-y-7">
            {/* Industrial Status Indicators */}
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-2 rounded-md border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-1 font-mono text-[11px] font-medium tracking-wider text-emerald-300">
                <span className="animate-node-pulse h-1.5 w-1.5 rounded-full bg-emerald-400" />
                SYSTEM ONLINE
              </span>
              <span className="inline-flex items-center gap-2 rounded-md border border-pink-400/25 bg-pink-500/10 px-2.5 py-1 font-mono text-[11px] font-medium tracking-wider text-pink-300">
                <span className="h-1.5 w-1.5 rounded-full bg-pink-400" />
                AI ENGINE READY
              </span>
              <span className="inline-flex items-center gap-2 rounded-md border border-blue-400/25 bg-blue-500/10 px-2.5 py-1 font-mono text-[11px] font-medium tracking-wider text-blue-300">
                <span className="h-1.5 w-1.5 rounded-full bg-blue-400" />
                SECURE ACCESS
              </span>
            </div>

            {/* Hero Heading */}
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-blue-300/90">
                Secure access to customer intelligence
              </p>
              <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-white sm:text-5xl xl:text-6xl leading-[1.06]">
                CUSTOMER CHURN
                <span className="block bg-gradient-to-r from-pink-400 via-purple-400 to-blue-400 bg-clip-text text-transparent">
                  INTELLIGENCE
                </span>
              </h1>
              <p className="mt-3 font-mono text-sm font-medium tracking-wide text-slate-300 sm:text-base">
                Predict. Understand. Retain.
              </p>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-300/90 sm:text-base">
                AI-powered customer retention intelligence for smarter business decisions.
              </p>
            </div>

            {/* Data Flow Pipeline Indicator */}
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-white/10 bg-slate-900/60 px-3.5 py-2.5 font-mono text-[11px] tracking-wider text-slate-300 backdrop-blur-sm w-fit">
              <span className="text-blue-300">DATA</span>
              <ArrowDown className="h-3.5 w-3.5 text-purple-400" />
              <span className="text-indigo-300">PROCESSING</span>
              <ArrowDown className="h-3.5 w-3.5 text-purple-400" />
              <span className="text-pink-300">PREDICTION</span>
              <ArrowDown className="h-3.5 w-3.5 text-blue-400" />
              <span className="text-white">INTELLIGENCE</span>
            </div>

            {/* Platform Capabilities Grid */}
            <div className="space-y-2.5">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                Platform Capabilities
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {CAPABILITIES.map((cap) => {
                  const Icon = cap.icon;
                  const isBlue = cap.accent === 'blue';
                  return (
                    <div
                      key={cap.label}
                      className={`group relative overflow-hidden rounded-lg border border-white/10 bg-slate-900/60 p-3.5 backdrop-blur-md transition-colors hover:border-white/20 ${
                        isBlue
                          ? 'hover:shadow-[0_0_24px_-8px_rgba(59,130,246,0.45)]'
                          : 'hover:shadow-[0_0_24px_-8px_rgba(236,72,153,0.45)]'
                      }`}
                    >
                      <span
                        className={`absolute inset-y-0 left-0 w-0.5 ${
                          isBlue ? 'bg-blue-500' : 'bg-pink-500'
                        }`}
                      />
                      <div className="flex items-start gap-3">
                        <div
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md border ${
                            isBlue
                              ? 'border-blue-400/25 bg-blue-500/10 text-blue-300'
                              : 'border-pink-400/25 bg-pink-500/10 text-pink-300'
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="font-mono text-xs font-semibold tracking-wider text-white">
                            {cap.label}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-400">
                            {cap.detail}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* RIGHT SIDE: Industrial Control Access Login Module */}
          <section className="lg:col-span-5">
            <div className="relative overflow-hidden rounded-xl border border-white/15 bg-[#0A1024]/92 p-6 shadow-[0_24px_80px_-20px_rgba(37,99,235,0.45)] backdrop-blur-md sm:p-8">
              {/* Top Pink -> Purple -> Blue gradient bar */}
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500" />

              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-pink-500/20 to-blue-500/20 border border-white/15 text-blue-300">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-pink-300">
                      Control Access
                    </p>
                    <h2 className="text-lg font-bold tracking-wide text-white">
                      SECURE ACCESS
                    </h2>
                  </div>
                </div>
                <span className="rounded border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-[10px] text-slate-400">
                  ADMIN GATEWAY
                </span>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-slate-300">
                Sign in to access the Customer Churn Intelligence Control Center.
              </p>

              {error && (
                <div
                  role="alert"
                  className="mt-4 flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3.5 py-2.5 text-xs font-medium text-rose-200"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleLogin} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="login-email"
                    className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1.5"
                  >
                    EMAIL ADDRESS
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="login-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="administrator@churnintel.com"
                      className="w-full rounded-lg border border-white/15 bg-slate-950/80 py-2.5 pl-10 pr-3.5 text-sm text-white placeholder-slate-500 transition-all focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1.5"
                  >
                    PASSWORD
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter administrator password"
                      className="w-full rounded-lg border border-white/15 bg-slate-950/80 py-2.5 pl-10 pr-10 text-sm text-white placeholder-slate-500 transition-all focus:border-pink-400 focus:outline-none focus:ring-2 focus:ring-pink-500/30"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      title={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 transition-colors hover:text-white focus:outline-none focus:ring-1 focus:ring-blue-400"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-0.5 text-xs">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-slate-300 select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 rounded border-white/20 bg-slate-900 accent-blue-500"
                    />
                    <span>Remember me</span>
                  </label>

                  <button
                    type="button"
                    onClick={() => setShowForgotDialog(true)}
                    className="font-medium text-blue-300 transition-colors hover:text-pink-300"
                  >
                    Forgot Password?
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={authPhase !== 'idle'}
                  className={`group relative mt-2 flex w-full items-center justify-center gap-2.5 overflow-hidden rounded-lg border px-4 py-3 font-mono text-xs font-bold tracking-widest text-white transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-blue-400 disabled:cursor-wait ${
                    authPhase === 'granted'
                      ? 'border-emerald-400/60 bg-emerald-600/90 shadow-[0_0_28px_rgba(16,185,129,0.5)]'
                      : 'border-white/20 bg-gradient-to-r from-pink-600 via-purple-600 to-blue-600 shadow-[0_0_24px_-4px_rgba(236,72,153,0.5)] hover:border-white/40 hover:shadow-[0_0_34px_rgba(59,130,246,0.6)]'
                  }`}
                >
                  {authPhase === 'authenticating' ? (
                    <>
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                      <span>AUTHENTICATING...</span>
                    </>
                  ) : authPhase === 'granted' ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      <span>ACCESS GRANTED</span>
                    </>
                  ) : (
                    <>
                      <span>LOGIN TO CONTROL CENTER</span>
                      <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                    </>
                  )}
                </button>
              </form>

              <div className="mt-6 border-t border-white/10 pt-4 flex items-center justify-between text-[11px] font-mono text-slate-400">
                <span>CHURNGUARD AI v1.0</span>
                <span className="text-slate-300">ANALYST PORTAL</span>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Forgot Password Dialog */}
      {showForgotDialog && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="forgot-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
        >
          <div className="relative w-full max-w-md overflow-hidden rounded-xl border border-white/15 bg-[#0A1024] p-6 shadow-2xl">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500" />
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-blue-400/25 bg-blue-500/15 text-blue-300">
                  <KeyRound className="h-4.5 w-4.5" />
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-pink-300">
                    Access Support
                  </p>
                  <h3
                    id="forgot-dialog-title"
                    className="text-base font-bold text-white"
                  >
                    Password Recovery
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowForgotDialog(false)}
                aria-label="Close dialog"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-4 rounded-lg border border-blue-400/20 bg-blue-500/10 p-3.5 text-sm leading-relaxed text-slate-200">
              Password recovery is managed by the system administrator.
            </p>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setShowForgotDialog(false)}
                className="rounded-lg bg-gradient-to-r from-pink-600 to-blue-600 px-4 py-2 font-mono text-xs font-semibold tracking-wider text-white hover:opacity-95"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
