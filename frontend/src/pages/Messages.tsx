import { useState } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import { EmptyState } from '../components/ui/States';

// Lightweight internal messaging shell. Conversations would connect to the
// realtime socket channel; this presents the UI states cleanly.
const THREADS = [
  { id: '1', name: 'Reception Desk', preview: 'Patient waiting in lobby', unread: 2 },
  { id: '2', name: 'Cardiology Team', preview: 'Rounds moved to 4 PM', unread: 0 },
  { id: '3', name: 'Pharmacy', preview: 'Stock updated for the week', unread: 0 },
];

export default function Messages() {
  const [active, setActive] = useState<string | null>(null);
  const activeThread = THREADS.find((t) => t.id === active);

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-ink">Messages</h1>

      <div className="card grid overflow-hidden md:grid-cols-[280px_1fr]" style={{ minHeight: '60vh' }}>
        <div className="border-b border-line md:border-b-0 md:border-r">
          {THREADS.map((t) => (
            <button
              key={t.id}
              onClick={() => setActive(t.id)}
              className={`flex w-full items-center gap-3 border-b border-line px-4 py-3 text-left transition hover:bg-surface-2 ${active === t.id ? 'bg-surface-2' : ''}`}
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-500/15 text-brand-600">
                <MessageSquare className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-medium text-ink">{t.name}</p>
                <p className="truncate text-xs text-ink-muted">{t.preview}</p>
              </div>
              {t.unread > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-500 px-1 text-[10px] font-semibold text-white">
                  {t.unread}
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="flex flex-col">
          {activeThread ? (
            <>
              <div className="border-b border-line px-5 py-3 font-semibold text-ink">{activeThread.name}</div>
              <div className="flex-1 space-y-3 p-5">
                <div className="max-w-[70%] rounded-2xl bg-surface-2 px-4 py-2.5 text-sm text-ink">{activeThread.preview}</div>
                <div className="ml-auto max-w-[70%] rounded-2xl bg-brand-500 px-4 py-2.5 text-sm text-white">Thanks, on it.</div>
              </div>
              <form className="flex gap-2 border-t border-line p-4" onSubmit={(e) => e.preventDefault()}>
                <input className="input flex-1" placeholder="Write a message..." />
                <button className="btn-primary px-4"><Send className="h-4 w-4" /></button>
              </form>
            </>
          ) : (
            <EmptyState title="Select a conversation" message="Choose a thread to start messaging." icon={<MessageSquare className="h-7 w-7" />} />
          )}
        </div>
      </div>
    </div>
  );
}
