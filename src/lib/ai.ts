// AI provider abstraction — calls provider APIs using locally-stored keys
// Optimized: timeout + retry, fallback chain, response caching, request dedup, smart auto-select

const STORAGE_PREFIX = 'gragazin-apikey-';

function getKey(providerId: string): string | null {
  return localStorage.getItem(STORAGE_PREFIX + providerId) || null;
}

export interface AIProvider {
  id: string;
  name: string;
  models: { id: string; label: string }[];
}

// ─── Config ───
const REQUEST_TIMEOUT_MS = 15000;  // 15s timeout per attempt
const MAX_RETRIES = 1;             // 1 automatic retry
const CACHE_LIMIT = 40;            // max cached responses
const CACHE_TTL_MS = 10 * 60_000;  // 10 min TTL

// ─── OpenAI-compatible endpoint map ───
const ENDPOINTS: Record<string, string> = {
  openai: 'https://api.openai.com/v1/chat/completions',
  groq: 'https://api.groq.com/openai/v1/chat/completions',
  mistral: 'https://api.mistral.ai/v1/chat/completions',
  fireworks: 'https://api.fireworks.ai/inference/v1/chat/completions',
  together: 'https://api.together.xyz/v1/chat/completions',
  xai: 'https://api.x.ai/v1/chat/completions',
  deepseek: 'https://api.deepseek.com/chat/completions',
  cerebras: 'https://api.cerebras.ai/v1/chat/completions',
  openrouter: 'https://openrouter.ai/api/v1/chat/completions',
  nvidia: 'https://integrate.api.nvidia.com/v1/chat/completions',
  sambanova: 'https://api.sambanova.ai/v1/chat/completions',
  github: 'https://models.inference.ai.azure.com/chat/completions',
};

