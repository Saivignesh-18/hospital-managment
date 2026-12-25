import { useEffect, useState, useCallback, FormEvent } from 'react';
import { CalendarDays, FileUp, List, Plus } from 'lucide-react';
import { api, apiErrorMessage } from '../lib/api';
import { Appointment, Doctor, Pagination as P } from '../lib/types';
import { LoadingState, ErrorState, EmptyState } from '../components/ui/States';
import { StatusBadge } from '../components/ui/Badge';
import { Pagination } from '../components/ui/Pagination';
import { useAuth } from '../auth/AuthContext';

type Tab = 'book' | 'list';

const EMPTY = {
  firstName: '', lastName: '', age: '', email: '', phone: '',
  maritalStatus: 'SINGLE', doctorId: '', injury: '', appointmentDate: '',
  address: '', city: '', bloodPressure: 'NORMAL',
};

export default function Appointments() {
  const { hasPermission } = useAuth();
  const [tab, setTab] = useState<Tab>('list');
  const canCreate = hasPermission('appointments:create');

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-ink">Appointments</h1>
        <div className="flex rounded-xl border border-line bg-surface p-1">
          <button onClick={() => setTab('list')} className={`btn px-4 ${tab === 'list' ? 'bg-brand-500 text-white' : 'text-ink-soft'}`}>
            <List className="h-4 w-4" /> List
          </button>
          {canCreate && (
            <button onClick={() => setTab('book')} className={`btn px-4 ${tab === 'book' ? 'bg-brand-500 text-white' : 'text-ink-soft'}`}>
              <Plus className="h-4 w-4" /> Book
            </button>
          )}
        </div>
      </div>

      {tab === 'book' && canCreate ? <BookForm onBooked={() => setTab('list')} /> : <AppointmentList />}
    </div>
  );
}

function BookForm({ onBooked }: { onBooked: () => void }) {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [form, setForm] = useState<Record<string, string>>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [fileName, setFileName] = useState('');

  useEffect(() => {
    api.get('/doctors', { params: { pageSize: 100 } }).then(({ data }) => setDoctors(data.data)).catch(() => {});
  }, []);

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await api.post('/appointments/book-by-details', {
        firstName: form.firstName,
        lastName: form.lastName,
        age: Number(form.age),
        email: form.email,
        phone: form.phone,
        maritalStatus: form.maritalStatus,
        doctorId: form.doctorId,
        injury: form.injury || undefined,
        appointmentDate: new Date(form.appointmentDate).toISOString(),
        address: form.address || undefined,
        city: form.city || undefined,
        bloodPressure: form.bloodPressure,
      });
      onBooked();
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="card p-6">
      <h2 className="mb-6 text-xl font-bold text-ink">Book Appointment</h2>

      {error && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2 md:grid-cols-3">
        <F label="First Name" req value={form.firstName} onChange={(v) => set('firstName', v)} placeholder="First Name" />
        <F label="Last Name" req value={form.lastName} onChange={(v) => set('lastName', v)} placeholder="Last Name" />
        <F label="Age" req value={form.age} onChange={(v) => set('age', v)} placeholder="Select Age" type="number" />

        <F label="Email ID" req value={form.email} onChange={(v) => set('email', v)} placeholder="Enter Email ID" type="email" />
        <F label="Mobile Number" req value={form.phone} onChange={(v) => set('phone', v)} placeholder="Mobile Number" />
        <Sel label="Marital Status" req value={form.maritalStatus} onChange={(v) => set('maritalStatus', v)} options={[['SINGLE', 'Single'], ['MARRIED', 'Married'], ['OTHER', 'Other']]} />

        <div>
          <Label text="Doctor" req />
          <select className="input" required value={form.doctorId} onChange={(e) => set('doctorId', e.target.value)}>
            <option value="">Enter Doctor</option>
            {doctors.map((d) => (
              <option key={d.id} value={d.id}>{d.name} — {d.specialization}</option>
            ))}
          </select>
        </div>
        <F label="Injury" value={form.injury} onChange={(v) => set('injury', v)} placeholder="Injury type" />
        <div>
          <Label text="Select Date" req />
          <input type="datetime-local" required className="input" value={form.appointmentDate} onChange={(e) => set('appointmentDate', e.target.value)} />
        </div>

        <F label="Address" value={form.address} onChange={(v) => set('address', v)} placeholder="Enter Address" />
        <F label="City" value={form.city} onChange={(v) => set('city', v)} placeholder="Enter City" />
        <Sel label="Blood Presure" req value={form.bloodPressure} onChange={(v) => set('bloodPressure', v)} options={[['LOW', 'Low'], ['NORMAL', 'Normal'], ['HIGH', 'High']]} />
      </div>

      {/* upload zone (visual — file registered as document metadata in a real flow) */}
      <label className="mt-6 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-line bg-surface-2 py-10 text-center">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-500/10 text-brand-500">
          <FileUp className="h-5 w-5" />
        </span>
        <span className="text-sm text-ink-soft">
          <span className="font-semibold text-brand-600">Click here</span> to upload your file or drag
        </span>
        {fileName && <span className="text-xs text-ink-muted">{fileName}</span>}
        <input type="file" className="hidden" onChange={(e) => setFileName(e.target.files?.[0]?.name ?? '')} />
      </label>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <button type="button" onClick={() => setForm(EMPTY)} className="btn bg-surface-2 text-ink-soft hover:bg-line">
          Cancel
        </button>
        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? 'Submitting...' : 'Submit'}
        </button>
      </div>
    </form>
  );
}

