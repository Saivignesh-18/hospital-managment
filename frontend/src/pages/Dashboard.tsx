import { useEffect, useState, useCallback } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
  Area,
  AreaChart,
  CartesianGrid,
} from 'recharts';
import { Stethoscope, Users, BedDouble, UserCheck, MoreVertical, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api, apiErrorMessage } from '../lib/api';
import { DashboardData } from '../lib/types';
import { LoadingState, ErrorState } from '../components/ui/States';
import { TreatmentBadge } from '../components/ui/Badge';
import { CountUp } from '../components/ui/CountUp';
import { useTheme } from '../theme/ThemeContext';
import { getSocket } from '../lib/socket';
import { ThemedAvatar } from '../components/ui/Logo';

const STAT_META = [
  { key: 'doctors', label: 'Doctor', icon: Stethoscope, to: '/doctors', tint: 'bg-brand-50 text-brand-800 dark:bg-brand-500/15 dark:text-brand-200' },
  { key: 'patients', label: 'Patients', icon: Users, to: '/patients', tint: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300' },
  { key: 'bedrooms', label: 'Bedroom', icon: BedDouble, to: '/ambulance', tint: 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300' },
  { key: 'staff', label: 'Staff', icon: UserCheck, to: '/staff', tint: 'bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300' },
] as const;

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { theme } = useTheme();
  const navigate = useNavigate();

  const load = useCallback(async () => {
    try {
      setError('');
      const res = await api.get('/dashboard');
      setData(res.data.data);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const socket = getSocket();
    const refresh = () => load();
    socket?.on('appointment.created', refresh);
    socket?.on('appointment.confirmed', refresh);
    socket?.on('patient.created', refresh);
    return () => {
      socket?.off('appointment.created', refresh);
      socket?.off('appointment.confirmed', refresh);
      socket?.off('patient.created', refresh);
    };
  }, [load]);

  if (loading) return <LoadingState label="Loading dashboard..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!data) return null;

  const axisColor = theme === 'dark' ? '#6e809a' : '#94a3b8';
  const gridColor = theme === 'dark' ? '#1e304c' : '#eef0f6';

  return (
    <div>
      {/* editorial header */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted">
            {(data.role ? data.role.replace('_', ' ') : 'Clinical')} Overview
          </p>
          <h1 className="mt-0.5 font-serif text-3xl italic tracking-tight text-ink sm:text-4xl">LifeCare Dashboard</h1>
          {data.scope === 'doctor' && (
            <p className="mt-1 text-xs text-ink-soft">Showing your patients and appointments only.</p>
          )}
        </div>
        <button onClick={() => navigate('/appointments')} className="btn-primary px-3.5 py-2 text-xs">
          <Plus className="h-3.5 w-3.5" /> Book Appointment
        </button>
      </div>

      {/* stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {STAT_META.map((m) => (
          <div
            key={m.key}
            onClick={() => navigate(m.to)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && navigate(m.to)}
            className="card cursor-pointer rounded-2xl p-5 transition hover:-translate-y-0.5 hover:border-brand-400/60 hover:shadow-card-lg focus:outline-none focus:ring-2 focus:ring-brand-500/30"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${m.tint}`}>
                  <m.icon className="h-4 w-4" />
                </span>
                <span className="text-sm font-medium text-ink-soft">{m.label}</span>
              </div>
              <MoreVertical className="h-4 w-4 text-ink-muted" />
            </div>
            <CountUp
              value={data.stats[m.key as keyof typeof data.stats] as number}
              className="kpi-value mt-4 block font-mono text-3xl font-semibold text-ink"
            />
            <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-xs">
              <span className="text-ink-muted">Last 7 Days</span>
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-mono font-medium text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300">
                ↗ 3.5%
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* charts */}
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-semibold text-ink">Patients Overview</h3>
            <div className="flex items-center gap-3 text-xs text-ink-soft">
              <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-brand-500" /> Leave Patient</span>
              <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-indigo-500" /> Appoinment Patient</span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={data.charts.patientsOverview} barGap={4}>
              <CartesianGrid vertical={false} stroke={gridColor} />
              <XAxis dataKey="month" tick={{ fill: axisColor, fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: axisColor, fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: 'rgb(var(--surface))', border: '1px solid rgb(var(--line))', borderRadius: 12, color: 'rgb(var(--ink))' }} />
              <Bar dataKey="leave" fill="#7aa06a" radius={[4, 4, 0, 0]} maxBarSize={10} />
              <Bar dataKey="appointment" fill="#4f46e5" radius={[4, 4, 0, 0]} maxBarSize={10} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-semibold text-ink">Patients Visit by Gender</h3>
            <div className="flex items-center gap-3 text-xs text-ink-soft">
              <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-rose-400" /> Female</span>
              <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-brand-500" /> Male</span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={buildGenderSeries(data)}>
              <defs>
                <linearGradient id="female" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#fb7185" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#fb7185" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="male" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#5f8550" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#5f8550" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke={gridColor} />
              <XAxis dataKey="month" tick={{ fill: axisColor, fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: axisColor, fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: 'rgb(var(--surface))', border: '1px solid rgb(var(--line))', borderRadius: 12, color: 'rgb(var(--ink))' }} />
              <Area type="monotone" dataKey="female" stroke="#fb7185" fill="url(#female)" strokeWidth={2} />
              <Area type="monotone" dataKey="male" stroke="#5f8550" fill="url(#male)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* lists */}
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="card p-5">
          <h3 className="mb-4 font-semibold text-ink">Doctor List</h3>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="border-b border-line text-left font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                  <th className="pb-2.5 font-medium">Name</th>
                  <th className="pb-2.5 font-medium">Department</th>
                  <th className="pb-2.5 font-medium">Degree</th>
                  <th className="pb-2.5 font-medium">Contact</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.doctorList.map((d) => (
                  <tr key={d.id} className="text-ink-soft">
                    <td className="py-2.5">
                      <div className="flex items-center gap-2.5">
                        <ThemedAvatar name={d.name} />
                        <span className="font-medium text-ink">{d.name}</span>
                      </div>
                    </td>
                    <td className="py-2.5">{d.department}</td>
                    <td className="py-2.5">{d.degree}</td>
                    <td className="py-2.5">{d.phone ?? d.email}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card p-5">
          <h3 className="mb-4 font-semibold text-ink">Patient List</h3>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[460px] text-sm">
              <thead>
                <tr className="border-b border-line text-left font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                  <th className="pb-2.5 font-medium">Name</th>
                  <th className="pb-2.5 font-medium">Treatment</th>
                  <th className="pb-2.5 font-medium">Contact</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.patientList.map((p) => (
                  <tr key={p.id} className="text-ink-soft">
                    <td className="py-2.5">
                      <div className="flex items-center gap-2.5">
                        <ThemedAvatar name={p.name} />
                        <span className="font-medium text-ink">{p.name}</span>
                      </div>
                    </td>
                    <td className="py-2.5"><TreatmentBadge value={p.treatment} /></td>
                    <td className="py-2.5">{p.phone ?? p.email}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

// derive a smooth 12-month male/female series from the aggregate counts for the area chart
function buildGenderSeries(data: DashboardData) {
  const months = data.charts.patientsOverview.map((m) => m.month);
  const { female, male } = data.charts.gender;
  return months.map((month, i) => {
    const wave = Math.sin(i / 1.7) * 0.35 + 0.7;
    return {
      month,
      female: Math.max(1, Math.round(((female || 3) / 2) * wave + (i % 3))),
      male: Math.max(1, Math.round(((male || 3) / 2) * (2 - wave) + (i % 2))),
    };
  });
}