const PROVIDER_MODELS: Record<string, { id: string; label: string }[]> = {
  openai: [
    { id: 'gpt-4o-mini', label: 'GPT-4o Mini' },
    { id: 'gpt-4o', label: 'GPT-4o' },
    { id: 'gpt-4.1-mini', label: 'GPT-4.1 Mini' },
    { id: 'gpt-4.1-nano', label: 'GPT-4.1 Nano' },
  ],
  groq: [
    { id: 'llama-3.3-70b-versatile', label: 'Llama 3.3 70B' },
    { id: 'llama-3.1-8b-instant', label: 'Llama 3.1 8B' },
    { id: 'gemma2-9b-it', label: 'Gemma 2 9B' },
    { id: 'mixtral-8x7b-32768', label: 'Mixtral 8x7B' },
  ],
  gemini: [
    { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash (Recommended)' },
    { id: 'gemini-2.5-flash-lite', label: 'Gemini 2.5 Flash-Lite (Fast)' },
    { id: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash' },
    { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro' },
  ],
  mistral: [
    { id: 'mistral-small-latest', label: 'Mistral Small' },
    { id: 'mistral-large-latest', label: 'Mistral Large' },
    { id: 'open-mistral-nemo', label: 'Mistral Nemo' },
  ],
  deepseek: [
    { id: 'deepseek-chat', label: 'DeepSeek Chat' },
    { id: 'deepseek-reasoner', label: 'DeepSeek Reasoner' },
  ],
  xai: [
    { id: 'grok-3-mini', label: 'Grok 3 Mini' },
    { id: 'grok-2', label: 'Grok 2' },
  ],
  openrouter: [
    { id: 'meta-llama/llama-3.3-70b-instruct:free', label: 'Llama 3.3 70B (Free)' },
    { id: 'qwen/qwen-2.5-72b-instruct:free', label: 'Qwen 2.5 72B (Free)' },
    { id: 'google/gemma-2-9b-it:free', label: 'Gemma 2 9B (Free)' },
    { id: 'mistralai/mistral-7b-instruct:free', label: 'Mistral 7B (Free)' },
  ],
  cerebras: [
    { id: 'llama-3.3-70b', label: 'Llama 3.3 70B' },
    { id: 'llama-3.1-8b', label: 'Llama 3.1 8B' },
  ],
  fireworks: [
    { id: 'accounts/fireworks/models/llama-v3p1-70b-instruct', label: 'Llama 3.1 70B' },
    { id: 'accounts/fireworks/models/mixtral-8x7b-instruct', label: 'Mixtral 8x7B' },
  ],
  together: [
    { id: 'meta-llama/Meta-Llama-3.1-70B-Instruct-Turbo', label: 'Llama 3.1 70B' },
    { id: 'mistralai/Mixtral-8x7B-Instruct-v0.1', label: 'Mixtral 8x7B' },
  ],
  nvidia: [
    { id: 'meta/llama-3.1-70b-instruct', label: 'Llama 3.1 70B' },
    { id: 'mistralai/mixtral-8x7b-instruct-v0.1', label: 'Mixtral 8x7B' },
  ],
  sambanova: [
    { id: 'Meta-Llama-3.3-70B-Instruct', label: 'Llama 3.3 70B' },
    { id: 'Meta-Llama-3.1-8B-Instruct', label: 'Llama 3.1 8B' },
  ],
  github: [
    { id: 'gpt-4o-mini', label: 'GPT-4o Mini' },
    { id: 'gpt-4o', label: 'GPT-4o' },
  ],
  anthropic: [
    { id: 'claude-sonnet-4-20250514', label: 'Claude Sonnet 4' },
    { id: 'claude-3-5-haiku-20241022', label: 'Claude 3.5 Haiku' },
  ],
  cohere: [
    { id: 'command-r-plus', label: 'Command R+' },
    { id: 'command-r', label: 'Command R' },
  ],
  huggingface: [
    { id: 'mistralai/Mistral-7B-Instruct-v0.3', label: 'Mistral 7B' },
    { id: 'meta-llama/Llama-3.1-8B-Instruct', label: 'Llama 3.1 8B' },
  ],
};

const PROVIDER_NAMES: Record<string, string> = {
  openai: 'OpenAI', groq: 'Groq', gemini: 'Google Gemini', mistral: 'Mistral',
  deepseek: 'DeepSeek', xai: 'xAI (Grok)', openrouter: 'OpenRouter',
  cerebras: 'Cerebras', fireworks: 'Fireworks', together: 'Together',
  nvidia: 'NVIDIA NIM', sambanova: 'SambaNova', github: 'GitHub Models',
  anthropic: 'Anthropic', cohere: 'Cohere', huggingface: 'Hugging Face',
};

// Priority order: free & fast providers first
const PROVIDER_PRIORITY: string[] = [
  'groq', 'cerebras', 'sambanova', 'gemini', 'mistral', 'deepseek',
  'openrouter', 'nvidia', 'huggingface', 'cohere', 'github',
  'fireworks', 'xai', 'openai', 'anthropic', 'together',
];

export function getAvailableProviders(): AIProvider[] {
  const providers: AIProvider[] = [];
  // Return in priority order (fast/free first)
  for (const id of PROVIDER_PRIORITY) {
    const models = PROVIDER_MODELS[id];
    if (models && getKey(id)) {
      providers.push({ id, name: PROVIDER_NAMES[id] || id, models });
    }
  }
  // Include any providers not in the priority list
  for (const [id, models] of Object.entries(PROVIDER_MODELS)) {
    if (!PROVIDER_PRIORITY.includes(id) && getKey(id)) {
      providers.push({ id, name: PROVIDER_NAMES[id] || id, models });
    }
  }
  return providers;
}

// ─── Response cache ───
interface CacheEntry { result: string; ts: number; }
const responseCache = new Map<string, CacheEntry>();

function cacheKey(providerId: string, modelId: string, prompt: string): string {
  let h = 5381;
  const s = `${providerId}:${modelId}:${prompt}`;
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
  return h.toString(36);
}

function getCached(key: string): string | null {
  const entry = responseCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.ts > CACHE_TTL_MS) { responseCache.delete(key); return null; }
  return entry.result;
}

function setCache(key: string, result: string) {
  if (responseCache.size >= CACHE_LIMIT) {
    // Evict oldest
    let oldest = '';
    let oldestTs = Infinity;
    for (const [k, v] of responseCache) {
      if (v.ts < oldestTs) { oldest = k; oldestTs = v.ts; }
    }
    if (oldest) responseCache.delete(oldest);
  }
  responseCache.set(key, { result, ts: Date.now() });
}

// ─── Request deduplication ───
const inflightRequests = new Map<string, Promise<string>>();

// ─── Provider health tracking ───
// Track recent failures to avoid hammering broken providers
const providerFailures = new Map<string, { count: number; lastFail: number }>();
const FAILURE_COOLDOWN_MS = 60_000; // 1 min cooldown after 2+ failures
const FAILURE_THRESHOLD = 2;

function markProviderFailure(providerId: string) {
  const f = providerFailures.get(providerId) || { count: 0, lastFail: 0 };
  f.count++;
  f.lastFail = Date.now();
  providerFailures.set(providerId, f);
}

function markProviderSuccess(providerId: string) {
  providerFailures.delete(providerId);
}

function isProviderHealthy(providerId: string): boolean {
  const f = providerFailures.get(providerId);
  if (!f) return true;
  if (f.count < FAILURE_THRESHOLD) return true;
  // Allow retry after cooldown
  if (Date.now() - f.lastFail > FAILURE_COOLDOWN_MS) {
    providerFailures.delete(providerId);
    return true;
  }
  return false;
}

// ─── Fetch with timeout + retry ───
async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  signal: AbortSignal,
): Promise<Response> {
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const timeoutCtrl = new AbortController();
    const timeoutId = setTimeout(() => timeoutCtrl.abort(), REQUEST_TIMEOUT_MS);
    const onParentAbort = () => timeoutCtrl.abort();
    signal.addEventListener('abort', onParentAbort, { once: true });

    try {
      const res = await fetch(url, { ...init, signal: timeoutCtrl.signal });
      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        // Don't retry on auth errors (401/403) — key is wrong
        if (res.status === 401 || res.status === 403) {
          throw new Error(`Auth error (${res.status}): Invalid API key. ${errText.slice(0, 150)}`);
        }
        // Don't retry on rate limit if last attempt
        if (res.status === 429 && attempt >= MAX_RETRIES) {
          throw new Error(`Rate limited (429). Try again in a moment.`);
        }
        throw new Error(`API error (${res.status}): ${errText.slice(0, 200)}`);
      }
      return res;
    } catch (err: unknown) {
      if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
      // Don't retry auth errors
      if (err instanceof Error && err.message.startsWith('Auth error')) throw err;
      if (attempt >= MAX_RETRIES) throw err;
      // Brief backoff before retry
      await new Promise(r => setTimeout(r, 600 + attempt * 400));
    } finally {
      clearTimeout(timeoutId);
      signal.removeEventListener('abort', onParentAbort);
    }
  }
  throw new Error('Unreachable');
}

