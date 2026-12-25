import { useState, useRef, useEffect, FormEvent } from 'react';
import { Send, Bot, User } from 'lucide-react';
import { api, apiErrorMessage } from '../lib/api';

interface Message {
  role: 'user' | 'bot';
  text: string;
}

const SUGGESTIONS = [
  'How do I book an appointment?',
  'How can I cancel an appointment?',
  'How can I download my invoice?',
  'What are the hospital services?',
];

export default function Chatbot() {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'bot', text: "Hi! I'm the Life Care assistant. Ask me about your health, appointments, billing, departments or services. For anything urgent, please contact emergency services." },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = async (text: string) => {
    if (!text.trim()) return;
    setMessages((m) => [...m, { role: 'user', text }]);
    setInput('');
    setLoading(true);
    try {
      const { data } = await api.post('/chatbot', { message: text });
      setMessages((m) => [...m, { role: 'bot', text: data.data.reply }]);
    } catch (err) {
      setMessages((m) => [...m, { role: 'bot', text: apiErrorMessage(err) }]);
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    send(input);
  };

  return (
    <div className="mx-auto flex h-[calc(100vh-8rem)] max-w-3xl flex-col">
      <h1 className="mb-4 text-2xl font-bold text-ink">Support Assistant</h1>

      <div className="card flex flex-1 flex-col overflow-hidden">
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {messages.map((m, i) => (
            <div key={i} className={`flex gap-3 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${m.role === 'bot' ? 'bg-brand-500/10 text-brand-500' : 'bg-surface-2 text-ink-soft'}`}>
                {m.role === 'bot' ? <Bot className="h-5 w-5" /> : <User className="h-5 w-5" />}
              </span>
              <div className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm ${m.role === 'bot' ? 'bg-surface-2 text-ink' : 'bg-brand-500 text-white'}`}>
                {m.text}
              </div>
            </div>
          ))}
          {loading && <p className="pl-12 text-sm text-ink-muted">Assistant is typing...</p>}
          <div ref={endRef} />
        </div>

        {messages.length <= 1 && (
          <div className="flex flex-wrap gap-2 px-5 pb-3">
            {SUGGESTIONS.map((s) => (
              <button key={s} onClick={() => send(s)} className="rounded-full border border-line px-3 py-1.5 text-xs text-ink-soft hover:bg-surface-2">
                {s}
              </button>
            ))}
          </div>
        )}

        <form onSubmit={onSubmit} className="flex gap-2 border-t border-line p-4">
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Type your question..." className="input flex-1" />
          <button type="submit" disabled={loading || !input.trim()} className="btn-primary px-4">
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
