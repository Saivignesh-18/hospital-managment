import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Pagination as P } from '../../lib/types';

export function Pagination({ meta, onPage }: { meta: P; onPage: (page: number) => void }) {
  if (meta.total === 0) return null;
  const start = (meta.page - 1) * meta.pageSize + 1;
  const end = Math.min(meta.page * meta.pageSize, meta.total);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-4 text-sm text-ink-soft">
      <span>
        Showing {start}–{end} of {meta.total}
      </span>
      <div className="flex items-center gap-1.5">
        <button
          disabled={meta.page <= 1}
          onClick={() => onPage(meta.page - 1)}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-line disabled:opacity-40 hover:bg-surface-2"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="px-2">
          Page {meta.page} / {meta.totalPages}
        </span>
        <button
          disabled={meta.page >= meta.totalPages}
          onClick={() => onPage(meta.page + 1)}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-line disabled:opacity-40 hover:bg-surface-2"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