// ─── Provider call functions ───

async function callGemini(modelId: string, prompt: string, signal: AbortSignal): Promise<string> {
  const key = getKey('gemini');
  if (!key) throw new Error('No Gemini API key stored. Please enter your API key.');
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent`;
  const res = await fetchWithTimeout(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.6,
      },
    }),
  }, signal);
  const data = await res.json();
  if (data.error) {
    throw new Error(data.error.message || `Gemini Error (${data.error.code || 'UNKNOWN'})`);
  }
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    if (data.candidates?.[0]?.finishReason && data.candidates[0].finishReason !== 'STOP') {
      throw new Error(`Gemini response stopped: ${data.candidates[0].finishReason}`);
    }
    throw new Error('Gemini returned an empty response.');
  }
  return text;
}

async function callAnthropic(modelId: string, prompt: string, signal: AbortSignal): Promise<string> {
  const key = getKey('anthropic');
  if (!key) throw new Error('No Anthropic API key');
  const res = await fetchWithTimeout('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': key,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({ model: modelId, max_tokens: 4096, messages: [{ role: 'user', content: prompt }] }),
  }, signal);
  const data = await res.json();
  return data.content?.[0]?.text || '';
}

async function callCohere(modelId: string, prompt: string, signal: AbortSignal): Promise<string> {
  const key = getKey('cohere');
  if (!key) throw new Error('No Cohere API key');
  const res = await fetchWithTimeout('https://api.cohere.ai/v2/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({ model: modelId, messages: [{ role: 'user', content: prompt }] }),
  }, signal);
  const data = await res.json();
  return data.message?.content?.[0]?.text || '';
}

async function callHuggingFace(modelId: string, prompt: string, signal: AbortSignal): Promise<string> {
  const key = getKey('huggingface');
  if (!key) throw new Error('No HuggingFace API key');
  const res = await fetchWithTimeout(`https://api-inference.huggingface.co/models/${modelId}/v1/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({ model: modelId, messages: [{ role: 'user', content: prompt }], max_tokens: 4096 }),
  }, signal);
  const data = await res.json();
  return data.choices?.[0]?.message?.content || '';
}

