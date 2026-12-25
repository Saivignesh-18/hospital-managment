import { HeartPulse } from 'lucide-react';

// LifeCare brand mark: heart-pulse glyph in a deep-sage tile + wordmark.
export function Logo({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-700 text-white shadow-sm dark:bg-brand-500 dark:text-brand-950">
        <HeartPulse className="h-4 w-4" strokeWidth={2.4} />
      </div>
      {!collapsed && <span className="text-base font-bold tracking-tight text-ink">LifeCare</span>}
    </div>
  );
}

export function ThemedAvatar({ name, src }: { name: string; src?: string }) {
  const initials = name
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  if (src) return <img src={src} alt={name} className="h-9 w-9 rounded-full object-cover" />;
  return (
    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-500/15 text-sm font-semibold text-brand-600">
      {initials}
    </div>
  );
}
