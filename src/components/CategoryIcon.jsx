import {
  UtensilsCrossed,
  Utensils,
  Users,
  Briefcase,
  Home,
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
  'Personal Dining': {
    icon: Utensils,
    style: 'bg-orange-50 text-orange-600 dark:bg-orange-950/50 dark:text-orange-400',
  },
  'Social Dining': {
    icon: Users,
    style: 'bg-pink-50 text-pink-600 dark:bg-pink-950/50 dark:text-pink-400',
  },
  'Office Meals (Self)': {
    icon: Briefcase,
    style: 'bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400',
  },
  'Office Meals (Family)': {
    icon: Home,
    style: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400',
  },
  Fuel: {
    icon: Fuel,
    style: 'bg-cyan-50 text-cyan-600 dark:bg-cyan-950/50 dark:text-cyan-400',
  },
  Bills: {
    icon: Zap,
    style: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400',
  },
  Shopping: {
    icon: ShoppingBag,
    style: 'bg-fuchsia-50 text-fuchsia-600 dark:bg-fuchsia-950/50 dark:text-fuchsia-400',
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
    style: 'bg-teal-50 text-teal-600 dark:bg-teal-950/50 dark:text-teal-400',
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