async function callOpenAICompat(providerId: string, modelId: string, prompt: string, signal: AbortSignal): Promise<string> {
  const key = getKey(providerId);
  if (!key) throw new Error(`No ${providerId} API key`);
  const endpoint = ENDPOINTS[providerId];
  if (!endpoint) throw new Error(`Unknown provider: ${providerId}`);

  const res = await fetchWithTimeout(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({ model: modelId, messages: [{ role: 'user', content: prompt }], max_tokens: 4096 }),
  }, signal);
  const data = await res.json();
  return data.choices?.[0]?.message?.content || '';
}

// ─── Core call dispatcher ───
async function callProvider(providerId: string, modelId: string, prompt: string, signal: AbortSignal): Promise<string> {
  if (providerId === 'gemini') return callGemini(modelId, prompt, signal);
  if (providerId === 'anthropic') return callAnthropic(modelId, prompt, signal);
  if (providerId === 'cohere') return callCohere(modelId, prompt, signal);
  if (providerId === 'huggingface') return callHuggingFace(modelId, prompt, signal);
  return callOpenAICompat(providerId, modelId, prompt, signal);
}

// ─── Prompt building ───
export interface ParaphraseRequest {
  text: string;
  preset: string;
  providerId: string;
  modelId: string;
  targetLang?: string;
  customInstruction?: string;
  signal?: AbortSignal;
  /** If true, auto-fallback to other providers on failure */
  autoFallback?: boolean;
}

const PRESET_PROMPTS: Record<string, string> = {
  improve: 'Improve the writing quality, clarity, and flow of the following text while strictly preserving its core meaning. Return only the revised text with no introductory phrases or explanations.',
  rephrase: 'Rephrase the following text using fresh vocabulary and elegant sentence structures while keeping the exact same meaning. Return only the revised text.',
  shorten: 'Make the following text significantly more concise, direct, and compact while keeping all essential points. Return only the shortened text.',
  expand: 'Expand the following text with greater detail, depth, and articulate phrasing while keeping the same tone and topic. Return only the expanded text.',
  professional: 'Rewrite the following text in an authoritative, professional, and courteous tone suitable for business or formal communication. Return only the rewritten text.',
  casual: 'Rewrite the following text in a warm, relaxed, friendly, and natural conversational tone. Return only the rewritten text.',
  academic: 'Rewrite the following text in a scholarly, rigorous, and precise academic tone. Return only the rewritten text.',
  grammar: 'Correct all spelling, grammar, punctuation, and typographical issues with minimal alteration to vocabulary and style. Return only the corrected text.',
  summarize: 'Provide a concise, high-impact summary of the main points of the text. Return only the summary.',
  translate: 'Translate the following text to TARGET_LANG accurately and idiomatically. Return only the translation.',
};

