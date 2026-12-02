import React from 'react';
import { HelpCircle } from 'lucide-react';

export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  tone = 'neutral',
  tooltip,
}) {
  const toneStyles = {
    neutral:
      'bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400',
    success:
      'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400',
    warning:
      'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400',
    danger:
      'bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400',
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {title}
            </p>
            {tooltip && (
              <span title={tooltip} className="cursor-help text-slate-400 hover:text-slate-600">
                <HelpCircle className="h-3.5 w-3.5" />
              </span>
            )}
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums dark:text-white">
            {value}
          </p>
          {subtitle && (
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {subtitle}
            </p>
          )}
        </div>

        {Icon && (
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
              toneStyles[tone] || toneStyles.neutral
            }`}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}
