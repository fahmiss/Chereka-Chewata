import { createClient } from 'npm:@supabase/supabase-js@2';

type Json = Record<string, unknown>;

const MAX_BODY = 32_000;
const MAX_MESSAGE = 2000;

const WELCOME =
  'Hi, this is Chereka Chewata support.\n\nSend feedback, a problem report, a game idea, or a privacy request in this chat. You can also use /feedback, /report, /suggest, or /contact. To ask us to delete your data, say so here and include the support ID from the Privacy Policy page if you have it.';

const PROMPTS: Record<string, string> = {
  feedback: 'Send your feedback as the next message.',
  report: 'Describe the problem as the next message.',
  suggest: 'Send your game or feature idea as the next message.',
  contact: 'Send your message and we will read it.',
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function adminClient() {
  const url = Deno.env.get('SUPABASE_URL');
  let secret = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const packed = Deno.env.get('SUPABASE_SECRET_KEYS');
  if (!secret && packed) {
    try {
      secret = JSON.parse(packed).default ?? '';
    } catch {
      secret = '';
    }
  }
  if (!url || !secret) throw new Error('missing-server-credentials');
  return createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
}

function asString(value: unknown, max = 200) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, max);
}

function asInt(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) ? Math.trunc(value) : null;
}

function parseCommand(text: string) {
  const match = text.match(/^\/([a-zA-Z0-9_]+)(?:@\w+)?(?:\s+([\s\S]+))?$/);
  if (!match) return { command: null as string | null, rest: text };
  return { command: match[1].toLowerCase(), rest: (match[2] ?? '').trim() };
}

async function configValue(key: string) {
  const fromEnv = Deno.env.get(key) ?? '';
  if (fromEnv) return fromEnv;
  const supabase = adminClient();
  const { data } = await supabase.from('telegram_bot_config').select('value').eq('key', key).maybeSingle();
  return typeof data?.value === 'string' ? data.value : '';
}

async function telegram(method: string, payload: Json) {
  const token = await configValue('TELEGRAM_BOT_TOKEN');
  if (!token) throw new Error('missing-bot-token');
  const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!response.ok) throw new Error(`telegram-${method}`);
}

async function reply(chatId: number, text: string) {
  await telegram('sendMessage', { chat_id: chatId, text });
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'method' }, 405);

  const expected = await configValue('TELEGRAM_WEBHOOK_SECRET');
  const got = req.headers.get('x-telegram-bot-api-secret-token') ?? '';
  if (!expected || got !== expected) return json({ error: 'unauthorized' }, 401);

  const raw = await req.text();
  if (raw.length > MAX_BODY) return json({ error: 'too-large' }, 413);

  let update: Json;
  try {
    update = JSON.parse(raw) as Json;
  } catch {
    return json({ error: 'invalid-json' }, 400);
  }

  const updateId = asInt(update.update_id);
  const message = update.message && typeof update.message === 'object' ? (update.message as Json) : null;
  if (updateId == null || !message) return json({ ok: true });

  const chat = message.chat && typeof message.chat === 'object' ? (message.chat as Json) : null;
  const from = message.from && typeof message.from === 'object' ? (message.from as Json) : null;
  const chatId = asInt(chat?.id);
  const text = asString(message.text, MAX_MESSAGE);
  if (chatId == null || !text) return json({ ok: true });
  if (from?.is_bot === true) return json({ ok: true });

  const { command, rest } = parseCommand(text);
  try {
    if (command === 'start' || command === 'help') {
      await reply(chatId, WELCOME).catch(() => undefined);
      return json({ ok: true });
    }

    if (command && PROMPTS[command] && !rest) {
      await reply(chatId, PROMPTS[command]).catch(() => undefined);
      return json({ ok: true });
    }

    const stored = rest || text;
    const supabase = adminClient();
    const { error } = await supabase.from('telegram_messages').upsert(
      {
        update_id: updateId,
        chat_id: chatId,
        telegram_user_id: asInt(from?.id),
        username: asString(from?.username, 64) ?? asString(chat?.username, 64),
        first_name: asString(from?.first_name, 80) ?? asString(chat?.first_name, 80),
        command: command && PROMPTS[command] ? command : null,
        message: stored.slice(0, MAX_MESSAGE),
      },
      { onConflict: 'update_id', ignoreDuplicates: true },
    );
    if (error) {
      await reply(chatId, 'Could not save that just now. Please try again in a moment.').catch(() => undefined);
      return json({ error: 'store' }, 500);
    }

    await reply(chatId, 'Thanks. Your message is in. We will read it.').catch(() => undefined);
    return json({ ok: true });
  } catch {
    return json({ error: 'bot' }, 500);
  }
});
