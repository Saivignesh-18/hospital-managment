import { AppointmentStatus } from '../../lib/types';

// Treatment/disease badges — NO orange/amber. Uses rose, indigo, emerald, sage.
const TREATMENT_STYLES: Record<string, string> = {
  cancer: 'bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300',
  fever: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300',
  cholera: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300',
  default: 'bg-brand-100 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300',
};

export function TreatmentBadge({ value }: { value: string }) {
  const key = value.toLowerCase();
  const style = TREATMENT_STYLES[key] ?? TREATMENT_STYLES.default;
  return <span className={`badge ${style}`}>{value}</span>;
}

// Status semantics (no amber): Pending = Slate Indigo, Stable/Completed = emerald,
// Critical/Cancelled = rose, Confirmed = sage accent, In progress = indigo.
const STATUS_STYLES: Record<AppointmentStatus, string> = {
  PENDING: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300',
  CONFIRMED: 'bg-brand-100 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300',
  IN_PROGRESS: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300',
  COMPLETED: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300',
  CANCELLED: 'bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300',
};

export function StatusBadge({ status }: { status: AppointmentStatus }) {
  return (
    <span className={`badge ${STATUS_STYLES[status]}`}>
      {status.charAt(0) + status.slice(1).toLowerCase().replace('_', ' ')}
    </span>
  );
}