function cleanOutput(raw: string): string {
  let cleaned = raw.trim();
  // Strip code fences if model returned ``` or ```markdown
  if (cleaned.startsWith('```') && cleaned.endsWith('```')) {
    cleaned = cleaned.replace(/^```[a-zA-Z]*\n?/, '').replace(/\n?```$/, '').trim();
  }
  // Strip enclosing quotes only when wrapping the whole response cleanly
  if (
    (cleaned.startsWith('"') && cleaned.endsWith('"') && cleaned.indexOf('"', 1) === cleaned.length - 1) ||
    (cleaned.startsWith('«') && cleaned.endsWith('»') && cleaned.indexOf('»', 1) === cleaned.length - 1)
  ) {
    cleaned = cleaned.slice(1, -1).trim();
  }
  return cleaned;
}

function buildPrompt(preset: string, text: string, targetLang?: string, customInstruction?: string): string {
  let instruction = PRESET_PROMPTS[preset] || PRESET_PROMPTS.improve;
  if (preset === 'translate' && targetLang) {
    const langNames: Record<string, string> = {
      en: 'English', el: 'Greek', de: 'German', fr: 'French', es: 'Spanish',
      it: 'Italian', pt: 'Portuguese', nl: 'Dutch', ru: 'Russian', zh: 'Chinese',
      ja: 'Japanese', ko: 'Korean', ar: 'Arabic', tr: 'Turkish', pl: 'Polish',
      sv: 'Swedish', da: 'Danish', no: 'Norwegian', fi: 'Finnish', cs: 'Czech',
    };
    instruction = instruction.replace('TARGET_LANG', langNames[targetLang] || targetLang);
  }

  if (customInstruction && customInstruction.trim()) {
    instruction += `\nAdditional specific user requirement: ${customInstruction.trim()}`;
  }

  return `${instruction}
Guidelines:
- Match the primary language of the input text (unless translating). If the text is Greek, write in polished modern Greek with accurate tonic accents. If English, write in natural, fluent English.
- Output ONLY the revised text. Do NOT add conversational banter, bullet intros (like "Here is the rewritten text:"), or closing notes.

Text:
${text}`;
}

// ─── Main paraphrase function (with cache, dedup, fallback) ───
export async function paraphrase(req: ParaphraseRequest): Promise<string> {
  const prompt = buildPrompt(req.preset, req.text, req.targetLang, req.customInstruction);
  const signal = req.signal || new AbortController().signal;
  const autoFallback = req.autoFallback !== false; // default true

  // 1. Check response cache
  const ck = cacheKey(req.providerId, req.modelId, prompt);
  const cached = getCached(ck);
  if (cached) return cached;

  // 2. Deduplicate: if identical request is in-flight, await it
  const dedupKey = ck;
  const inflight = inflightRequests.get(dedupKey);
  if (inflight) return inflight;

  // 3. Build the actual request promise
  const doRequest = async (): Promise<string> => {
    // Try primary provider
    try {
      const rawResult = await callProvider(req.providerId, req.modelId, prompt, signal);
      const result = cleanOutput(rawResult);
      markProviderSuccess(req.providerId);
      setCache(ck, result);
      return result;
    } catch (primaryErr: unknown) {
      if (signal.aborted) throw primaryErr;
      // Auth errors = don't fallback, user needs to fix key
      if (primaryErr instanceof Error && primaryErr.message.startsWith('Auth error')) throw primaryErr;

      markProviderFailure(req.providerId);

      // 4. Auto-fallback: try other available providers
      if (autoFallback) {
        const available = getAvailableProviders().filter(
          p => p.id !== req.providerId && isProviderHealthy(p.id)
        );
        for (const fallbackProvider of available) {
          if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
          const fallbackModel = fallbackProvider.models[0]?.id;
          if (!fallbackModel) continue;
          try {
            const rawFb = await callProvider(fallbackProvider.id, fallbackModel, prompt, signal);
            const result = cleanOutput(rawFb);
            markProviderSuccess(fallbackProvider.id);
            // Cache under fallback key
            const fbCk = cacheKey(fallbackProvider.id, fallbackModel, prompt);
            setCache(fbCk, result);
            setCache(ck, result); // Also cache under original key
            return result;
          } catch (fbErr: unknown) {
            if (signal.aborted) throw fbErr;
            markProviderFailure(fallbackProvider.id);
            continue; // Try next
          }
        }
      }

      // All providers failed
      throw primaryErr;
    }
  };

  const promise = doRequest().finally(() => {
    inflightRequests.delete(dedupKey);
  });
  inflightRequests.set(dedupKey, promise);

  return promise;
}

