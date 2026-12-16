import type { APIRoute } from 'astro';

export const prerender = false;

/**
 * نموذج التواصل بلا خدمة مدفوعة:
 * - Cloudflare Email Routing (مجاني) عبر ربط `SEND_EMAIL` يرسل الرسالة إلى بريدك المُتحقَّق منه.
 * - Cloudflare Turnstile (مجاني) اختياري ضد الرسائل المزعجة، مع حقل مصيدة (honeypot) دائماً.
 * إن لم يُضبط الربط بعد، يعيد 503 ويقترح الواجهة البريد المباشر.
 */

type Env = {
  SEND_EMAIL?: { send(message: unknown): Promise<void> };
  CONTACT_TO_EMAIL?: string;
  CONTACT_FROM_EMAIL?: string;
  TURNSTILE_SECRET_KEY?: string;
  CONTACT_LIMITER?: { limit(o: { key: string }): Promise<{ success: boolean }> };
};

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

const EMAIL_RE = /^[^\s@<>"']{1,64}@[^\s@<>"']{1,190}\.[a-z]{2,24}$/i;
const clean = (v: FormDataEntryValue | null, max: number) => String(v ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max);
const b64 = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s)));
const header = (s: string) => `=?UTF-8?B?${b64(s.replace(/[\r\n]+/g, ' '))}?=`;

async function loadEnv(): Promise<Env> {
  try {
    const mod: any = await import(/* @vite-ignore */ 'cloudflare:workers');
    return (mod.env ?? {}) as Env;
  } catch {
    return {};
  }
}

export const POST: APIRoute = async ({ request, redirect }) => {
  const wantsJson = (request.headers.get('accept') ?? '').includes('application/json');
  const reply = (status: number, ok: boolean, message: string) =>
    wantsJson ? json(status, { ok, message }) : redirect(`/?contact=${ok ? 'sent' : 'error'}#contact`, 303);

  // نفس المصدر فقط
  const origin = request.headers.get('origin');
  if (origin && new URL(origin).host !== new URL(request.url).host) return reply(403, false, 'طلب غير مسموح.');

  const len = Number(request.headers.get('content-length') ?? 0);
  if (len > 20_000) return reply(413, false, 'الرسالة أطول من المسموح.');

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return reply(400, false, 'تعذّر قراءة النموذج.');
  }

  if (clean(form.get('company'), 100)) return reply(200, true, 'وصلت رسالتك، شكراً لك.'); // مصيدة: نتظاهر بالنجاح

  const name = clean(form.get('name'), 80);
  const email = clean(form.get('email'), 120);
  const message = clean(form.get('message'), 3000);
  if (name.length < 2 || !EMAIL_RE.test(email) || message.length < 10) {
    return reply(422, false, 'تحقّق من الاسم والبريد، واكتب رسالة من عشرة أحرف على الأقل.');
  }

  const env = await loadEnv();

  if (env.CONTACT_LIMITER) {
    const ip = request.headers.get('cf-connecting-ip') ?? 'unknown';
    const { success } = await env.CONTACT_LIMITER.limit({ key: `contact:${ip}` }).catch(() => ({ success: true }));
    if (!success) return reply(429, false, 'أرسلت رسائل كثيرة خلال وقت قصير. انتظر دقيقة ثم أعد المحاولة.');
  }

  if (env.TURNSTILE_SECRET_KEY) {
    const token = clean(form.get('cf-turnstile-response'), 2048);
    const body = new FormData();
    body.append('secret', env.TURNSTILE_SECRET_KEY);
    body.append('response', token);
    const ip = request.headers.get('cf-connecting-ip');
    if (ip) body.append('remoteip', ip);
    const v = (await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body }).then((r) => r.json()).catch(() => ({ success: false }))) as { success?: boolean };
    if (!v.success) return reply(400, false, 'تعذّر التحقق من أنك لست برنامجاً آلياً. أعد المحاولة.');
  }

  if (!env.SEND_EMAIL || !env.CONTACT_TO_EMAIL || !env.CONTACT_FROM_EMAIL) {
    return reply(503, false, 'النموذج غير مفعّل بعد. راسلني على البريد الظاهر أعلاه.');
  }

  const raw = [
    `From: ${header('نموذج الموقع')} <${env.CONTACT_FROM_EMAIL}>`,
    `To: <${env.CONTACT_TO_EMAIL}>`,
    `Reply-To: ${header(name)} <${email}>`,
    `Subject: ${header(`رسالة جديدة من ${name}`)}`,
    `Message-ID: <${crypto.randomUUID()}@${env.CONTACT_FROM_EMAIL.split('@')[1]}>`,
    `Date: ${new Date().toUTCString()}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    b64(`الاسم: ${name}\nالبريد: ${email}\n\n${message}`).replace(/.{76}/g, '$&\r\n'),
  ].join('\r\n');

  try {
    const { EmailMessage } = (await import(/* @vite-ignore */ 'cloudflare:email')) as any;
    await env.SEND_EMAIL.send(new EmailMessage(env.CONTACT_FROM_EMAIL, env.CONTACT_TO_EMAIL, raw));
  } catch {
    return reply(502, false, 'تعذّر الإرسال الآن. راسلني على البريد مباشرة.');
  }
  return reply(200, true, 'وصلت رسالتك، شكراً لك. سأرد قريباً.');
};

export const ALL: APIRoute = () => json(405, { ok: false, message: 'Method not allowed' });
