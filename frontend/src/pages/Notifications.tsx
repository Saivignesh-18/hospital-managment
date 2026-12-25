import { useEffect, useState, useCallback } from 'react';
import { Bell, CalendarDays, CreditCard, AlertTriangle, Check } from 'lucide-react';
import { api, apiErrorMessage } from '../lib/api';
import { AppNotification } from '../lib/types';
import { LoadingState, ErrorState, EmptyState } from '../components/ui/States';
import { getSocket } from '../lib/socket';

const ICONS: Record<string, typeof Bell> = {
  APPOINTMENT: CalendarDays,
  BILLING: CreditCard,
  EMERGENCY: AlertTriangle,
  SYSTEM: Bell,
  MESSAGE: Bell,
};

export default function Notifications() {
  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setError('');
      const { data } = await api.get('/notifications');
      setItems(data.data.notifications);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const socket = getSocket();
    socket?.on('notification:new', load);
    return () => { socket?.off('notification:new', load); };
  }, [load]);

  const markAll = async () => {
    await api.post('/notifications/read-all');
    load();
  };
  const markOne = async (id: string) => {
    await api.patch(`/notifications/${id}/read`);
    load();
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-ink">Notifications</h1>
        <button onClick={markAll} className="btn-ghost"><Check className="h-4 w-4" /> Mark all read</button>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : items.length === 0 ? (
          <EmptyState title="No notifications" message="You're all caught up." icon={<Bell className="h-7 w-7" />} />
        ) : (
          <ul className="divide-y divide-line">
            {items.map((n) => {
              const Icon = ICONS[n.type] ?? Bell;
              return (
                <li key={n.id} className={`flex items-start gap-3 p-4 ${!n.read ? 'bg-brand-500/5' : ''}`}>
                  <span className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500/10 text-brand-500">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-ink">{n.title}</p>
                    <p className="text-sm text-ink-soft">{n.message}</p>
                    <p className="mt-1 text-xs text-ink-muted">{new Date(n.createdAt).toLocaleString()}</p>
                  </div>
                  {!n.read && (
                    <button onClick={() => markOne(n.id)} className="btn-xs-ghost">
                      Mark read
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
