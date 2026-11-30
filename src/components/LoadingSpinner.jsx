import { WalletCards } from 'lucide-react';

export default function LoadingSpinner({
  variant = 'section',
  label = 'Loading...',
  sublabel,
}) {
  if (variant === 'inline') {
    return (
      <span
        aria-hidden="true"
        className="inline-block w-4 h-4 rounded-full border-2 border-current/25 border-t-current animate-spin shrink-0"
      />
    );
  }

  const core = (
    <div className="flex flex-col items-center justify-center text-center">
      <div className="relative w-14 h-14 flex items-center justify-center">
        <div className="absolute -inset-1 rounded-full bg-indigo-500/15 dark:bg-indigo-400/15 blur-md" />
        <div className="absolute inset-0 rounded-full border-[2.5px] border-slate-200/80 dark:border-slate-800" />
        <div className="absolute inset-0 rounded-full border-[2.5px] border-transparent border-t-indigo-600 dark:border-t-indigo-400 border-r-indigo-600/30 dark:border-r-indigo-400/30 animate-spin [animation-duration:0.85s]" />
        <div className="relative w-8 h-8 rounded-full bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-sm shadow-indigo-500/25">
          <WalletCards className="w-4 h-4" />
        </div>
      </div>

      {label && (
        <p className="mt-4 text-sm font-semibold text-slate-800 dark:text-slate-100 tracking-tight">
          {label}
        </p>
      )}
      {sublabel && (
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-xs">
          {sublabel}
        </p>
      )}
    </div>
  );

  if (variant === 'fullscreen') {
    return (
      <div
        role="status"
        aria-live="polite"
        className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6 transition-colors duration-200"
      >
        <div className="w-full max-w-xs bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl shadow-lg shadow-slate-200/50 dark:shadow-none px-8 py-9">
          {core}
        </div>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-10 sm:p-12 flex items-center justify-center shadow-xs transition-colors duration-200"
    >
      {core}
    </div>
  );
}
