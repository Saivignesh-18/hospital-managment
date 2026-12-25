import { useEffect, useState, useCallback } from 'react';
import { CreditCard, Plus, Receipt } from 'lucide-react';
import { api, apiErrorMessage } from '../lib/api';
import { Pagination as P } from '../lib/types';
import { LoadingState, ErrorState, EmptyState } from '../components/ui/States';
import { Pagination } from '../components/ui/Pagination';
import { Modal } from '../components/ui/Modal';
import { useAuth } from '../auth/AuthContext';

interface Invoice {
  id: string;
  number: string;
  status: string;
  total: string;
  amountPaid: string;
  patient: { name: string };
  createdAt: string;
}

const STATUS_STYLE: Record<string, string> = {
  PAID: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300',
  ISSUED: 'bg-brand-100 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300',
  PARTIALLY_PAID: 'bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300',
  CANCELLED: 'bg-red-100 text-red-600 dark:bg-red-500/15 dark:text-red-300',
  DRAFT: 'bg-slate-100 text-slate-600 dark:bg-slate-500/15 dark:text-slate-300',
};

export default function Billing() {
  const { hasPermission } = useAuth();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [meta, setMeta] = useState<P>({ page: 1, pageSize: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [payModal, setPayModal] = useState<Invoice | null>(null);
  const [payAmount, setPayAmount] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setError('');
      const { data } = await api.get('/billing/invoices', { params: { page, pageSize: 10 } });
      setInvoices(data.data);
      setMeta(data.pagination);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { load(); }, [load]);

  const pay = async () => {
    if (!payModal) return;
    try {
      await api.post('/billing/payments', { invoiceId: payModal.id, amount: Number(payAmount), method: 'UPI' });
      setPayModal(null);
      setPayAmount('');
      load();
    } catch (err) {
      alert(apiErrorMessage(err));
    }
  };

  const canPay = hasPermission('billing:create');

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-ink">Billing</h1>

      <div className="card overflow-hidden">
        {loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : invoices.length === 0 ? (
          <EmptyState title="No invoices" message="Invoices will appear here once created." icon={<Receipt className="h-7 w-7" />} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="bg-brand-500 text-left text-xs uppercase tracking-wide text-white">
                  <th className="px-4 py-3 font-medium">Invoice</th>
                  <th className="px-4 py-3 font-medium">Patient</th>
                  <th className="px-4 py-3 font-medium">Total</th>
                  <th className="px-4 py-3 font-medium">Paid</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {invoices.map((inv) => (
                  <tr key={inv.id} className="text-ink-soft hover:bg-surface-2">
                    <td className="px-4 py-3 font-medium text-ink">{inv.number}</td>
                    <td className="px-4 py-3">{inv.patient.name}</td>
                    <td className="px-4 py-3">₹{Number(inv.total).toLocaleString()}</td>
                    <td className="px-4 py-3">₹{Number(inv.amountPaid).toLocaleString()}</td>
                    <td className="px-4 py-3">
                      <span className={`badge ${STATUS_STYLE[inv.status] ?? STATUS_STYLE.DRAFT}`}>{inv.status.replace('_', ' ')}</span>
                    </td>
                    <td className="px-4 py-3">
                      {canPay && inv.status !== 'PAID' && inv.status !== 'CANCELLED' && (
                        <button onClick={() => { setPayModal(inv); setPayAmount(String(Number(inv.total) - Number(inv.amountPaid))); }} className="btn-xs-primary">
                          Record payment
                        </button>
                      )}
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
        open={!!payModal}
        onClose={() => setPayModal(null)}
        title={`Payment for ${payModal?.number ?? ''}`}
        footer={
          <>
            <button onClick={() => setPayModal(null)} className="btn-ghost">Cancel</button>
            <button onClick={pay} disabled={!payAmount} className="btn-primary"><CreditCard className="h-4 w-4" /> Pay</button>
          </>
        }
      >
        <label className="mb-1.5 block text-sm font-medium text-ink-soft">Amount</label>
        <input type="number" className="input" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} />
      </Modal>
    </div>
  );
}
