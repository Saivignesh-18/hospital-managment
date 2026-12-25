import { useEffect, useState, useCallback } from 'react';
import { FileText } from 'lucide-react';
import { api, apiErrorMessage } from '../lib/api';
import { Appointment } from '../lib/types';
import { LoadingState, ErrorState, EmptyState } from '../components/ui/States';
import { StatusBadge } from '../components/ui/Badge';

// Visit records are derived from completed appointments (each has a medical record).
export default function Records() {
  const [items, setItems] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setError('');
      const { data } = await api.get('/appointments', { params: { status: 'COMPLETED', pageSize: 50 } });
      setItems(data.data);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-ink">Medical Records</h1>

      <div className="card overflow-hidden">
        {loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : items.length === 0 ? (
          <EmptyState title="No records yet" message="Records appear after a completed visit." icon={<FileText className="h-7 w-7" />} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="bg-brand-500 text-left text-xs uppercase tracking-wide text-white">
                  <th className="px-4 py-3 font-medium">Patient</th>
                  <th className="px-4 py-3 font-medium">Doctor</th>
                  <th className="px-4 py-3 font-medium">Reason</th>
                  <th className="px-4 py-3 font-medium">Visit Date</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {items.map((a) => (
                  <tr key={a.id} className="text-ink-soft hover:bg-surface-2">
                    <td className="px-4 py-3 font-medium text-ink">{a.patient.name}</td>
                    <td className="px-4 py-3">{a.doctor.name}</td>
                    <td className="px-4 py-3">{a.reason ?? '-'}</td>
                    <td className="px-4 py-3">{new Date(a.appointmentDate).toLocaleDateString()}</td>
                    <td className="px-4 py-3"><StatusBadge status={a.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
