import { useState, FormEvent } from 'react';
import { Ambulance as AmbIcon, Phone, MapPin, CheckCircle2 } from 'lucide-react';

const FLEET = [
  { id: 'AMB-01', type: 'Advanced Life Support', status: 'Available', driver: 'Ravi Kumar' },
  { id: 'AMB-02', type: 'Basic Life Support', status: 'On Call', driver: 'Suresh N.' },
  { id: 'AMB-03', type: 'Patient Transport', status: 'Available', driver: 'Imran S.' },
];

export default function Ambulance() {
  const [requested, setRequested] = useState(false);
  const [location, setLocation] = useState('');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (location.trim()) setRequested(true);
  };

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-ink">Ambulance</h1>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card p-6 lg:col-span-2">
          <h2 className="font-semibold text-ink">Fleet Status</h2>
          <div className="mt-4 space-y-3">
            {FLEET.map((a) => (
              <div key={a.id} className="flex items-center gap-4 rounded-xl border border-line p-4">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300">
                  <AmbIcon className="h-5 w-5" />
                </span>
                <div className="flex-1">
                  <p className="font-medium text-ink">{a.id} · {a.type}</p>
                  <p className="text-sm text-ink-muted">Driver: {a.driver}</p>
                </div>
                <span className={`badge ${a.status === 'Available' ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300'}`}>
                  {a.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-6">
          <h2 className="font-semibold text-ink">Request Ambulance</h2>
          {requested ? (
            <div className="mt-6 flex flex-col items-center gap-2 text-center">
              <CheckCircle2 className="h-10 w-10 text-emerald-500" />
              <p className="font-medium text-ink">Ambulance dispatched</p>
              <p className="text-sm text-ink-soft">Heading to {location}. ETA ~12 min.</p>
              <button onClick={() => { setRequested(false); setLocation(''); }} className="btn-ghost mt-2">New request</button>
            </div>
          ) : (
            <form onSubmit={submit} className="mt-4 space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-ink-soft">Pickup location</label>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                  <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Enter address" className="input pl-10" required />
                </div>
              </div>
              <button type="submit" className="btn-primary w-full">Dispatch now</button>
              <a href="tel:108" className="btn-ghost w-full"><Phone className="h-4 w-4" /> Emergency: 108</a>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
