// Shared server-side AI handler: used by the Vercel function (api/ai.ts) and the
// Vite dev middleware. The API key never leaves the server.
import Anthropic from '@anthropic-ai/sdk';
import { AI_TASKS, TASK_CONFIG, systemPrompt, type AITask } from '../src/ai/prompts.js';

export interface AIEnv {
  ANTHROPIC_API_KEY?: string;
  AI_MODEL_FAST?: string;
  AI_MODEL_MAIN?: string;
}

export interface AIResponse { status: number; body: Record<string, unknown> }

const MAX_PAYLOAD = 8 * 1024;
const RATE_LIMIT = 60; // calls per key per hour
const TIMEOUT_MS = 12_000;
const buckets = new Map<string, { count: number; reset: number }>();

function rateLimited(key: string, now: number): boolean {
  const b = buckets.get(key);
  if (!b || b.reset < now) { buckets.set(key, { count: 1, reset: now + 3_600_000 }); return false; }
  b.count += 1;
  return b.count > RATE_LIMIT;
}

/** Text of the first text block, or '' (no SDK-shape guessing beyond the documented union). */
function textOf(msg: Anthropic.Message): string {
  for (const block of msg.content) if (block.type === 'text') return block.text;
  return '';
}

export async function handleAI(method: string, rawBody: string, clientKey: string, env: AIEnv, now = Date.now(), userKey?: string): Promise<AIResponse> {
  // A session-only key pasted by the user (local demos) is used only when the server has none. Never stored or logged.
  const apiKey = env.ANTHROPIC_API_KEY || (userKey && /^sk-ant-[\w-]{10,}$/.test(userKey) ? userKey : '');
  const available = !!apiKey;
  if (method === 'GET') return { status: 200, body: { available } };
  if (method !== 'POST') return { status: 405, body: { error: 'Method not allowed' } };
  if (rawBody.length > MAX_PAYLOAD) return { status: 413, body: { error: 'Payload too large' } };

  let parsed: { task?: string; payload?: Record<string, unknown> };
  try { parsed = JSON.parse(rawBody); } catch { return { status: 400, body: { error: 'Invalid JSON' } }; }
  const task = parsed.task as AITask;
  if (!AI_TASKS.includes(task) || typeof parsed.payload !== 'object' || parsed.payload === null) {
    return { status: 400, body: { error: 'Unknown task' } };
  }
  if (!available) return { status: 200, body: { available: false } };
  if (rateLimited(clientKey, now)) return { status: 429, body: { error: 'Rate limit reached for this session' } };

  const payload = parsed.payload;
  const vars = {
    name: String((payload as { name?: unknown }).name ?? ''),
    voice: String((payload as { voice?: unknown }).voice ?? ''),
  };
  const cfg = TASK_CONFIG[task];
  const model = cfg.tier === 'fast' ? env.AI_MODEL_FAST || 'claude-haiku-5-5' : env.AI_MODEL_MAIN || 'claude-sonnet-5-5';
  const retryNote = typeof (payload as { retry_error?: unknown }).retry_error === 'string'
    ? `\n\nYour previous answer was rejected: ${(payload as { retry_error: string }).retry_error}. Fix it and return valid JSON only.` : '';

  const client = new Anthropic({ apiKey, timeout: TIMEOUT_MS, maxRetries: 0 });
  // Short, structured outputs: thinking off (Haiku: disabled; Sonnet 5.5: between_tools) at low effort.
  const thinking = model.includes('haiku') ? { type: 'disabled' } : model.includes('sonnet-5-5') ? { type: 'between_tools' } : undefined;
  const request: Record<string, unknown> = {
    model,
    max_tokens: cfg.maxTokens,
    system: systemPrompt(task, vars),
    messages: [{ role: 'user', content: `Facts (JSON):\n${JSON.stringify(payload)}${retryNote}` }],
    output_config: { effort: 'low' },
  };
  if (thinking) request.thinking = thinking;

  try {
    let msg: Anthropic.Message;
    try {
      msg = await client.messages.create(request as unknown as Anthropic.MessageCreateParamsNonStreaming);
    } catch (err) {
      // Some models reject the thinking/effort settings: retry once with a plain request.
      if (err instanceof Anthropic.BadRequestError) {
        delete request.thinking; delete request.output_config;
        msg = await client.messages.create(request as unknown as Anthropic.MessageCreateParamsNonStreaming);
      } else throw err;
    }
    if (msg.stop_reason === 'refusal') return { status: 200, body: { available: true, error: 'refused' } };
    return { status: 200, body: { available: true, text: textOf(msg), model: msg.model } };
  } catch (err) {
    let reason = 'AI request failed';
    if (err instanceof Anthropic.AuthenticationError) reason = 'Invalid API key';
    else if (err instanceof Anthropic.RateLimitError) reason = 'Upstream rate limit';
    else if (err instanceof Anthropic.APIConnectionTimeoutError) reason = 'Timed out';
    else if (err instanceof Anthropic.APIError) reason = `Upstream error ${err.status ?? ''}`.trim();
    // Never log student text: only the error class.
    console.error(`[ai] ${task}: ${reason}`);
    return { status: 200, body: { available: true, error: reason } };
  }
}
