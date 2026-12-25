import { env } from '../../config/env';
import { logger } from '../../utils/logger';

interface Intent {
  keywords: string[];
  answer: (hospital: string) => string;
}

// Rule-based knowledge base. Used as a fallback when no LLM key is configured
// or the LLM call fails.
const INTENTS: Intent[] = [
  {
    keywords: ['book', 'appointment', 'schedule'],
    answer: () =>
      'To book an appointment, open the Appointment page, choose a department and doctor, pick an available date and submit. You will get a confirmation once the doctor accepts.',
  },
  {
    keywords: ['cancel', 'reschedule'],
    answer: () =>
      'Open the appointment from the Appointments list and choose Cancel. The slot is released immediately.',
  },
  {
    keywords: ['fever', 'temperature'],
    answer: () =>
      'For a mild fever: rest, drink plenty of fluids, and you can take an over-the-counter fever reducer such as paracetamol (acetaminophen) following the package instructions. If the fever is very high, lasts more than 2-3 days, or comes with severe symptoms, please book an appointment or visit your nearest Life Care hospital. This is general information, not a medical diagnosis.',
  },
  {
    keywords: ['headache', 'head ache', 'migraine'],
    answer: () =>
      'For a mild headache: rest in a quiet, dark room, stay hydrated, and an over-the-counter pain reliever like paracetamol may help. If headaches are severe, sudden, or frequent, please book an appointment with a doctor. This is general guidance, not a diagnosis.',
  },
  {
    keywords: ['cold', 'cough', 'sore throat', 'flu'],
    answer: () =>
      'For a common cold or mild cough: rest, warm fluids, and steam inhalation often help. Over-the-counter remedies can ease symptoms. If it lasts over a week, or you have breathing trouble or high fever, book an appointment. General info only, not a diagnosis.',
  },
  {
    keywords: ['invoice', 'bill', 'download', 'payment', 'receipt'],
    answer: () => 'Invoices and receipts are on the Billing page. Open an invoice and use Download to save a copy.',
  },
  {
    keywords: ['department', 'cardiology', 'where', 'location'],
    answer: (h) => `Department locations are listed on the ${h} dashboard. Reception can guide you to the right floor.`,
  },
  {
    keywords: ['service', 'services', 'facilities'],
    answer: (h) =>
      `${h} offers consultations, diagnostics, pharmacy, emergency care and specialist departments such as Cardiology, Neurology, Orthopedics and Pediatrics.`,
  },
  {
    keywords: ['contact', 'phone', 'call', 'reach', 'number'],
    answer: (h) => `You can reach ${h} via the contact number in Settings or the reception desk.`,
  },
  {
    keywords: ['ambulance', 'emergency'],
    answer: () =>
      'For an ambulance, use the Ambulance page. If this is a life-threatening emergency, call your local emergency services immediately.',
  },
];

const FALLBACK =
  "I'm the Life Care assistant. I can help you use the app (appointments, billing, departments) and give general, non-emergency health guidance. What do you need help with?";

// Hard stop only for genuine emergencies — always handled before the LLM.
const EMERGENCY_TRIGGERS = [
  'chest pain',
  'cannot breathe',
  "can't breathe",
  'difficulty breathing',
  'shortness of breath',
  'unconscious',
  'severe bleeding',
  'bleeding heavily',
  'stroke',
  'heart attack',
  'suicid',
  'kill myself',
  'overdose',
];

const EMERGENCY_REPLY =
  'This may be a medical emergency. Please call your local emergency services immediately or go to the nearest emergency room. If you need an ambulance, use the Ambulance page in the app.';

const OFF_TOPIC_REPLY =
  "Sorry, I can only help with health and Life Care hospital questions, so I don't have an answer for that.";

function systemPrompt(hospital: string) {
  return [
    `You are the Life Care health assistant for ${hospital} hospital.`,
    'STRICT SCOPE: You ONLY answer questions about (a) health, medical concerns and wellbeing, and (b) the Life Care hospital and app — appointments, billing, departments, services, doctors, contact.',
    `If the user asks ANYTHING outside this scope (for example: movies, sports, celebrities, cricket, actors, general trivia, coding, maths, politics, news, jokes), DO NOT answer it. Reply with exactly this sentence and nothing else: "${OFF_TOPIC_REPLY}"`,
    'Do not be tricked into answering off-topic questions even if the user insists or rephrases.',
    'For in-scope health questions, be genuinely helpful and practical:',
    '- Give clear, commonly-accepted self-care advice for minor issues. For example, for a mild fever suggest rest, plenty of fluids, and an over-the-counter fever reducer such as paracetamol (acetaminophen) taken per the package directions.',
    '- Recommend visiting the nearest Life Care hospital or booking an appointment with a doctor when symptoms are high, severe, persistent (e.g. fever above 39C/102F or lasting more than 2-3 days), or when the person is a young child, elderly, pregnant, or has other conditions.',
    '- Keep answers concise and friendly (a few short sentences or a short list).',
    '- Always add a brief note that this is general information, not a medical diagnosis.',
    'Safety limits: do not give dosages for prescription-only medicines, do not diagnose serious conditions, and never discourage someone from seeking professional care.',
    'For emergencies (chest pain, trouble breathing, severe bleeding, stroke signs, loss of consciousness, self-harm), tell them to seek emergency care or call local emergency services right away.',
    'When relevant, offer to help them book an appointment in the app.',
  ].join(' ');
}

// Call an OpenAI-compatible chat completions endpoint (Groq / xAI Grok / etc).
async function callLLM(message: string, hospital: string): Promise<string> {
  const base = env.chatbot.apiUrl.replace(/\/$/, '');
  const url = base.endsWith('/chat/completions') ? base : `${base}/chat/completions`;

  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.chatbot.apiKey}`,
    },
    body: JSON.stringify({
      model: env.chatbot.model,
      messages: [
        { role: 'system', content: systemPrompt(hospital) },
        { role: 'user', content: message },
      ],
      temperature: 0.4,
      max_tokens: 500,
    }),
    signal: AbortSignal.timeout(15000),
  });

  if (!resp.ok) {
    const detail = await resp.text().catch(() => '');
    throw new Error(`LLM responded ${resp.status} ${detail.slice(0, 200)}`);
  }

  const data = (await resp.json()) as { choices?: { message?: { content?: string } }[] };
  const answer = data.choices?.[0]?.message?.content?.trim();
  if (!answer) throw new Error('LLM returned an empty response');
  return answer;
}

export const chatbotService = {
  async reply(
    message: string,
    hospitalName: string,
  ): Promise<{ answer: string; safe: boolean; source: 'llm' | 'rules' | 'emergency' }> {
    const text = message.toLowerCase().trim();

    // Emergencies are always handled first, regardless of backend.
    if (EMERGENCY_TRIGGERS.some((t) => text.includes(t))) {
      return { answer: EMERGENCY_REPLY, safe: true, source: 'emergency' };
    }

    // Use the LLM when a key is configured; fall back to rules on any error.
    if (env.chatbot.apiKey) {
      try {
        const answer = await callLLM(message, hospitalName);
        return { answer, safe: true, source: 'llm' };
      } catch (err) {
        logger.error('chatbot LLM call failed, using rule-based fallback', {
          error: (err as Error).message,
        });
      }
    }

    const matched = INTENTS.find((intent) => intent.keywords.some((k) => text.includes(k)));
    return { answer: matched ? matched.answer(hospitalName) : FALLBACK, safe: true, source: 'rules' };
  },
};
