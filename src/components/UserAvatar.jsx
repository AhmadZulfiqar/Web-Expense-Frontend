import { useState } from 'react';
import { useTheme } from '../context/ThemeContext';

export default function UserAvatar({
  user,
  size = 36,
  ringWidth = 2,
  showActiveDot = false,
  isActiveRing = false,
}) {
  const { isDark } = useTheme();
  const avatarUri =
    typeof user?.avatar === 'string' && user.avatar.trim()
      ? user.avatar.trim()
      : null;
  const initial = (
    user?.name?.trim()?.[0] ||
    user?.email?.[0] ||
    'U'
  ).toUpperCase();

  const [failedUri, setFailedUri] = useState(null);

  const showPhoto = Boolean(avatarUri && failedUri !== avatarUri);
  const ringColor = isActiveRing
    ? isDark
      ? '#a5b4fc'
      : '#4338ca'
    : isDark
      ? '#818cf8'
      : '#4f46e5';
  const dotSize = Math.max(10, Math.round(size * 0.22));

  return (
    <span
      className="relative inline-flex shrink-0"
      style={{ width: size, height: size }}
    >
      <span
        className="h-full w-full rounded-full p-[2px] bg-white dark:bg-slate-900 transition-colors"
        style={{
          borderWidth: isActiveRing ? ringWidth + 0.5 : ringWidth,
          borderStyle: 'solid',
          borderColor: ringColor,
        }}
      >
        <span
          className={`h-full w-full rounded-full overflow-hidden flex items-center justify-center ${
            showPhoto ? '' : 'bg-indigo-600 dark:bg-indigo-500'
          }`}
        >
          {showPhoto ? (
            <img
              src={avatarUri}
              alt={user?.name || 'User avatar'}
              referrerPolicy="no-referrer"
              onError={() => setFailedUri(avatarUri)}
              className="h-full w-full rounded-full object-cover"
            />
          ) : (
            <span
              style={{ fontSize: Math.round(size * 0.42) }}
              className="font-bold text-white leading-none select-none"
            >
              {initial}
            </span>
          )}
        </span>
      </span>

      {showActiveDot && (
        <span
          aria-hidden="true"
          style={{ width: dotSize, height: dotSize, bottom: 1, right: 1 }}
          className="absolute rounded-full bg-emerald-500 border-2 border-white dark:border-slate-900"
        />
      )}
    </span>
  );
}
