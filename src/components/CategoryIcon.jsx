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
  'Food & Dining': { icon: UtensilsCrossed, style: 'bg-amber-50 text-amber-600' },
  Fuel: { icon: Fuel, style: 'bg-orange-50 text-orange-600' },
  Bills: { icon: Zap, style: 'bg-indigo-50 text-indigo-600' },
  Shopping: { icon: ShoppingBag, style: 'bg-pink-50 text-pink-600' },
  Transport: { icon: CarFront, style: 'bg-sky-50 text-sky-600' },
  Entertainment: { icon: Clapperboard, style: 'bg-violet-50 text-violet-600' },
  Health: { icon: HeartPulse, style: 'bg-rose-50 text-rose-600' },
  Personal: { icon: UserRound, style: 'bg-emerald-50 text-emerald-600' },
  General: { icon: Shapes, style: 'bg-slate-100 text-slate-600' },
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

