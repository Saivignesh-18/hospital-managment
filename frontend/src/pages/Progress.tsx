import { useEffect, useState, useCallback } from 'react';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid } from 'recharts';
import { api, apiErrorMessage } from '../lib/api';
import { DashboardData } from '../lib/types';
import { LoadingState, ErrorState } from '../components/ui/States';
import { useTheme } from '../theme/ThemeContext';

export default function Progress() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { theme } = useTheme();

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

  useEffect(() => { load(); }, [load]);

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!data) return null;

  const axisColor = theme === 'dark' ? '#6e809a' : '#94a3b8';
  const gridColor = theme === 'dark' ? '#1e304c' : '#eef0f6';
  const rate = data.stats.appointments ? Math.round((data.stats.todaysAppointments / data.stats.appointments) * 100) : 0;

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-ink">Progress</h1>

      <div className="grid gap-4 sm:grid-cols-3">
        <Metric label="Total Appointments" value={data.stats.appointments} />
        <Metric label="Pending" value={data.stats.pendingAppointments} />
        <Metric label="Today's Load" value={`${rate}%`} />
      </div>

      <div className="card mt-4 p-5">
        <h3 className="mb-4 font-semibold text-ink">Monthly Appointment Trend</h3>
        <ResponsiveContainer width="100%" height={320}>
          <BarChart data={data.charts.patientsOverview}>
            <CartesianGrid vertical={false} stroke={gridColor} />
            <XAxis dataKey="month" tick={{ fill: axisColor, fontSize: 12 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: axisColor, fontSize: 12 }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ background: 'rgb(var(--surface))', border: '1px solid rgb(var(--line))', borderRadius: 12, color: 'rgb(var(--ink))' }} />
            <Bar dataKey="appointment" fill="#5f8550" radius={[6, 6, 0, 0]} maxBarSize={28} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="card p-5">
      <p className="text-sm text-ink-soft">{label}</p>
      <p className="mt-2 text-3xl font-bold text-ink">{typeof value === 'number' ? value.toLocaleString() : value}</p>
    </div>
  );
}
