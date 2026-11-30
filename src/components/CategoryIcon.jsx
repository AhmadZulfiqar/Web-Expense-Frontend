import {
  UtensilsCrossed,
  Fuel,
  Zap,
  ShoppingBag,
  CarFront,
  Clapperboard,
  HeartPulse,
  UserRound,
  Shapes,
} from 'lucide-react';

const CATEGORY_MAP = {
  'Food & Dining': {
    icon: UtensilsCrossed,
    style: 'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400',
  },
  Fuel: {
    icon: Fuel,
    style: 'bg-orange-50 text-orange-600 dark:bg-orange-950/50 dark:text-orange-400',
  },
  Bills: {
    icon: Zap,
    style: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400',
  },
  Shopping: {
    icon: ShoppingBag,
    style: 'bg-pink-50 text-pink-600 dark:bg-pink-950/50 dark:text-pink-400',
  },
  Transport: {
    icon: CarFront,
    style: 'bg-sky-50 text-sky-600 dark:bg-sky-950/50 dark:text-sky-400',
  },
  Entertainment: {
    icon: Clapperboard,
    style: 'bg-violet-50 text-violet-600 dark:bg-violet-950/50 dark:text-violet-400',
  },
  Health: {
    icon: HeartPulse,
    style: 'bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400',
  },
  Personal: {
    icon: UserRound,
    style: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400',
  },
  General: {
    icon: Shapes,
    style: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
  },
};

export default function CategoryIcon({ category, size = 'md' }) {
  const entry = CATEGORY_MAP[category] || CATEGORY_MAP.General;
  const Icon = entry.icon;
  const boxSize = size === 'sm' ? 'w-8 h-8 rounded-lg' : 'w-9 h-9 rounded-xl';

  return (
    <div
      className={`${boxSize} flex items-center justify-center shrink-0 ${entry.style}`}
    >
      <Icon className="w-4 h-4" />
    </div>
  );
}
