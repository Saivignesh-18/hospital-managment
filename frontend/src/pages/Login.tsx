import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Activity, ChevronsUpDown, Search, Eye, EyeOff, ShieldCheck, Check } from 'lucide-react';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { useAuth } from '../auth/AuthContext';
import { api, apiErrorMessage } from '../lib/api';
import { Spinner } from '../components/ui/States';
import { Modal } from '../components/ui/Modal';

interface TenantMeta {
  slug: string;
  name: string;
  domain: string;
  code: string;
  monogram: string;
  desc: string;
  beds: string;
  region: string;
}

const TENANTS: TenantMeta[] = [
  { slug: 'apollo', name: 'Apollo Jubilee Care', domain: 'apollo.lifecare.dev', code: 'HYD-01', monogram: 'AP', desc: 'Isolated FHIR R4 vaults, RBAC ward telemetry and zero-latency order routing across the flagship wing.', beds: '284 / 320', region: 'ap-south-1' },
  { slug: 'yashoda', name: 'Yashoda Secunderabad', domain: 'yashoda.lifecare.dev', code: 'HYD-02', monogram: 'YA', desc: 'Tenant-isolated records with department-scoped access across cardiology, neurology and emergency wings.', beds: '198 / 240', region: 'ap-south-1' },
  { slug: 'kamineni', name: 'Kamineni LB Nagar', domain: 'kamineni.lifecare.dev', code: 'HYD-03', monogram: 'KA', desc: 'Secure multi-ward operations with real-time queue updates and encrypted document storage.', beds: '156 / 190', region: 'ap-south-1' },
];

// Messages we deliberately never surface (per product rule).
const SILENT = /invalid|credential|password|email|tenant|hospital|not active|unauthor|not found/i;

