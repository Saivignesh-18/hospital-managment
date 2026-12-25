import express from 'express';
import cors from 'cors';

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.CHATBOT_PORT || 4100;

// Simple in-memory rate limit (per IP) so the standalone bot is protected too.
const hits = new Map();
const WINDOW = 60_000;
const MAX = 20;
app.use((req, res, next) => {
  const ip = req.ip;
  const now = Date.now();
  const rec = hits.get(ip) || { count: 0, reset: now + WINDOW };
  if (now > rec.reset) {
    rec.count = 0;
    rec.reset = now + WINDOW;
  }
  rec.count += 1;
  hits.set(ip, rec);
  if (rec.count > MAX) return res.status(429).json({ success: false, message: 'Too Many Requests' });
  next();
});

const SAFETY = ['diagnos', 'prescribe', 'medicine for', 'what should i take', 'symptom', 'treatment for', 'cure'];

const INTENTS = [
  { k: ['book', 'appointment', 'schedule'], a: 'To book an appointment, open the Appointment page, pick a department and doctor, choose a slot and submit.' },
  { k: ['cancel', 'reschedule'], a: 'Open the appointment from the Appointments list and choose Cancel. The slot is released immediately.' },
  { k: ['invoice', 'bill', 'download', 'payment', 'receipt'], a: 'Invoices and receipts are on the Billing page; open an invoice and use Download.' },
  { k: ['department', 'cardiology', 'where', 'location'], a: 'Department locations are listed on your dashboard. Reception can guide you to the right floor.' },
  { k: ['service', 'facilities', 'offer'], a: 'We offer consultations, diagnostics, pharmacy, emergency care and specialist departments.' },
  { k: ['contact', 'phone', 'call', 'reach'], a: 'You can reach the hospital via the contact number in Settings or the reception desk.' },
  { k: ['ambulance', 'emergency'], a: 'Use the Ambulance page to request one. For life-threatening emergencies call local emergency services.' },
];

const FALLBACK =
  "I'm the Life Care support assistant. I can help with appointments, billing, departments, services and contact info. I can't give medical advice.";

app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'lifecare-chatbot' }));

app.post('/chat', (req, res) => {
  const message = String(req.body?.message || '').toLowerCase().trim();
  if (!message) return res.status(400).json({ success: false, message: 'message is required' });

  if (SAFETY.some((s) => message.includes(s))) {
    return res.json({
      success: true,
      data: { reply: "I can't provide medical diagnoses or treatment advice. Please book an appointment with a doctor." },
    });
  }
  const hit = INTENTS.find((i) => i.k.some((k) => message.includes(k)));
  res.json({ success: true, data: { reply: hit ? hit.a : FALLBACK } });
});

app.listen(PORT, () => console.log(`Life Care chatbot service on :${PORT}`));
