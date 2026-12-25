import { Moon, Sun, Monitor, ShieldCheck, Building2 } from 'lucide-react';
import { useTheme } from '../theme/ThemeContext';
import { useAuth } from '../auth/AuthContext';

export default function Settings() {
  const { theme, setTheme } = useTheme();
  const { user } = useAuth();

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-6 text-2xl font-bold text-ink">Settings</h1>

      {/* Appearance */}
      <div className="card mb-4 p-6">
        <h2 className="font-semibold text-ink">Appearance</h2>
        <p className="mt-1 text-sm text-ink-soft">Choose how Life Care looks to you. Your choice is saved on this device.</p>
        <div className="mt-4 grid grid-cols-3 gap-3">
          <ThemeCard active={theme === 'light'} onClick={() => setTheme('light')} icon={<Sun className="h-5 w-5" />} label="Light" />
          <ThemeCard active={theme === 'dark'} onClick={() => setTheme('dark')} icon={<Moon className="h-5 w-5" />} label="Dark" />
          <ThemeCard
            active={false}
            onClick={() => {
              localStorage.removeItem('lifecare-theme');
              const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
              setTheme(prefersDark ? 'dark' : 'light');
            }}
            icon={<Monitor className="h-5 w-5" />}
            label="System"
          />
        </div>
      </div>

      {/* Profile */}
      <div className="card mb-4 p-6">
        <h2 className="font-semibold text-ink">Profile</h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          <Info label="Name" value={user?.name ?? '-'} />
          <Info label="Email" value={user?.email ?? '-'} />
          <Info label="Role" value={(user?.role ?? '').replace('_', ' ')} />
          <Info label="Permissions" value={`${user?.permissions.length ?? 0} granted`} />
        </dl>
      </div>

      {/* Tenant / security */}
      <div className="card p-6">
        <h2 className="font-semibold text-ink">Workspace & Security</h2>
        <div className="mt-4 space-y-3 text-sm">
          <div className="flex items-center gap-3 text-ink-soft">
            <Building2 className="h-4 w-4 text-brand-500" />
            Tenant ID: <span className="font-mono text-ink">{user?.tenantId}</span>
          </div>
          <div className="flex items-center gap-3 text-ink-soft">
            <ShieldCheck className="h-4 w-4 text-emerald-500" />
            Your data is isolated to this hospital tenant and enforced on the server.
          </div>
        </div>
      </div>
    </div>
  );
}

function ThemeCard({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
  return (
    <button
      onClick={onClick}
      className={`flex flex-col items-center gap-2 rounded-xl border p-4 transition ${
        active ? 'border-brand-500 bg-brand-500/5 text-brand-600' : 'border-line text-ink-soft hover:bg-surface-2'
      }`}
    >
      {icon}
      <span className="text-sm font-medium">{label}</span>
    </button>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-ink-muted">{label}</dt>
      <dd className="mt-1 font-medium capitalize text-ink">{value}</dd>
    </div>
  );
}
