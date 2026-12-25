import { useEffect, useState, useCallback } from 'react';
import { Search, Plus, Stethoscope } from 'lucide-react';
import { api, apiErrorMessage } from '../lib/api';
import { Doctor, Department, Pagination as P } from '../lib/types';
import { LoadingState, ErrorState, EmptyState } from '../components/ui/States';
import { Pagination } from '../components/ui/Pagination';
import { Modal } from '../components/ui/Modal';
import { ThemedAvatar } from '../components/ui/Logo';
import { useAuth } from '../auth/AuthContext';

const EMPTY = { name: '', email: '', phone: '', specialization: '', degree: '', departmentId: '' };

export default function Doctors() {
  const { hasPermission } = useAuth();
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [meta, setMeta] = useState<P>({ page: 1, pageSize: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<Record<string, string>>(EMPTY);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setError('');
      const { data } = await api.get('/doctors', { params: { page, pageSize: 10, search: search || undefined } });
      setDoctors(data.data);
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

  useEffect(() => {
    api.get('/departments').then(({ data }) => setDepartments(data.data)).catch(() => {});
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      await api.post('/doctors', {
        name: form.name, email: form.email, phone: form.phone || undefined,
        specialization: form.specialization, degree: form.degree || undefined,
        departmentId: form.departmentId || undefined,
      });
      setModalOpen(false);
      setForm(EMPTY);
      load();
    } catch (err) {
      alert(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const canCreate = hasPermission('doctors:create');

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-ink">Doctors</h1>

      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 p-4">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input value={search} onChange={(e) => { setPage(1); setSearch(e.target.value); }} placeholder="Search doctors" className="input pl-10" />
          </div>
          {canCreate && (
            <button onClick={() => { setForm(EMPTY); setModalOpen(true); }} className="btn-primary">
              <Plus className="h-4 w-4" /> Add Doctor
            </button>
          )}
        </div>

        {loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : doctors.length === 0 ? (
          <EmptyState title="No doctors found" icon={<Stethoscope className="h-7 w-7" />} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="bg-brand-500 text-left text-xs uppercase tracking-wide text-white">
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Department</th>
                  <th className="px-4 py-3 font-medium">Specialization</th>
                  <th className="px-4 py-3 font-medium">Degree</th>
                  <th className="px-4 py-3 font-medium">Phone</th>
                  <th className="px-4 py-3 font-medium">Availability</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {doctors.map((d) => (
                  <tr key={d.id} className="text-ink-soft hover:bg-surface-2">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <ThemedAvatar name={d.name} />
                        <span className="font-medium text-ink">{d.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">{d.department?.name ?? '-'}</td>
                    <td className="px-4 py-3">{d.specialization}</td>
                    <td className="px-4 py-3">{d.degree ?? '-'}</td>
                    <td className="px-4 py-3">{d.phone ?? '-'}</td>
                    <td className="px-4 py-3">
                      <span className={`badge ${d.isAvailable ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-red-100 text-red-600 dark:bg-red-500/15 dark:text-red-300'}`}>
                        {d.isAvailable ? 'Available' : 'Unavailable'}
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

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Doctor"
        footer={
          <>
            <button onClick={() => setModalOpen(false)} className="btn-ghost">Cancel</button>
            <button onClick={save} disabled={saving || !form.name || !form.email || !form.specialization} className="btn-primary">
              {saving ? 'Saving...' : 'Save'}
            </button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" value={form.name} onChange={(v) => setForm({ ...form, name: v })} />
          <Field label="Email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} />
          <Field label="Phone" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} />
          <Field label="Specialization" value={form.specialization} onChange={(v) => setForm({ ...form, specialization: v })} />
          <Field label="Degree" value={form.degree} onChange={(v) => setForm({ ...form, degree: v })} />
          <div>
            <label className="mb-1.5 block text-sm font-medium text-ink-soft">Department</label>
            <select className="input" value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })}>
              <option value="">Select department</option>
              {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-ink-soft">{label}</label>
      <input className="input" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}