/** Quick key validation — sends a tiny request to check if the key works */
export async function validateKey(providerId: string): Promise<{ valid: boolean; error?: string }> {
  const key = getKey(providerId);
  if (!key) return { valid: false, error: 'No key stored' };

  const ctrl = new AbortController();
  const timeout = setTimeout(() => ctrl.abort(), 8000);

  try {
    const testPrompt = 'Reply with exactly: OK';
    const models = PROVIDER_MODELS[providerId];
    const modelId = models?.[0]?.id;
    if (!modelId) return { valid: false, error: 'No models available' };

    await callProvider(providerId, modelId, testPrompt, ctrl.signal);
    markProviderSuccess(providerId);
    return { valid: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return { valid: false, error: msg };
  } finally {
    clearTimeout(timeout);
  }
}

/** Clear the response cache */
export function clearAICache() {
  responseCache.clear();
  inflightRequests.clear();
}

export function getStoredApiKey(providerId: string): string | null {
  return getKey(providerId);
}

export function setStoredApiKey(providerId: string, key: string): void {
  const k = key.trim();
  if (k) {
    localStorage.setItem(STORAGE_PREFIX + providerId, k);
  } else {
    localStorage.removeItem(STORAGE_PREFIX + providerId);
  }
}

/** Briefly explain a spelling/grammar issue using Gemini (preferred) or any saved AI provider */
export async function explainIssueWithAI(
  issueMessage: string,
  word: string,
  context?: string,
  signal?: AbortSignal,
): Promise<string> {
  const providers = getAvailableProviders();
  if (providers.length === 0) {
    throw new Error('NO_API_KEY');
  }
  const preferred = providers.find(p => p.id === 'gemini') || providers[0];
  const modelId = preferred.models[0]?.id;
  if (!modelId) throw new Error('NO_MODEL');

  const isGreek = /[\u0370-\u03FF\u1F00-\u1FFF]/.test(`${word} ${context || ''}`);
  const prompt = isGreek
    ? `Εξήγησε σύντομα (1-2 προτάσεις στα Ελληνικά) το ορθογραφικό ή γραμματικό ζήτημα για τη λέξη «${word}» (${issueMessage}).${context ? ` Συμφραζόμενα: «${context}»` : ''}`
    : `Explain briefly (1-2 sentences) the spelling/grammar issue for "${word}" (${issueMessage}).${context ? ` Context: "${context}"` : ''}`;

  const ck = cacheKey(preferred.id, modelId, prompt);
  const cached = getCached(ck);
  if (cached) return cached;

  const ctrlSignal = signal || new AbortController().signal;
  try {
    const raw = await callProvider(preferred.id, modelId, prompt, ctrlSignal);
    const cleaned = cleanOutput(raw);
    markProviderSuccess(preferred.id);
    setCache(ck, cleaned);
    return cleaned;
  } catch (err) {
    // Fallback to next available provider
    for (const fb of providers) {
      if (fb.id === preferred.id || !isProviderHealthy(fb.id)) continue;
      const fbModel = fb.models[0]?.id;
      if (!fbModel) continue;
      try {
        const rawFb = await callProvider(fb.id, fbModel, prompt, ctrlSignal);
        const cleaned = cleanOutput(rawFb);
        markProviderSuccess(fb.id);
        setCache(ck, cleaned);
        return cleaned;
      } catch {
        markProviderFailure(fb.id);
      }
    }
    throw err;
  }
}
