import { FormEvent, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { HeartPulse, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { useAuth } from '../auth/AuthContext';
import { apiErrorMessage } from '../lib/api';
import { Spinner } from '../components/ui/States';
import { Role } from '../lib/types';

const TENANTS = [
  { slug: 'apollo', name: 'Apollo Jubilee Care', domain: 'apollo.lifecare.dev', code: 'HYD-01', region: 'ap-south-1' },
  { slug: 'yashoda', name: 'Yashoda Secunderabad', domain: 'yashoda.lifecare.dev', code: 'HYD-02', region: 'ap-south-1' },
  { slug: 'kamineni', name: 'Kamineni LB Nagar', domain: 'kamineni.lifecare.dev', code: 'HYD-03', region: 'ap-south-1' },
];

// Only self-registrable roles (SUPER_ADMIN / HOSPITAL_ADMIN are not assignable here).
const ROLE_GROUPS: { label: string; options: { value: Role; label: string }[] }[] = [
  { label: 'Care Access', options: [{ value: 'PATIENT', label: 'Patient' }] },
  {
    label: 'Clinical Staff',
    options: [
      { value: 'DOCTOR', label: 'Doctor' },
      { value: 'NURSE', label: 'Nurse' },
      { value: 'PHARMACIST', label: 'Pharmacist' },
    ],
  },
  {
    label: 'Operations',
    options: [
      { value: 'RECEPTIONIST', label: 'Receptionist' },
      { value: 'ACCOUNTANT', label: 'Accountant' },
    ],
  },
];

function scorePassword(pw: string): number {
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return s;
}
const STRENGTH = [
  { label: 'Enter passphrase', color: '' },
  { label: 'Weak', color: 'bg-rose-500' },
  { label: 'Fair', color: 'bg-indigo-500' },
  { label: 'Good', color: 'bg-sky-500' },
  { label: 'Strong', color: 'bg-emerald-500' },
];

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    tenantSlug: 'apollo',
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    role: 'PATIENT' as Role,
    license: '',
    department: '',
  });
  const [showPw, setShowPw] = useState(false);
  const [showCpw, setShowCpw] = useState(false);
  const [otp, setOtp] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const tenant = TENANTS.find((t) => t.slug === form.tenantSlug)!;
  const isStaff = form.role !== 'PATIENT';
  const score = useMemo(() => scorePassword(form.password), [form.password]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    setLoading(true);
    try {
      await register({
        tenantSlug: form.tenantSlug,
        name: form.name,
        email: form.email,
        phone: form.phone || undefined,
        password: form.password,
        confirmPassword: form.confirmPassword,
        role: form.role,
        licenseId: isStaff ? form.license || undefined : undefined,
        department: isStaff ? form.department || undefined : undefined,
      });
      navigate('/dashboard');
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      {/* top utility bar */}
      <header className="sticky top-0 z-30 border-b border-line bg-surface/80 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-700 text-white dark:bg-brand-500 dark:text-brand-950">
              <HeartPulse className="h-3.5 w-3.5" strokeWidth={2.5} />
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

      <main className="mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 lg:grid-cols-12">
        {/* LEFT showcase */}
        <section className="relative hidden flex-col justify-between border-r border-line px-6 py-10 sm:px-12 lg:flex lg:col-span-7 lg:px-14 lg:py-14">
          <div
            className="pointer-events-none absolute inset-0 opacity-70"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgb(var(--ink) / 0.05) 1px, transparent 1px), linear-gradient(to bottom, rgb(var(--ink) / 0.05) 1px, transparent 1px)',
              backgroundSize: '36px 36px',
            }}
          />
          <div className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(circle at 22% 24%, rgb(var(--canvas)), transparent 60%)' }} />

          <div className="relative z-10 space-y-8">
            <div className="anim-rise inline-flex items-center gap-2.5 rounded-full border border-brand-400/40 bg-surface px-3 py-1.5" style={{ ['--delay' as string]: '40ms' }}>
              <span className="rounded-full bg-brand-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-brand-800 dark:bg-brand-500/15 dark:text-brand-200">{tenant.code}</span>
              <span className="text-xs font-semibold text-ink">{tenant.name}</span>
              <span className="font-mono text-[10px] text-ink-muted">{tenant.region}</span>
            </div>

            <div className="anim-rise max-w-xl" style={{ ['--delay' as string]: '110ms' }}>
              <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.16em] text-ink-muted">Multi-Tenant Enrollment</p>
              <h1 className="font-serif text-4xl leading-[1.05] tracking-tight text-ink sm:text-5xl xl:text-[3.5rem]">
                The Next Generation <span className="italic text-brand-700 dark:text-brand-300">of Clinic &amp; Family Care</span>
              </h1>
              <p className="mt-4 max-w-lg text-sm leading-relaxed text-ink-soft sm:text-[15px]">
                Visit exceptional medical providers, access clinically-backed wellness records, and coordinate prescriptions — isolated per hospital tenant.
              </p>
            </div>

            {/* stethoscope + ECG telemetry card */}
            <div className="anim-rise flex max-w-xl flex-col items-center gap-5 rounded-2xl border border-line bg-surface p-5 sm:flex-row sm:p-6" style={{ ['--delay' as string]: '180ms' }}>
              <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl border border-brand-400/40 bg-brand-50 text-brand-800 dark:bg-brand-500/15 dark:text-brand-200">
                <svg viewBox="0 0 96 96" className="h-16 w-16" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path className="scope-draw" d="M30 22v16a18 18 0 0 0 36 0V22" />
                  <circle cx="30" cy="20" r="3.5" fill="currentColor" stroke="none" />
                  <circle cx="66" cy="20" r="3.5" fill="currentColor" stroke="none" />
                  <path className="scope-draw" d="M48 56v11a14 14 0 0 0 28 0v-5" />
                  <circle cx="76" cy="58" r="5" />
                </svg>
              </div>
              <div className="w-full min-w-0 flex-1">
                <div className="mb-2 flex items-center justify-between font-mono text-[11px] text-ink-muted">
                  <span>TELEMETRY HANDSHAKE</span>
                  <span className="inline-flex items-center gap-1.5 text-emerald-500">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />READY
                  </span>
                </div>
                <svg viewBox="0 0 260 44" className="h-10 w-full text-brand-700 dark:text-brand-300" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path className="ecg-draw" d="M4 28h46l8-14 10 26 9-32 10 20h143" />
                </svg>
                <p className="mt-1 font-mono text-[11px] text-ink-soft">
                  Tenant Vault: <span className="text-ink">{tenant.domain} • FHIR R4</span>
                </p>
              </div>
            </div>
          </div>

          <div className="anim-rise relative z-10 mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5 font-mono text-xs text-ink-muted" style={{ ['--delay' as string]: '240ms' }}>
            <span>ABDM &amp; HIPAA Compliant</span>
            <span>Zero-Orange Editorial UI</span>
          </div>
        </section>

        {/* RIGHT create-account card */}
        <section className="flex items-center justify-center px-4 py-8 sm:px-8 lg:col-span-5 lg:px-10 lg:py-12">
          <div className="anim-rise w-full max-w-lg rounded-2xl border border-line bg-surface p-6 shadow-card sm:p-8" style={{ ['--delay' as string]: '140ms' }}>
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">Multi-Tenant Enrollment</p>
                <h2 className="mt-0.5 font-serif text-3xl leading-tight text-ink">Create account</h2>
                <p className="mt-0.5 text-xs text-ink-soft">Register within your hospital.</p>
              </div>
              <span className="rounded-md border border-line bg-surface-2 px-2 py-1 font-mono text-[10px] text-ink-soft">6 ROLES</span>
            </div>

            {error && (
              <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-600 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
                {error}
              </div>
            )}

            <form onSubmit={onSubmit} className="space-y-4">
              {/* hospital */}
              <div>
                <label className="mb-1.5 block text-xs font-medium text-ink-soft">Hospital</label>
                <select className="input font-medium" value={form.tenantSlug} onChange={(e) => set('tenantSlug', e.target.value)}>
                  {TENANTS.map((t) => (
                    <option key={t.slug} value={t.slug}>{t.name} ({t.domain})</option>
                  ))}
                </select>
              </div>

              {/* name + role */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-ink-soft">Full name</label>
                  <input className="input" value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Dr. Ananya Rao" required />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-ink-soft">Role</label>
                  <select className="input font-medium" value={form.role} onChange={(e) => set('role', e.target.value)}>
                    {ROLE_GROUPS.map((g) => (
                      <optgroup key={g.label} label={g.label}>
                        {g.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                      </optgroup>
                    ))}
                  </select>
                </div>
              </div>

              {/* conditional staff box */}
              {isStaff && (
                <div className="anim-rise grid grid-cols-1 gap-3 rounded-xl border border-brand-400/40 bg-surface-2 p-3.5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.12em] text-brand-800 dark:text-brand-200">License / Badge ID</label>
                    <input className="input py-2 font-mono text-xs" value={form.license} onChange={(e) => set('license', e.target.value)} placeholder="NMC-84920" />
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.12em] text-brand-800 dark:text-brand-200">Department</label>
                    <input className="input py-2 font-mono text-xs" value={form.department} onChange={(e) => set('department', e.target.value)} placeholder="Cardiology" />
                  </div>
                </div>
              )}

              {/* email + phone */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-ink-soft">Email</label>
                  <input type="email" className="input" value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="name@hospital.in" required />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-ink-soft">Phone</label>
                  <input type="tel" className="input font-mono" value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="+91 98480 00000" />
                </div>
              </div>

              {/* passwords */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-ink-soft">Password</label>
                  <div className="relative">
                    <input type={showPw ? 'text' : 'password'} className="input pr-9" value={form.password} onChange={(e) => set('password', e.target.value)} placeholder="Min 8 characters" required />
                    <button type="button" onClick={() => setShowPw((v) => !v)} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink" aria-label="Show password">
                      {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-ink-soft">Confirm password</label>
                  <div className="relative">
                    <input type={showCpw ? 'text' : 'password'} className="input pr-9" value={form.confirmPassword} onChange={(e) => set('confirmPassword', e.target.value)} placeholder="Repeat password" required />
                    <button type="button" onClick={() => setShowCpw((v) => !v)} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink" aria-label="Show confirm password">
                      {showCpw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              </div>

              {/* strength meter */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between font-mono text-[11px]">
                  <span className="text-ink-muted">Credential Strength</span>
                  <span className="text-ink-soft">{STRENGTH[score].label}</span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[1, 2, 3, 4].map((seg) => (
                    <div key={seg} className="h-1.5 overflow-hidden rounded-full bg-surface-2">
                      <div className={`h-full transition-all duration-300 ${seg <= score ? STRENGTH[score].color : 'w-0'}`} style={{ width: seg <= score ? '100%' : '0%' }} />
                    </div>
                  ))}
                </div>
              </div>

              {/* 2FA toggle (cosmetic) */}
              <div className="flex items-center justify-between pt-0.5">
                <label className="flex cursor-pointer items-center gap-2.5">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={otp}
                    onClick={() => setOtp((v) => !v)}
                    className={`relative h-[22px] w-[38px] rounded-full border transition ${otp ? 'border-brand-600 bg-brand-600' : 'border-line bg-surface-2'}`}
                  >
                    <span className={`absolute top-[2px] h-4 w-4 rounded-full bg-white shadow transition ${otp ? 'left-[18px]' : 'left-[2px]'}`} />
                  </button>
                  <span className="text-xs text-ink-soft">Verify email &amp; phone via OTP</span>
                </label>
                <span className="font-mono text-[10px] text-ink-muted">2FA</span>
              </div>

              <button type="submit" disabled={loading} className="btn-primary w-full">
                {loading ? <Spinner className="h-4 w-4 border-white/40 border-t-white" /> : (
                  <>
                    Create account <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            <p className="mt-5 text-center text-xs text-ink-soft">
              Already registered?{' '}
              <Link to="/login" className="font-semibold text-brand-700 hover:underline dark:text-brand-300">Sign in</Link>
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