// Clinical roles (reference: MedFlow sliding-pill). Each maps to a seeded
// demo account (role@<tenant>.lifecare.dev).
const ROLES = [
  { key: 'admin', label: 'Admin' },
  { key: 'doctor', label: 'Doctor' },
  { key: 'receptionist', label: 'Receptionist' },
  { key: 'nurse', label: 'Nurse' },
  { key: 'pharmacist', label: 'Pharmacist' },
  { key: 'accountant', label: 'Accountant' },
];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [tenantSlug, setTenantSlug] = useState('apollo');
  const [roleKey, setRoleKey] = useState('admin');
  const [email, setEmail] = useState('admin@apollo.lifecare.dev');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [menuOpen, setMenuOpen] = useState(false);
  const [search, setSearch] = useState('');

  // forgot-password modal
  const [fpOpen, setFpOpen] = useState(false);
  const [fpEmail, setFpEmail] = useState('');
  const [fpSending, setFpSending] = useState(false);
  const [fpDone, setFpDone] = useState(false);

  const tenant = TENANTS.find((t) => t.slug === tenantSlug)!;
  const filtered = TENANTS.filter(
    (t) => t.name.toLowerCase().includes(search.toLowerCase()) || t.domain.includes(search.toLowerCase()),
  );

  const pickRole = (key: string) => {
    setRoleKey(key);
    setEmail(`${key}@${tenantSlug}.lifecare.dev`);
    setPassword('Password123!');
  };

  const pickTenant = (slug: string) => {
    setTenantSlug(slug);
    setEmail(`${roleKey}@${slug}.lifecare.dev`);
  };



  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login({ tenantSlug, email, password });
      navigate('/dashboard');
    } catch (err) {
      const msg = apiErrorMessage(err);
      setError(SILENT.test(msg) ? '' : msg);
    } finally {
      setLoading(false);
    }
  };

  const openForgot = () => {
    setFpEmail(email);
    setFpDone(false);
    setFpOpen(true);
  };
  const sendForgot = async () => {
    setFpSending(true);
    try {
      await api.post('/auth/forgot-password', { tenantSlug, email: fpEmail });
    } catch {
      /* generic confirmation regardless */
    } finally {
      setFpDone(true);
      setFpSending(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      {/* top utility bar */}
      <header className="sticky top-0 z-30 border-b border-line bg-surface/80 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-600 text-white">
              <Activity className="h-3.5 w-3.5" strokeWidth={2.5} />
            </span>
            <span className="text-sm font-bold tracking-tight text-ink">LifeCare</span>
            <span className="hidden text-ink-muted sm:inline">/</span>
            <span className="hidden items-center gap-1.5 truncate rounded-md border border-line bg-surface-2 px-2.5 py-0.5 font-mono text-[11px] text-ink-soft sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              {tenant.domain}
            </span>
          </div>
          <ThemeToggle />
        </div>
      </header>

      {/* split layout */}
      <main className="mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 lg:grid-cols-12">
        {/* LEFT — editorial showcase */}
        <section className="relative hidden flex-col justify-between border-r border-line px-6 py-10 sm:px-12 lg:flex lg:col-span-7 lg:px-14 lg:py-14">
          {/* clinical grid + sage glow */}
          <div
            className="pointer-events-none absolute inset-0 opacity-70"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgb(var(--ink) / 0.05) 1px, transparent 1px), linear-gradient(to bottom, rgb(var(--ink) / 0.05) 1px, transparent 1px)',
              backgroundSize: '36px 36px',
            }}
          />
          <div
            className="pointer-events-none absolute inset-0"
            style={{ background: 'radial-gradient(circle at 18% 22%, rgb(var(--canvas)) , transparent 58%)' }}
          />

          <div className="relative z-10 space-y-8">
            <div className="anim-rise inline-flex items-center gap-2.5 rounded-full border border-brand-400/40 bg-surface px-3 py-1.5" style={{ ['--delay' as string]: '40ms' }}>
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-600 font-mono text-[10px] font-semibold text-white">{tenant.monogram}</span>
              <span className="text-xs font-semibold text-ink">{tenant.name}</span>
              <span className="font-mono text-[10px] text-ink-muted">{tenant.code}</span>
            </div>

            <div className="anim-rise max-w-xl" style={{ ['--delay' as string]: '110ms' }}>
              <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.16em] text-ink-muted">Multi-Tenant Clinical Gateway</p>
              <h1 className="font-serif text-4xl leading-[1.06] tracking-tight text-ink sm:text-5xl xl:text-[3.4rem]">
                Quiet precision for <span className="italic text-brand-700 dark:text-brand-300">connected</span> care networks.
              </h1>
              <p className="mt-4 max-w-lg text-sm leading-relaxed text-ink-soft sm:text-[15px]">{tenant.desc}</p>
            </div>

            <div className="anim-rise grid max-w-xl grid-cols-3 gap-3" style={{ ['--delay' as string]: '180ms' }}>
              <Metric label="Active Beds" value={tenant.beds} />
              <Metric label="Vault Uptime" value="99.98%" accent />
              <Metric label="Region" value={tenant.region} />
            </div>

            <div className="anim-rise flex max-w-xl items-center gap-2.5 rounded-xl border border-line bg-surface-2 px-3.5 py-2 font-mono text-[11px] text-ink-soft" style={{ ['--delay' as string]: '220ms' }}>
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
              <span className="shrink-0 text-ink-muted">TELEMETRY</span>
              <span className="text-ink-muted">•</span>
              <span className="truncate">FHIR R4 vault seal verified • 11ms RTT</span>
            </div>
          </div>

          <blockquote className="anim-rise relative z-10 mt-12 max-w-lg border-t border-line pt-6" style={{ ['--delay' as string]: '250ms' }}>
            <p className="font-serif text-xl italic leading-snug text-ink sm:text-2xl">
              “When every ward shares one calm source of truth, clinicians spend their attention on the patient—never on the screen.”
            </p>
            <footer className="mt-2.5 font-mono text-[11px] text-ink-muted">— Clinical Systems Architecture, Life Care Network</footer>
          </blockquote>
        </section>

        {/* RIGHT — sign-in card */}
        <section className="flex items-center justify-center px-4 py-8 sm:px-8 lg:col-span-5 lg:px-10 lg:py-12">
          <div className="anim-rise w-full max-w-md rounded-2xl border border-line bg-surface p-6 shadow-card sm:p-8" style={{ ['--delay' as string]: '140ms' }}>
            <div className="mb-6">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">Workstation Sign In</p>
              <h2 className="mt-0.5 font-serif text-3xl leading-tight text-ink">Access your wing</h2>
            </div>

            {error && (
              <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-600 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
                {error}
              </div>
            )}

            <form onSubmit={onSubmit} className="space-y-5">
              {/* tenant selector */}
              <div className="relative">
                <label className="mb-1.5 block text-xs font-medium text-ink-soft">Hospital Tenant</label>
                <button
                  type="button"
                  onClick={() => setMenuOpen((v) => !v)}
                  className="input flex w-full items-center justify-between gap-3 text-left"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-brand-600" />
                    <span className="truncate text-sm font-medium text-ink">{tenant.name}</span>
                    <span className="hidden truncate font-mono text-[11px] text-ink-muted sm:inline">{tenant.domain}</span>
                  </span>
                  <ChevronsUpDown className="h-4 w-4 shrink-0 text-ink-muted" />
                </button>

                {menuOpen && (
                  <div className="absolute left-0 right-0 z-30 mt-1.5 overflow-hidden rounded-xl border border-line bg-surface shadow-card-lg">
                    <div className="flex items-center gap-2 border-b border-line bg-surface-2 p-2">
                      <Search className="ml-1 h-3.5 w-3.5 text-ink-muted" />
                      <input
                        autoFocus
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search hospital or subdomain..."
                        className="w-full bg-transparent py-1 text-xs text-ink outline-none placeholder:text-ink-muted"
                      />
                    </div>
                    <div className="max-h-52 space-y-0.5 overflow-y-auto p-1">
                      {filtered.map((t) => (
                        <button
                          key={t.slug}
                          type="button"
                          onClick={() => { pickTenant(t.slug); setMenuOpen(false); setSearch(''); }}
                          className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition hover:bg-surface-2 ${t.slug === tenantSlug ? 'bg-surface-2' : ''}`}
                        >
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-600 font-mono text-[10px] font-semibold text-white">{t.monogram}</span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium text-ink">{t.name}</span>
                            <span className="block truncate font-mono text-[10px] text-ink-muted">{t.domain}</span>
                          </span>
                          {t.slug === tenantSlug && <Check className="h-4 w-4 text-brand-600" />}
                        </button>
                      ))}
                      {filtered.length === 0 && <p className="px-3 py-2 text-xs text-ink-muted">No match.</p>}
                    </div>
                  </div>
                )}
              </div>

              {/* clinical role — segmented grid (6 roles) */}
              <div>
                <label className="mb-1.5 block text-xs font-medium text-ink-soft">Clinical Role</label>
                <div
                  role="tablist"
                  aria-label="Clinical Role"
                  className="grid grid-cols-3 gap-1 rounded-xl border border-line bg-surface-2 p-1"
                >
                  {ROLES.map((r) => {
                    const active = roleKey === r.key;
                    return (
                      <button
                        key={r.key}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => pickRole(r.key)}
                        className={`rounded-lg py-1.5 text-xs transition ${
                          active
                            ? 'border border-brand-400/40 bg-surface font-semibold text-brand-800 shadow-sm dark:bg-brand-500/15 dark:text-brand-200'
                            : 'border border-transparent font-medium text-ink-muted hover:text-ink'
                        }`}
                      >
                        {r.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* email */}
              <div>
                <label className="mb-1.5 block text-xs font-medium text-ink-soft">Staff ID or Work Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@hospital.in"
                  className="input font-mono text-sm"
                />
              </div>

              {/* password */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-medium text-ink-soft">Password</label>
                  <button type="button" onClick={openForgot} className="text-[11px] font-medium text-brand-700 hover:underline dark:text-brand-300">
                    Reset access
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPw ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter passphrase"
                    className="input pr-10 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    aria-label="Toggle password visibility"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-ink-muted hover:text-ink"
                  >
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {/* trusted workstation */}
              <div className="flex items-center justify-between pt-0.5">
                <label className="flex cursor-pointer items-center gap-2.5">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={remember}
                    onClick={() => setRemember((v) => !v)}
                    className={`relative h-[22px] w-[38px] rounded-full border transition ${remember ? 'border-brand-600 bg-brand-600' : 'border-line bg-surface-2'}`}
                  >
                    <span className={`absolute top-[2px] h-4 w-4 rounded-full bg-white shadow transition ${remember ? 'left-[18px]' : 'left-[2px]'}`} />
                  </button>
                  <span className="text-xs text-ink-soft">Remember trusted workstation</span>
                </label>
                <span className="font-mono text-[10px] text-ink-muted">2FA Ready</span>
              </div>

              <button type="submit" disabled={loading} className="btn-primary w-full">
                {loading ? <Spinner className="h-4 w-4 border-white/40 border-t-white" /> : (
                  <>
                    <ShieldCheck className="h-4 w-4" /> Sign in securely
                  </>
                )}
              </button>

              <p className="text-center text-sm text-ink-soft">
                New here?{' '}
                <Link to="/register" className="font-semibold text-brand-700 hover:underline dark:text-brand-300">Create an account</Link>
              </p>
            </form>

            <p className="mt-6 text-center font-mono text-[10px] text-ink-muted">
              Demo: admin@apollo.lifecare.dev · Password123!
            </p>
          </div>
        </section>
      </main>

      {/* forgot password modal */}
      <Modal
        open={fpOpen}
        onClose={() => setFpOpen(false)}
        title="Reset access"
        footer={
          fpDone ? (
            <button onClick={() => setFpOpen(false)} className="btn-primary">Done</button>
          ) : (
            <>
              <button onClick={() => setFpOpen(false)} className="btn-ghost">Cancel</button>
              <button onClick={sendForgot} disabled={fpSending || !fpEmail} className="btn-primary">
                {fpSending ? 'Sending...' : 'Send reset link'}
              </button>
            </>
          )
        }
      >
        {fpDone ? (
          <p className="text-sm text-ink-soft">
            If an account exists for <span className="font-medium text-ink">{fpEmail}</span> at{' '}
            <span className="capitalize">{tenantSlug}</span>, reset instructions have been sent.
          </p>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-ink-soft">
              Enter your email and we&apos;ll send reset instructions for your <span className="capitalize">{tenantSlug}</span> account.
            </p>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-ink-soft">Email</label>
              <input type="email" value={fpEmail} onChange={(e) => setFpEmail(e.target.value)} placeholder="you@example.com" className="input" />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function Metric({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="rounded-xl border border-line bg-surface p-3.5">
      <span className="block font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">{label}</span>
      <span className={`mt-1 block font-mono text-lg font-semibold sm:text-xl ${accent ? 'text-emerald-500' : 'text-ink'}`}>{value}</span>
    </div>
  );
}
