// Generates supabase/seed.sql from the default website content in site/assets/js/data.js
import fs from 'node:fs'; import { createRequire } from 'node:module'; import crypto from 'node:crypto';
const require = createRequire(import.meta.url);
require('../site/assets/js/data.js');
const D = globalThis.PGS_DATA, C = D.company;
const q = v => v == null || v === '' ? 'null' : "'" + String(v).replace(/'/g, "''") + "'";
const arr = a => "array[" + a.map(q).join(',') + "]::text[]";
const uid = s => { const h = crypto.createHash('sha1').update('pgs:' + s).digest('hex'); return `${h.slice(0,8)}-${h.slice(8,12)}-4${h.slice(13,16)}-a${h.slice(17,20)}-${h.slice(20,32)}`; };
let out = `-- PGS default content. Run once AFTER schema.sql (SQL Editor > New query > paste > Run). Safe to re-run.\n\n`;
out += `insert into public.company_info (id, name, tagline, phone_primary, phone_secondary, whatsapp_number, email, address, registration_no, tax_reference, established)
values (1, ${q(C.name)}, ${q(C.tagline)}, ${q(C.phone_primary)}, ${q(C.phone_secondary)}, ${q(C.whatsapp_number)}, ${q(C.email)}, ${q(C.address)}, ${q(C.registration_no)}, ${q(C.tax_reference)}, ${q(C.established)})
on conflict (id) do nothing;\n\n`;
out += `insert into public.services (slug, category, title, summary, description, icon, image_url, sort_order, is_published) values\n` +
  D.services.map(s => `  (${q(s.slug)}, ${q(s.category)}, ${q(s.title)}, ${q(s.summary)}, ${q(s.description)}, ${q(s.icon)}, ${q(s.image_url)}, ${s.sort_order}, true)`).join(',\n') +
  `\non conflict (slug) do nothing;\n\n`;
for (const p of D.projects) {
  const id = uid(p.id);
  out += `insert into public.projects (id, title, location, client_name, project_date, services, description, cover_image_url, sort_order, is_published)
values ('${id}', ${q(p.title)}, ${q(p.location)}, ${q(p.client_name)}, ${q(p.project_date)}, ${arr(p.services)}, ${q(p.description)}, ${q(p.cover_image_url)}, ${p.sort_order}, true)
on conflict (id) do nothing;\n`;
  p.images.forEach((im, i) => {
    out += `insert into public.project_images (id, project_id, image_url, caption, sort_order) values ('${uid(p.id + im.image_url)}', '${id}', ${q(im.image_url)}, ${q(im.caption)}, ${i + 1}) on conflict (id) do nothing;\n`;
  });
  out += '\n';
}
out += `-- Team: photographs of the two team members from the company banner are loaded as HIDDEN draft profiles.
-- Enter each person's verified name, position and details in Admin > Team, then tick "Published".
insert into public.team_members (id, name, position, photo_url, sort_order, is_published) values
  ('${uid('team1')}', 'Team member (name to be added)', 'Position to be added', '/assets/img/team/member-1.jpg', 1, false),
  ('${uid('team2')}', 'Team member (name to be added)', 'Position to be added', '/assets/img/team/member-2.jpg', 2, false)
on conflict (id) do nothing;\n`;
fs.writeFileSync(new URL('../supabase/seed.sql', import.meta.url), out);
console.log('seed.sql written', out.length, 'chars');
