import React from 'react';

export default function RiskBadge({ level }) {
  const normalized = String(level || 'LOW').toUpperCase();

  const styles = {
    LOW: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60',
    MEDIUM:
      'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60',
    HIGH: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/60',
  };

  const dotColors = {
    LOW: 'bg-emerald-500',
    MEDIUM: 'bg-amber-500',
    HIGH: 'bg-rose-500',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        styles[normalized] || styles.LOW
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${dotColors[normalized] || dotColors.LOW}`}
      />
      {normalized}
    </span>
  );
}
