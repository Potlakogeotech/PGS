// Supabase Edge Function: emails the company when a new enquiry is saved.
// Triggered by a Supabase Database Webhook (table: enquiries, event: INSERT).
// Required secrets (Supabase > Edge Functions > Secrets):
//   RESEND_API_KEY   - API key from resend.com
//   NOTIFY_TO        - e.g. potlakogeotech@gmail.com
//   WEBHOOK_SECRET   - any long random string; also added as header "x-webhook-secret" on the webhook
//   NOTIFY_FROM      - optional, defaults to "PGS Website <onboarding@resend.dev>"
//   ADMIN_URL        - optional, e.g. https://potlakogeotech.vercel.app/admin/

const esc = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  const secret = Deno.env.get('WEBHOOK_SECRET');
  if (!secret || req.headers.get('x-webhook-secret') !== secret) return new Response('Unauthorised', { status: 401 });

  let payload: { type?: string; table?: string; record?: Record<string, unknown> };
  try { payload = await req.json(); } catch { return new Response('Bad request', { status: 400 }); }
  if (payload.type !== 'INSERT' || payload.table !== 'enquiries' || !payload.record) return new Response('Ignored', { status: 200 });

  const r = payload.record;
  const ref = 'PGS-' + String(r.id).slice(0, 8).toUpperCase();
  const isQuote = r.type === 'quote';
  const rows: [string, unknown][] = [
    ['Reference', ref], ['Type', isQuote ? 'Quotation request' : 'Contact message'], ['Name', r.full_name], ['Company', r.company_name],
    ['Email', r.email], ['Phone', r.phone], ['Service', r.service], ['Location', r.location], ['Subject', r.subject],
    ['Attachment', r.attachment_name ? `${r.attachment_name} (open it in the admin dashboard)` : null],
  ];
  const adminUrl = Deno.env.get('ADMIN_URL') ?? '';
  const html = `<div style="font-family:Arial,sans-serif;max-width:640px">
    <h2 style="color:#0B2A5B">New ${isQuote ? 'quotation request' : 'website enquiry'}</h2>
    <table style="border-collapse:collapse;width:100%">${rows.filter(([, v]) => v).map(([k, v]) =>
      `<tr><td style="padding:6px 10px;border-bottom:1px solid #eee;color:#555;width:140px">${esc(k)}</td><td style="padding:6px 10px;border-bottom:1px solid #eee">${esc(v)}</td></tr>`).join('')}</table>
    <h3 style="color:#0B2A5B">${isQuote ? 'Project description' : 'Message'}</h3>
    <p style="white-space:pre-wrap">${esc(r.message)}</p>
    ${adminUrl ? `<p><a href="${esc(adminUrl)}">Open the admin dashboard</a></p>` : ''}</div>`;

  const key = Deno.env.get('RESEND_API_KEY'), to = Deno.env.get('NOTIFY_TO');
  if (!key || !to) return new Response('Email not configured', { status: 500 });

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: Deno.env.get('NOTIFY_FROM') ?? 'PGS Website <onboarding@resend.dev>',
      to: [to], reply_to: String(r.email),
      subject: `${isQuote ? 'Quote request' : 'Website enquiry'} ${ref}: ${r.full_name}`, html,
    }),
  });
  if (!res.ok) { console.error('Resend error', res.status, await res.text()); return new Response('Email failed', { status: 502 }); }
  return new Response('Sent', { status: 200 });
});
