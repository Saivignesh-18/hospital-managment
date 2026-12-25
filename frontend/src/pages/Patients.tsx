import { useEffect, useState, useCallback } from 'react';
import { Search, Pencil, Trash2, Plus, ChevronDown } from 'lucide-react';
import { api, apiErrorMessage } from '../lib/api';
import { Patient, Pagination as P, Department } from '../lib/types';
import { LoadingState, ErrorState, EmptyState } from '../components/ui/States';
import { Pagination } from '../components/ui/Pagination';
import { Modal } from '../components/ui/Modal';
import { ThemedAvatar } from '../components/ui/Logo';
import { useAuth } from '../auth/AuthContext';

const EMPTY_FORM = { name: '', email: '', phone: '', age: '', city: '', disease: '', address: '', gender: 'OTHER', bloodPressure: 'NORMAL' };

export default function Patients() {
  const { hasPermission } = useAuth();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [meta, setMeta] = useState<P>({ page: 1, pageSize: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [departments, setDepartments] = useState<Department[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Patient | null>(null);
  const [form, setForm] = useState<Record<string, string>>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setError('');
      const { data } = await api.get('/patients', { params: { page, pageSize: 10, search: search || undefined } });
      setPatients(data.data);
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

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };
  const openEdit = (p: Patient) => {
    setEditing(p);
    setForm({
      name: p.name, email: p.email, phone: p.phone ?? '', age: String(p.age ?? ''),
      city: p.city ?? '', disease: p.disease ?? '', address: p.address ?? '',
      gender: p.gender ?? 'OTHER', bloodPressure: p.bloodPressure ?? 'NORMAL',
    });
    setModalOpen(true);
  };

  const save = async () => {
    setSaving(true);
    try {
      const payload = {
        name: form.name, email: form.email, phone: form.phone || undefined,
        age: form.age ? Number(form.age) : undefined, city: form.city || undefined,
        disease: form.disease || undefined, address: form.address || undefined,
        gender: form.gender, bloodPressure: form.bloodPressure,
      };
      if (editing) await api.put(`/patients/${editing.id}`, payload);
      else await api.post('/patients', payload);
      setModalOpen(false);
      load();
    } catch (err) {
      alert(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (p: Patient) => {
    if (!confirm(`Delete patient ${p.name}?`)) return;
    try {
      await api.delete(`/patients/${p.id}`);
      load();
    } catch (err) {
      alert(apiErrorMessage(err));
    }
  };

  const canEdit = hasPermission('patients:update');
  const canDelete = hasPermission('patients:delete');
  const canCreate = hasPermission('patients:create');

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-ink">LifeCare Patient List</h1>

      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 p-4">
          <button className="btn-ghost">
            All Department <ChevronDown className="h-4 w-4" />
          </button>
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              value={search}
              onChange={(e) => { setPage(1); setSearch(e.target.value); }}
              placeholder="Search patients"
              className="input pl-10"
            />
          </div>
          {canCreate && (
            <button onClick={openCreate} className="btn-primary">
              <Plus className="h-4 w-4" /> Add Patient
            </button>
          )}
        </div>

        {loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : patients.length === 0 ? (
          <EmptyState title="No patients found" message="Try a different search or add a new patient." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-sm">
              <thead>
                <tr className="bg-brand-500 text-left text-xs uppercase tracking-wide text-white">
                  <th className="px-4 py-3 font-medium">Patient Name</th>
                  <th className="px-4 py-3 font-medium">Address</th>
                  <th className="px-4 py-3 font-medium">Disease</th>
                  <th className="px-4 py-3 font-medium">Age</th>
                  <th className="px-4 py-3 font-medium">Phone</th>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {patients.map((p) => (
                  <tr key={p.id} className="text-ink-soft hover:bg-surface-2">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <ThemedAvatar name={p.name} />
                        <span className="font-medium text-ink">{p.name}</span>
                      </div>
                    </td>
                    <td className="max-w-[220px] truncate px-4 py-3">{p.address ?? '-'}</td>
                    <td className="px-4 py-3">{p.disease ?? '-'}</td>
                    <td className="px-4 py-3">{p.age ?? '-'}</td>
                    <td className="px-4 py-3">{p.phone ?? '-'}</td>
                    <td className="px-4 py-3">{p.email}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {canEdit && (
                          <button
                            onClick={() => openEdit(p)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line text-brand-700 transition hover:bg-brand-50 dark:text-brand-300 dark:hover:bg-brand-500/10"
                            aria-label="Edit"
                            title="Edit"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            onClick={() => remove(p)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line text-rose-600 transition hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-500/10"
                            aria-label="Delete"
                            title="Delete"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {!canEdit && !canDelete && <span className="text-xs text-ink-muted">—</span>}
                      </div>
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
        title={editing ? 'Edit Patient' : 'Add Patient'}
        footer={
          <>
            <button onClick={() => setModalOpen(false)} className="btn-ghost">Cancel</button>
            <button onClick={save} disabled={saving || !form.name || !form.email} className="btn-primary">
              {saving ? 'Saving...' : 'Save'}
            </button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" value={form.name} onChange={(v) => setForm({ ...form, name: v })} />
          <Field label="Email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} />
          <Field label="Phone" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} />
          <Field label="Age" value={form.age} onChange={(v) => setForm({ ...form, age: v })} />
          <Field label="City" value={form.city} onChange={(v) => setForm({ ...form, city: v })} />
          <Field label="Disease" value={form.disease} onChange={(v) => setForm({ ...form, disease: v })} />
          <div className="sm:col-span-2">
            <Field label="Address" value={form.address} onChange={(v) => setForm({ ...form, address: v })} />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-ink-soft">Gender</label>
            <select className="input" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
              <option value="MALE">Male</option>
              <option value="FEMALE">Female</option>
              <option value="OTHER">Other</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-ink-soft">Blood Pressure</label>
            <select className="input" value={form.bloodPressure} onChange={(e) => setForm({ ...form, bloodPressure: e.target.value })}>
              <option value="LOW">Low</option>
              <option value="NORMAL">Normal</option>
              <option value="HIGH">High</option>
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
