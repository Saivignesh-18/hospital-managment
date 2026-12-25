import { useEffect, useState, useCallback } from 'react';
import { Search, UsersRound } from 'lucide-react';
import { api, apiErrorMessage } from '../lib/api';
import { Pagination as P } from '../lib/types';
import { LoadingState, ErrorState, EmptyState } from '../components/ui/States';
import { Pagination } from '../components/ui/Pagination';
import { ThemedAvatar } from '../components/ui/Logo';

interface StaffUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  status: string;
  role: { name: string; label: string };
}

export default function Staff() {
  const [staff, setStaff] = useState<StaffUser[]>([]);
  const [meta, setMeta] = useState<P>({ page: 1, pageSize: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setError('');
      const { data } = await api.get('/users', { params: { page, pageSize: 10, search: search || undefined } });
      setStaff(data.data);
      setMeta(data.pagination);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    const t = setTimeout(load, search ? 350 : 0);
    return () => clearTimeout(t);
  }, [load, search]);

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-ink">Staff</h1>

      <div className="card overflow-hidden">
        <div className="flex items-center gap-3 p-4">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input value={search} onChange={(e) => { setPage(1); setSearch(e.target.value); }} placeholder="Search staff" className="input pl-10" />
          </div>
        </div>

        {loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : staff.length === 0 ? (
          <EmptyState title="No staff found" icon={<UsersRound className="h-7 w-7" />} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="bg-brand-500 text-left text-xs uppercase tracking-wide text-white">
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Phone</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {staff.map((s) => (
                  <tr key={s.id} className="text-ink-soft hover:bg-surface-2">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <ThemedAvatar name={s.name} />
                        <span className="font-medium text-ink">{s.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">{s.role.label}</td>
                    <td className="px-4 py-3">{s.email}</td>
                    <td className="px-4 py-3">{s.phone ?? '-'}</td>
                    <td className="px-4 py-3">
                      <span className={`badge ${s.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300'}`}>
                        {s.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="px-4 pb-4">
          <Pagination meta={meta} onPage={setPage} />
        </div>
      </div>
    </div>
  );
}
