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
        className="inline-block w-4 h-4 rounded-full border-2 border-current/30 border-t-current animate-spin shrink-0"
      />
    );
  }

  const core = (
    <div className="flex flex-col items-center justify-center text-center">
      <div className="relative w-16 h-16 flex items-center justify-center">
        <div className="absolute inset-0 rounded-full bg-indigo-500/20 blur-md animate-pulse" />
        <div className="absolute inset-0 rounded-full border-[3px] border-indigo-100 dark:border-indigo-950 border-t-indigo-600 border-r-violet-500 animate-spin" />
        <div className="absolute inset-2 rounded-full border-2 border-slate-100 dark:border-slate-800 border-b-emerald-500 animate-spin [animation-direction:reverse] [animation-duration:1.4s]" />
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-sm">
          <WalletCards className="w-4 h-4 animate-pulse" />
        </div>
      </div>

      {label && (
        <p className="mt-4 text-sm font-semibold text-slate-800 dark:text-slate-100 tracking-tight">
          {label}
        </p>
      )}
      {sublabel && (
        <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">{sublabel}</p>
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
        <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm border border-slate-200/80 dark:border-slate-800 rounded-3xl shadow-sm px-10 py-9">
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
