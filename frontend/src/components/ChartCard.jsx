import React from 'react';
import { HelpCircle } from 'lucide-react';

export default function ChartCard({
  title,
  subtitle,
  tooltip,
  action,
  children,
  className = '',
}) {
  return (
    <div
      className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 ${className}`}
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              {title}
            </h3>
            {tooltip && (
              <span
                title={tooltip}
                className="cursor-help text-slate-400 hover:text-slate-600"
              >
                <HelpCircle className="h-3.5 w-3.5" />
              </span>
            )}
          </div>
          {subtitle && (
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {subtitle}
            </p>
          )}
        </div>
        {action && <div>{action}</div>}
      </div>
      <div>{children}</div>
    </div>
  );
}
