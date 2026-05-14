import { GoogleGenerativeAI } from '@google/generative-ai';

// Try these models in order — fastest/cheapest first
const PREFERRED_MODELS = [
  'gemini-1.5-flash',
  'gemini-1.5-flash-8b',
  'gemini-2.0-flash-lite',
  'gemini-2.0-flash',
  'gemini-1.5-pro',
  'gemini-pro',
];

const CACHE_KEY = 'kalori_gemini_model';
const CACHE_TTL = 6 * 3600 * 1000; // 6 hours

function getCached() {
  try {
    const c = localStorage.getItem(CACHE_KEY);
    if (!c) return null;
    const { name, ts } = JSON.parse(c);
    return Date.now() - ts < CACHE_TTL ? name : null;
  } catch { return null; }
}

function setCache(name) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ name, ts: Date.now() }));
  } catch {}
}

// Returns a proxy object so callers can do:
//   const model = getGeminiModel(apiKey);  ← no await needed
//   const result = await model.generateContent(prompt);
export const getGeminiModel = (apiKey) => {
  const genAI = new GoogleGenerativeAI(apiKey);

  const doGenerate = async (prompt, attemptNo = 0) => {
    const cached = getCached();
    const order = cached
      ? [cached, ...PREFERRED_MODELS.filter(m => m !== cached)]
      : PREFERRED_MODELS;

    let lastErr;

    for (const name of order) {
      try {
        const model = genAI.getGenerativeModel({ model: name });
        const result = await model.generateContent(prompt);
        setCache(name);
        return result;
      } catch (err) {
        lastErr = err;
        const msg = (err.message || '').toLowerCase();

        // Auth fail → abort immediately
        if (
          msg.includes('api key') || msg.includes('api_key_invalid') ||
          msg.includes('401') || msg.includes('403')
        ) {
          throw new Error('API anahtarı geçersiz. Profil ekranından kontrol edin.');
        }

        // Model not found / quota → try next model
        if (
          msg.includes('404') || msg.includes('not found') ||
          msg.includes('model_not_found') || msg.includes('invalid_argument')
        ) {
          continue;
        }

        // Rate limit → wait & retry whole list once
        if ((msg.includes('429') || msg.includes('quota')) && attemptNo < 1) {
          await new Promise(r => setTimeout(r, 2500));
          return doGenerate(prompt, 1);
        }

        // Network error → short wait, retry once
        if ((msg.includes('fetch') || msg.includes('network') || msg.includes('failed')) && attemptNo < 2) {
          await new Promise(r => setTimeout(r, 1200 * (attemptNo + 1)));
          return doGenerate(prompt, attemptNo + 1);
        }

        // Unknown → try next model anyway
        continue;
      }
    }

    // Last resort: discover model via API list
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || 'API anahtarı geçersiz.');

      const found = data.models?.find(
        m => m.name.includes('gemini') &&
             m.supportedGenerationMethods?.includes('generateContent')
      );
      if (found) {
        const discovered = found.name.replace('models/', '');
        setCache(discovered);
        const model = genAI.getGenerativeModel({ model: discovered });
        return model.generateContent(prompt);
      }
    } catch (e) {
      if (e.message?.includes('anahtarı')) throw e;
    }

    throw lastErr || new Error('Yapay zeka isteği başarısız. Lütfen tekrar deneyin.');
  };

  return { generateContent: doGenerate };
};

// Robust JSON extraction with multiple fallback strategies
export const extractJSON = (raw) => {
  // 1. Strip markdown code fences
  let text = raw.replace(/```(?:json)?\s*/gi, '').replace(/```/g, '').trim();

  // 2. Direct parse
  try { return JSON.parse(text); } catch {}

  // 3. Extract first {...}
  const obj = text.match(/\{[\s\S]*?\}/);
  if (obj) { try { return JSON.parse(obj[0]); } catch {} }

  // 4. Greedy object (handles nested braces)
  const greedyObj = text.match(/\{[\s\S]*\}/);
  if (greedyObj) { try { return JSON.parse(greedyObj[0]); } catch {} }

  // 5. Extract first [...]
  const arr = text.match(/\[[\s\S]*\]/);
  if (arr) { try { return JSON.parse(arr[0]); } catch {} }

  // 6. Fix common issues: trailing commas, single quotes
  const fixed = text
    .replace(/,\s*([}\]])/g, '$1')
    .replace(/'/g, '"');
  try { return JSON.parse(fixed); } catch {}

  throw new Error(`JSON parse başarısız. Yanıt: "${text.slice(0, 120)}"`);
};