function AppointmentList() {
  const { hasPermission } = useAuth();
  const [items, setItems] = useState<Appointment[]>([]);
  const [meta, setMeta] = useState<P>({ page: 1, pageSize: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setError('');
      const { data } = await api.get('/appointments', { params: { page, pageSize: 10, status: status || undefined } });
      setItems(data.data);
      setMeta(data.pagination);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, status]);

  useEffect(() => { load(); }, [load]);

  const act = async (id: string, action: 'confirm' | 'cancel') => {
    try {
      if (action === 'cancel') await api.post(`/appointments/${id}/cancel`);
      else await api.patch(`/appointments/${id}/status`, { status: 'CONFIRMED' });
      load();
    } catch (err) {
      alert(apiErrorMessage(err));
    }
  };

  const canUpdate = hasPermission('appointments:update');
  const canCancel = hasPermission('appointments:cancel');

  return (
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 p-4">
        <CalendarDays className="h-5 w-5 text-ink-muted" />
        <select className="input max-w-[200px]" value={status} onChange={(e) => { setPage(1); setStatus(e.target.value); }}>
          <option value="">All statuses</option>
          {['PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : items.length === 0 ? (
        <EmptyState title="No appointments" message="Booked appointments will appear here." />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="bg-brand-500 text-left text-xs uppercase tracking-wide text-white">
                <th className="px-4 py-3 font-medium">Patient</th>
                <th className="px-4 py-3 font-medium">Doctor</th>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {items.map((a) => (
                <tr key={a.id} className="text-ink-soft hover:bg-surface-2">
                  <td className="px-4 py-3 font-medium text-ink">{a.patient.name}</td>
                  <td className="px-4 py-3">{a.doctor.name}</td>
                  <td className="px-4 py-3">{new Date(a.appointmentDate).toLocaleString()}</td>
                  <td className="px-4 py-3"><StatusBadge status={a.status} /></td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      {canUpdate && a.status === 'PENDING' && (
                        <button onClick={() => act(a.id, 'confirm')} className="btn-xs-primary">
                          Confirm
                        </button>
                      )}
                      {canCancel && (a.status === 'PENDING' || a.status === 'CONFIRMED') && (
                        <button onClick={() => act(a.id, 'cancel')} className="btn-xs-danger">
                          Cancel
                        </button>
                      )}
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
  );
}

function Label({ text, req }: { text: string; req?: boolean }) {
  return (
    <label className="mb-1.5 block text-sm font-medium text-ink-soft">
      {text} {req && <span className="text-red-500">*</span>}
    </label>
  );
}
function F({ label, req, value, onChange, placeholder, type = 'text' }: { label: string; req?: boolean; value: string; onChange: (v: string) => void; placeholder?: string; type?: string }) {
  return (
    <div>
      <Label text={label} req={req} />
      <input type={type} className="input" required={req} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}
function Sel({ label, req, value, onChange, options }: { label: string; req?: boolean; value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <div>
      <Label text={label} req={req} />
      <select className="input" value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </div>
  );
}
