/* PGS administration dashboard. Security is enforced server-side by Supabase Auth + Row Level Security. */
(function () {
  'use strict';
  var CFG = window.PGS_CONFIG || {}, R = window.PGS_RENDER, esc = R.esc;
  var SUPABASE_CDN = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
  var app = document.getElementById('admin-app');
  var STATUSES = [['new', 'New'], ['in_progress', 'In progress'], ['quoted', 'Quoted'], ['closed', 'Closed'], ['spam', 'Spam']];
  var ICONS = ['layers', 'ruler', 'flask', 'clipboard', 'flow', 'map', 'wave', 'pin', 'drill', 'gauge', 'sparkle', 'refresh', 'pipe', 'pump', 'swap', 'drop', 'check', 'search'];
  var IMG_TYPES = ['image/jpeg', 'image/png', 'image/webp'], IMG_MAX = 5 * 1024 * 1024;
  var S = { db: null, user: null, role: null, tab: null, enquiries: [], projects: [], images: [], services: [], team: [], company: null, filter: { q: '', type: '', status: '' } };

  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function toast(msg, err) {
    var t = document.createElement('div'); t.className = 'toast' + (err ? ' err' : ''); t.setAttribute('role', err ? 'alert' : 'status'); t.textContent = msg;
    document.body.appendChild(t); setTimeout(function () { t.remove(); }, err ? 6000 : 3000);
  }
  function fail(r, what) { if (r && r.error) { toast((what || 'Action') + ' failed: ' + r.error.message, true); return true; } return false; }
  function fmtDT(d) { var x = new Date(d); return isNaN(x) ? '' : x.toLocaleString('en-ZA', { year: 'numeric', month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' }); }
  function slugify(t) { return String(t).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'item'; }
  function safeName(n) { return n.toLowerCase().replace(/[^a-z0-9.\-_]+/g, '-').replace(/-+/g, '-').slice(-60); }
  function loadScript(src) { return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { rej(new Error('Could not load the Supabase library.')); }; document.head.appendChild(s); }); }
  function isAdmin() { return S.role === 'admin'; }

  /* ---------- Boot ---------- */
  if (!CFG.supabaseUrl || !CFG.supabaseAnonKey) {
    app.innerHTML = '<div class="adm-login"><div class="form-card"><img src="/assets/img/brand/pgs-logo.png" alt="PGS"><h1 style="font-size:1.4rem">Database not connected</h1><p>The administration dashboard needs a Supabase project. Follow <strong>Step 2</strong> in <code>README.md</code> and paste your Project URL and anon key into <code>assets/js/config.js</code>.</p><p><a class="btn btn-primary btn-sm" href="/">Back to website</a></p></div></div>';
    return;
  }
  (window.supabase ? Promise.resolve() : loadScript(SUPABASE_CDN)).then(function () {
    S.db = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, { auth: { persistSession: true, autoRefreshToken: true } });
    return S.db.auth.getSession();
  }).then(function (r) {
    if (r.data && r.data.session) return afterLogin(r.data.session.user);
    loginView();
  }).catch(function (e) { app.innerHTML = '<div class="adm-login"><div class="alert alert-err">' + esc(e.message) + '</div></div>'; });

  function loginView(msg) {
    app.innerHTML = '<div class="adm-login"><div class="form-card"><img src="/assets/img/brand/pgs-logo.png" alt="Potlako Geotechnical Solutions">' +
      '<h1 style="font-size:1.35rem;text-align:center">Staff login</h1><div id="login-msg" role="alert">' + (msg ? '<div class="alert alert-err">' + esc(msg) + '</div>' : '') + '</div>' +
      '<form id="login-form" novalidate><div class="field"><label for="l-email">Email</label><input id="l-email" type="email" autocomplete="username" required></div>' +
      '<div class="field" style="margin-top:14px"><label for="l-pass">Password</label><input id="l-pass" type="password" autocomplete="current-password" required minlength="8"></div>' +
      '<button class="btn btn-primary" type="submit" style="width:100%;margin-top:20px">Log in</button></form>' +
      '<p class="center" style="margin-top:16px"><a href="/">&larr; Back to website</a></p></div></div>';
    $('#login-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var email = $('#l-email').value.trim(), pw = $('#l-pass').value, btn = $('#login-form button');
      if (!email || !pw) { $('#login-msg').innerHTML = '<div class="alert alert-err">Enter your email and password.</div>'; return; }
      btn.disabled = true; btn.textContent = 'Logging in…';
      S.db.auth.signInWithPassword({ email: email, password: pw }).then(function (r) {
        if (r.error) { btn.disabled = false; btn.textContent = 'Log in'; $('#login-msg').innerHTML = '<div class="alert alert-err">Login failed. Check your email and password.</div>'; return; }
        afterLogin(r.data.user);
      });
    });
  }

  function afterLogin(user) {
    S.user = user;
    return S.db.from('admin_users').select('role').eq('user_id', user.id).maybeSingle().then(function (r) {
      if (r.error || !r.data) { return S.db.auth.signOut().then(function () { loginView('This account does not have access to the dashboard.'); }); }
      S.role = r.data.role; shell();
    });
  }
  function logout() { S.db.auth.signOut().then(function () { S.user = null; S.role = null; loginView(); toast('You have been logged out.'); }); }

  /* ---------- Layout ---------- */
  function tabsFor() {
    var t = [['projects', 'Projects'], ['services', 'Services'], ['team', 'Team']];
    if (isAdmin()) t = [['enquiries', 'Enquiries & Quotes']].concat(t).concat([['company', 'Company Info']]);
    return t;
  }
  function shell() {
    var tabs = tabsFor(); if (!S.tab || !tabs.some(function (t) { return t[0] === S.tab; })) S.tab = tabs[0][0];
    app.innerHTML = '<header class="adm-top"><div class="wrap"><img src="/assets/img/brand/pgs-mark-white.png" alt="PGS"><div class="who"><span>' + esc(S.user.email) + ' (' + esc(S.role) + ')</span><a class="btn btn-sm btn-light" href="/" target="_blank" rel="noopener">View site</a><button type="button" class="btn btn-sm btn-light" id="logout">Log out</button></div></div></header>' +
      '<nav class="adm-tabs" aria-label="Dashboard sections"><div class="wrap" role="tablist">' + tabs.map(function (t) { return '<button type="button" role="tab" data-tab="' + t[0] + '" aria-selected="' + (t[0] === S.tab) + '">' + t[1] + '</button>'; }).join('') + '</div></nav>' +
      '<main class="adm-main"><div class="wrap" id="adm-view"></div></main><dialog class="adm-dialog" id="dlg"></dialog>';
    $('#logout').addEventListener('click', logout);
    $$('[data-tab]').forEach(function (b) { b.addEventListener('click', function () { S.tab = b.getAttribute('data-tab'); $$('[data-tab]').forEach(function (x) { x.setAttribute('aria-selected', x === b); }); show(); }); });
    show();
  }
  function show() { ({ enquiries: loadEnquiries, projects: loadProjects, services: loadServices, team: loadTeam, company: loadCompany })[S.tab](); }
  function view(html) { var v = $('#adm-view'); v.innerHTML = html; return v; }
  function dialog(title, body, foot) {
    var d = $('#dlg');
    d.innerHTML = '<div class="dlg-head"><h2>' + esc(title) + '</h2><button type="button" class="btn btn-sm btn-ghost" data-close aria-label="Close">&times;</button></div><div class="dlg-body">' + body + '</div>' + (foot ? '<div class="dlg-foot">' + foot + '</div>' : '');
    $$('[data-close]', d).forEach(function (b) { b.addEventListener('click', function () { d.close(); }); });
    if (!d.open) d.showModal();
    return d;
  }
  function uploadImage(file, folder) {
    if (IMG_TYPES.indexOf(file.type) < 0) return Promise.reject(new Error('Only JPG, PNG or WEBP images are allowed.'));
    if (file.size > IMG_MAX) return Promise.reject(new Error('Images must be 5 MB or smaller.'));
    var path = folder + '/' + Date.now() + '-' + safeName(file.name);
    return S.db.storage.from('site-media').upload(path, file, { contentType: file.type, upsert: false }).then(function (r) {
      if (r.error) throw new Error(r.error.message);
      return { path: r.data.path, url: S.db.storage.from('site-media').getPublicUrl(r.data.path).data.publicUrl };
    });
  }
  function removeStored(path) { if (path) return S.db.storage.from('site-media').remove([path]); return Promise.resolve({}); }
  function val(form, n) { var el = form.elements[n]; if (!el) return null; if (el.type === 'checkbox') return el.checked; var v = el.value.trim(); return v === '' ? null : v; }
  function requireFields(form, names) {
    var bad = null;
    names.forEach(function (n) { var el = form.elements[n], w = el.closest('.field'), b = !el.value.trim(); if (w) w.classList.toggle('invalid', b); if (b && !bad) bad = el; });
    if (bad) { bad.focus(); toast('Please complete the required fields.', true); }
    return !bad;
  }
  function fld(label, name, value, opts) {
    opts = opts || {}; var id = 'f-' + name, req = opts.required ? ' required' : '', star = opts.required ? ' <span class="req">*</span>' : '';
    var input;
    if (opts.type === 'textarea') input = '<textarea id="' + id + '" name="' + name + '" maxlength="' + (opts.max || 4000) + '"' + req + '>' + esc(value) + '</textarea>';
    else if (opts.type === 'select') input = '<select id="' + id + '" name="' + name + '">' + opts.options.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(value) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>';
    else if (opts.type === 'checkbox') return '<div class="field' + (opts.full ? ' full' : '') + '"><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="' + name + '"' + (value ? ' checked' : '') + ' style="width:auto"> ' + esc(label) + '</label></div>';
    else input = '<input id="' + id + '" name="' + name + '" type="' + (opts.type || 'text') + '" value="' + esc(value) + '" maxlength="' + (opts.max || 300) + '"' + req + '>';
    return '<div class="field' + (opts.full ? ' full' : '') + '"><label for="' + id + '">' + esc(label) + star + '</label>' + input + (opts.hint ? '<p class="hint">' + esc(opts.hint) + '</p>' : '') + '<p class="err">This field is required.</p></div>';
  }
  var pubBadge = function (p) { return p ? '<span class="badge b-pub">Published</span>' : '<span class="badge b-draft">Hidden</span>'; };

  /* ---------- Enquiries ---------- */
  function loadEnquiries() {
    view('<p class="adm-loading">Loading enquiries…</p>');
    S.db.from('enquiries').select('*').order('created_at', { ascending: false }).limit(1000).then(function (r) {
      if (fail(r, 'Loading enquiries')) return view('<div class="alert alert-err">Could not load enquiries.</div>');
      S.enquiries = r.data; renderEnquiries();
    });
  }
  function renderEnquiries() {
    var f = S.filter;
    var v = view('<div class="adm-section-title"><h2>Enquiries &amp; quotation requests</h2><button type="button" class="btn btn-sm btn-ghost" id="enq-refresh">Refresh</button></div>' +
      '<div class="adm-bar"><label class="sr-only" for="enq-q">Search</label><input type="search" id="enq-q" placeholder="Search name, company, email, phone, location, service or message" value="' + esc(f.q) + '">' +
      '<label class="sr-only" for="enq-type">Type</label><select id="enq-type"><option value="">All types</option><option value="quote"' + (f.type === 'quote' ? ' selected' : '') + '>Quote requests</option><option value="contact"' + (f.type === 'contact' ? ' selected' : '') + '>Contact messages</option></select>' +
      '<label class="sr-only" for="enq-status">Status</label><select id="enq-status"><option value="">All statuses</option>' + STATUSES.map(function (s) { return '<option value="' + s[0] + '"' + (f.status === s[0] ? ' selected' : '') + '>' + s[1] + '</option>'; }).join('') + '</select>' +
      '<span class="count" id="enq-count"></span></div><div class="adm-card"><table class="adm-table"><thead><tr><th>Submitted</th><th>Type</th><th>From</th><th>Contact</th><th>Service / subject</th><th>Status</th><th><span class="sr-only">Actions</span></th></tr></thead><tbody id="enq-body"></tbody></table></div>');
    $('#enq-refresh', v).addEventListener('click', loadEnquiries);
    $('#enq-q', v).addEventListener('input', function (e) { f.q = e.target.value; fillEnquiryRows(); });
    $('#enq-type', v).addEventListener('change', function (e) { f.type = e.target.value; fillEnquiryRows(); });
    $('#enq-status', v).addEventListener('change', function (e) { f.status = e.target.value; fillEnquiryRows(); });
    fillEnquiryRows();
  }
  function fillEnquiryRows() {
    var f = S.filter, q = f.q.trim().toLowerCase();
    var rows = S.enquiries.filter(function (e) {
      if (f.type && e.type !== f.type) return false;
      if (f.status && e.status !== f.status) return false;
      if (!q) return true;
      return [e.full_name, e.company_name, e.email, e.phone, e.location, e.service, e.subject, e.message].join(' ').toLowerCase().indexOf(q) >= 0;
    });
    $('#enq-count').textContent = rows.length + ' of ' + S.enquiries.length + ' shown';
    var tb = $('#enq-body');
    tb.innerHTML = rows.length ? rows.map(function (e) {
      return '<tr><td>' + esc(fmtDT(e.created_at)) + '</td><td><span class="badge b-' + e.type + '">' + (e.type === 'quote' ? 'Quote' : 'Contact') + '</span></td>' +
        '<td><strong>' + esc(e.full_name) + '</strong><br><span class="muted">' + esc(e.company_name || '') + '</span></td>' +
        '<td><a href="mailto:' + esc(e.email) + '">' + esc(e.email) + '</a><br><span class="muted">' + esc(e.phone) + '</span></td>' +
        '<td>' + esc(e.service || e.subject || '') + (e.location ? '<br><span class="muted">' + esc(e.location) + '</span>' : '') + '</td>' +
        '<td><label class="sr-only" for="st-' + e.id + '">Status</label><select id="st-' + e.id + '" data-status="' + e.id + '">' + STATUSES.map(function (s) { return '<option value="' + s[0] + '"' + (e.status === s[0] ? ' selected' : '') + '>' + s[1] + '</option>'; }).join('') + '</select></td>' +
        '<td><button type="button" class="btn btn-sm btn-ghost" data-view="' + e.id + '">View</button></td></tr>';
    }).join('') : '<tr><td colspan="7" class="center muted" style="padding:30px">No enquiries match your filters.</td></tr>';
    $$('[data-status]', tb).forEach(function (sel) { sel.addEventListener('change', function () { setStatus(sel.getAttribute('data-status'), sel.value); }); });
    $$('[data-view]', tb).forEach(function (b) { b.addEventListener('click', function () { viewEnquiry(b.getAttribute('data-view')); }); });
  }
  function setStatus(id, status) {
    S.db.from('enquiries').update({ status: status }).eq('id', id).then(function (r) {
      if (fail(r, 'Status update')) return loadEnquiries();
      var e = S.enquiries.find(function (x) { return x.id === id; }); if (e) e.status = status; toast('Status updated.');
    });
  }
  function viewEnquiry(id) {
    var e = S.enquiries.find(function (x) { return x.id === id; }); if (!e) return;
    var rows = [['Reference', 'PGS-' + e.id.slice(0, 8).toUpperCase()], ['Submitted', fmtDT(e.created_at)], ['Type', e.type === 'quote' ? 'Quotation request' : 'Contact message'], ['Full name', e.full_name], ['Company', e.company_name], ['Email', e.email], ['Contact number', e.phone], ['Service required', e.service], ['Project location', e.location], ['Subject', e.subject], [e.type === 'quote' ? 'Project description' : 'Message', e.message]]
      .filter(function (r) { return r[1]; });
    var d = dialog('Enquiry details', '<dl class="dl">' + rows.map(function (r) { return '<dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd>'; }).join('') +
      (e.attachment_path ? '<dt>Attachment</dt><dd><button type="button" class="btn btn-sm btn-ghost" id="dl-att">Open ' + esc(e.attachment_name || 'attachment') + '</button></dd>' : '') + '</dl>' +
      '<div class="field" style="margin-top:20px"><label for="enq-notes">Internal notes</label><textarea id="enq-notes" maxlength="4000">' + esc(e.admin_notes || '') + '</textarea></div>' +
      '<p style="margin-top:14px"><a class="btn btn-sm btn-primary" href="mailto:' + esc(e.email) + '?subject=' + encodeURIComponent('Re: your enquiry to Potlako Geotechnical Solutions (PGS-' + e.id.slice(0, 8).toUpperCase() + ')') + '">Reply by email</a> <a class="btn btn-sm btn-ghost" href="tel:' + esc(e.phone.replace(/[^\d+]/g, '')) + '">Call</a></p>',
      '<button type="button" class="btn btn-sm btn-danger" id="enq-del">Delete</button><button type="button" class="btn btn-sm btn-ghost" data-close>Close</button><button type="button" class="btn btn-sm btn-primary" id="enq-save">Save notes</button>');
    if (e.attachment_path) $('#dl-att', d).addEventListener('click', function () {
      var w = window.open('', '_blank');
      S.db.storage.from('enquiry-attachments').createSignedUrl(e.attachment_path, 300).then(function (r) {
        if (r.error) { if (w) w.close(); return toast('Could not open attachment: ' + r.error.message, true); }
        if (w) w.location = r.data.signedUrl; else location.href = r.data.signedUrl;
      });
    });
    $('#enq-save', d).addEventListener('click', function () {
      var notes = $('#enq-notes', d).value.trim() || null;
      S.db.from('enquiries').update({ admin_notes: notes }).eq('id', id).then(function (r) { if (!fail(r, 'Saving notes')) { e.admin_notes = notes; toast('Notes saved.'); } });
    });
    $('#enq-del', d).addEventListener('click', function () {
      if (!confirm('Delete this enquiry permanently? This cannot be undone.')) return;
      var att = e.attachment_path ? S.db.storage.from('enquiry-attachments').remove([e.attachment_path]) : Promise.resolve({});
      att.then(function () { return S.db.from('enquiries').delete().eq('id', id); }).then(function (r) {
        if (fail(r, 'Delete')) return; d.close(); toast('Enquiry deleted.'); S.enquiries = S.enquiries.filter(function (x) { return x.id !== id; }); fillEnquiryRows();
      });
    });
  }

  /* ---------- Projects ---------- */
  function loadProjects() {
    view('<p class="adm-loading">Loading projects…</p>');
    Promise.all([S.db.from('projects').select('*').order('sort_order').order('project_date', { ascending: false }), S.db.from('project_images').select('*').order('sort_order')]).then(function (res) {
      if (fail(res[0], 'Loading projects') || fail(res[1], 'Loading project images')) return view('<div class="alert alert-err">Could not load projects.</div>');
      S.projects = res[0].data; S.images = res[1].data; renderProjects();
    });
  }
  function renderProjects() {
    var v = view('<div class="adm-section-title"><h2>Projects</h2><button type="button" class="btn btn-sm btn-primary" id="proj-add">Add project</button></div><div class="adm-card"><table class="adm-table"><thead><tr><th>Photo</th><th>Title</th><th>Location</th><th>Date</th><th>Photos</th><th>Visibility</th><th><span class="sr-only">Actions</span></th></tr></thead><tbody>' +
      (S.projects.length ? S.projects.map(function (p) {
        var n = S.images.filter(function (i) { return i.project_id === p.id; }).length;
        return '<tr><td>' + (R.safeUrl(p.cover_image_url) ? '<img class="thumb" src="' + esc(R.safeUrl(p.cover_image_url)) + '" alt="">' : '<span class="muted">None</span>') + '</td><td><strong>' + esc(p.title) + '</strong></td><td>' + esc(p.location) + '</td><td>' + esc(R.fmtDate(p.project_date)) + '</td><td>' + n + '</td><td>' + pubBadge(p.is_published) + '</td>' +
          '<td><div class="actions"><button type="button" class="btn btn-sm btn-ghost" data-edit="' + p.id + '">Edit</button><button type="button" class="btn btn-sm btn-danger" data-del="' + p.id + '">Delete</button></div></td></tr>';
      }).join('') : '<tr><td colspan="7" class="center muted" style="padding:30px">No projects yet.</td></tr>') + '</tbody></table></div>');
    $('#proj-add', v).addEventListener('click', function () { editProject(null); });
    $$('[data-edit]', v).forEach(function (b) { b.addEventListener('click', function () { editProject(b.getAttribute('data-edit')); }); });
    $$('[data-del]', v).forEach(function (b) { b.addEventListener('click', function () { deleteProject(b.getAttribute('data-del')); }); });
  }
  function editProject(id) {
    var p = id ? S.projects.find(function (x) { return x.id === id; }) : { title: '', location: '', client_name: '', project_date: '', services: [], description: '', sort_order: S.projects.length + 1, is_published: true };
    var d = dialog(id ? 'Edit project' : 'Add project',
      '<form id="proj-form" novalidate><div class="form-grid">' + fld('Project title', 'title', p.title, { required: true, full: true, max: 200 }) +
      fld('Location', 'location', p.location, { required: true, max: 200 }) + fld('Client (optional)', 'client_name', p.client_name, { max: 200 }) +
      fld('Project date', 'project_date', p.project_date, { type: 'date' }) + fld('Display order', 'sort_order', p.sort_order, { type: 'number' }) +
      fld('Services provided', 'services', (p.services || []).join(', '), { full: true, max: 600, hint: 'Separate services with commas.' }) +
      fld('Project description', 'description', p.description, { type: 'textarea', required: true, full: true }) +
      fld('Published (visible on the website)', 'is_published', p.is_published, { type: 'checkbox', full: true }) + '</div></form>' +
      '<h3 style="margin-top:24px">Photographs</h3>' + (id ? '<div id="proj-imgs"></div><div class="field"><label for="proj-files">Upload photographs</label><input type="file" id="proj-files" accept="image/jpeg,image/png,image/webp" multiple><p class="hint">JPG, PNG or WEBP, up to 5 MB each.</p></div><button type="button" class="btn btn-sm btn-primary" id="proj-upload">Upload selected photographs</button>' : '<p class="muted">Save the project first, then add photographs.</p>'),
      '<button type="button" class="btn btn-sm btn-ghost" data-close>Close</button><button type="button" class="btn btn-sm btn-primary" id="proj-save">' + (id ? 'Save changes' : 'Create project') + '</button>');
    if (id) { renderProjectImages(p); $('#proj-upload', d).addEventListener('click', function () { uploadProjectImages(p); }); }
    $('#proj-save', d).addEventListener('click', function () {
      var f = $('#proj-form', d); if (!requireFields(f, ['title', 'location', 'description'])) return;
      var row = { title: val(f, 'title'), location: val(f, 'location'), client_name: val(f, 'client_name'), project_date: val(f, 'project_date'),
        sort_order: parseInt(val(f, 'sort_order'), 10) || 0, description: val(f, 'description'), is_published: val(f, 'is_published'),
        services: (val(f, 'services') || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean) };
      var q = id ? S.db.from('projects').update(row).eq('id', id).select().single() : S.db.from('projects').insert(row).select().single();
      q.then(function (r) {
        if (fail(r, 'Saving project')) return;
        toast(id ? 'Project saved.' : 'Project created. You can now add photographs.');
        if (id) { Object.assign(p, r.data); d.close(); renderProjects(); } else { S.projects.push(r.data); renderProjects(); editProject(r.data.id); }
      });
    });
  }
  function renderProjectImages(p) {
    var imgs = S.images.filter(function (i) { return i.project_id === p.id; });
    var box = $('#proj-imgs');
    box.innerHTML = imgs.length ? '<div class="img-list">' + imgs.map(function (i) {
      var isCover = p.cover_image_url === i.image_url;
      return '<div class="img-item">' + (isCover ? '<div class="cover">Cover photo</div>' : '') + '<img src="' + esc(R.safeUrl(i.image_url)) + '" alt="">' +
        '<div class="actions"><label class="sr-only" for="cap-' + i.id + '">Caption</label><input id="cap-' + i.id + '" data-cap="' + i.id + '" value="' + esc(i.caption || '') + '" placeholder="Caption" maxlength="200" style="width:100%;padding:6px;border:1px solid var(--line);border-radius:6px">' +
        (isCover ? '' : '<button type="button" class="btn btn-sm btn-ghost" data-cover="' + i.id + '">Set cover</button>') + '<button type="button" class="btn btn-sm btn-danger" data-rm="' + i.id + '">Remove</button></div></div>';
    }).join('') + '</div>' : '<p class="muted">No photographs yet.</p>';
    $$('[data-cap]', box).forEach(function (inp) { inp.addEventListener('change', function () {
      var id = inp.getAttribute('data-cap'), c = inp.value.trim() || null;
      S.db.from('project_images').update({ caption: c }).eq('id', id).then(function (r) { if (!fail(r, 'Saving caption')) { S.images.find(function (x) { return x.id === id; }).caption = c; toast('Caption saved.'); } });
    }); });
    $$('[data-cover]', box).forEach(function (b) { b.addEventListener('click', function () {
      var img = S.images.find(function (x) { return x.id === b.getAttribute('data-cover'); });
      S.db.from('projects').update({ cover_image_url: img.image_url }).eq('id', p.id).then(function (r) { if (!fail(r, 'Setting cover')) { p.cover_image_url = img.image_url; renderProjectImages(p); renderProjects(); toast('Cover photo updated.'); } });
    }); });
    $$('[data-rm]', box).forEach(function (b) { b.addEventListener('click', function () {
      if (!confirm('Remove this photograph?')) return;
      var img = S.images.find(function (x) { return x.id === b.getAttribute('data-rm'); });
      S.db.from('project_images').delete().eq('id', img.id).then(function (r) {
        if (fail(r, 'Removing photograph')) return;
        removeStored(img.storage_path);
        S.images = S.images.filter(function (x) { return x.id !== img.id; });
        var after = Promise.resolve();
        if (p.cover_image_url === img.image_url) {
          var next = S.images.find(function (x) { return x.project_id === p.id; });
          p.cover_image_url = next ? next.image_url : null;
          after = S.db.from('projects').update({ cover_image_url: p.cover_image_url }).eq('id', p.id);
        }
        after.then(function () { renderProjectImages(p); renderProjects(); toast('Photograph removed.'); });
      });
    }); });
  }
  function uploadProjectImages(p) {
    var inp = $('#proj-files'), files = Array.prototype.slice.call(inp.files || []), btn = $('#proj-upload');
    if (!files.length) return toast('Choose one or more photographs first.', true);
    btn.disabled = true; btn.textContent = 'Uploading…';
    var order = S.images.filter(function (i) { return i.project_id === p.id; }).length;
    files.reduce(function (chain, file) {
      return chain.then(function () {
        return uploadImage(file, 'projects/' + p.id).then(function (u) {
          return S.db.from('project_images').insert({ project_id: p.id, image_url: u.url, storage_path: u.path, sort_order: ++order }).select().single();
        }).then(function (r) {
          if (fail(r, 'Saving photograph')) return;
          S.images.push(r.data);
          if (!p.cover_image_url) { p.cover_image_url = r.data.image_url; return S.db.from('projects').update({ cover_image_url: p.cover_image_url }).eq('id', p.id); }
        }).catch(function (e) { toast(file.name + ': ' + e.message, true); });
      });
    }, Promise.resolve()).then(function () {
      btn.disabled = false; btn.textContent = 'Upload selected photographs'; inp.value = '';
      renderProjectImages(p); renderProjects(); toast('Upload complete.');
    });
  }
  function deleteProject(id) {
    var p = S.projects.find(function (x) { return x.id === id; });
    if (!confirm('Delete "' + p.title + '" and all its photographs? This cannot be undone.')) return;
    var paths = S.images.filter(function (i) { return i.project_id === id && i.storage_path; }).map(function (i) { return i.storage_path; });
    S.db.from('projects').delete().eq('id', id).then(function (r) {
      if (fail(r, 'Deleting project')) return;
      if (paths.length) S.db.storage.from('site-media').remove(paths);
      S.projects = S.projects.filter(function (x) { return x.id !== id; }); S.images = S.images.filter(function (i) { return i.project_id !== id; });
      renderProjects(); toast('Project deleted.');
    });
  }

  /* ---------- Services ---------- */
  var CATS = [['geotechnical', 'Geotechnical Services'], ['hydrological', 'Hydrological Services'], ['survey', 'Borehole Water Survey']];
  function loadServices() {
    view('<p class="adm-loading">Loading services…</p>');
    S.db.from('services').select('*').order('sort_order').then(function (r) {
      if (fail(r, 'Loading services')) return view('<div class="alert alert-err">Could not load services.</div>');
      S.services = r.data; renderServices();
    });
  }
  function renderServices() {
    var v = view('<div class="adm-section-title"><h2>Services</h2><button type="button" class="btn btn-sm btn-primary" id="svc-add">Add service</button></div>' + CATS.map(function (c) {
      var rows = S.services.filter(function (s) { return s.category === c[0]; });
      return '<h3 style="margin:22px 0 10px">' + esc(c[1]) + '</h3><div class="adm-card"><table class="adm-table"><thead><tr><th>Image</th><th>Service</th><th>Order</th><th>Visibility</th><th><span class="sr-only">Actions</span></th></tr></thead><tbody>' +
        (rows.length ? rows.map(function (s) {
          return '<tr><td>' + (R.safeUrl(s.image_url) ? '<img class="thumb" src="' + esc(R.safeUrl(s.image_url)) + '" alt="">' : '<span class="muted">Icon</span>') + '</td><td><strong>' + esc(s.title) + '</strong><br><span class="muted">' + esc(s.summary || '') + '</span></td><td>' + esc(s.sort_order) + '</td><td>' + pubBadge(s.is_published) + '</td>' +
            '<td><div class="actions"><button type="button" class="btn btn-sm btn-ghost" data-edit="' + s.id + '">Edit</button><button type="button" class="btn btn-sm btn-danger" data-del="' + s.id + '">Delete</button></div></td></tr>';
        }).join('') : '<tr><td colspan="5" class="muted center">No services in this category.</td></tr>') + '</tbody></table></div>';
    }).join(''));
    $('#svc-add', v).addEventListener('click', function () { editService(null); });
    $$('[data-edit]', v).forEach(function (b) { b.addEventListener('click', function () { editService(b.getAttribute('data-edit')); }); });
    $$('[data-del]', v).forEach(function (b) { b.addEventListener('click', function () {
      var s = S.services.find(function (x) { return x.id === b.getAttribute('data-del'); });
      if (!confirm('Delete the service "' + s.title + '"? Consider hiding it instead.')) return;
      S.db.from('services').delete().eq('id', s.id).then(function (r) { if (fail(r, 'Deleting service')) return; removeStored(s.image_path); S.services = S.services.filter(function (x) { return x.id !== s.id; }); renderServices(); toast('Service deleted.'); });
    }); });
  }
  function editService(id) {
    var s = id ? S.services.find(function (x) { return x.id === id; }) : { title: '', category: 'geotechnical', icon: 'layers', summary: '', description: '', sort_order: S.services.length + 1, is_published: true, image_url: '' };
    var pending = { url: s.image_url || '', path: s.image_path || null, removeOld: null };
    var d = dialog(id ? 'Edit service' : 'Add service', '<form id="svc-form" novalidate><div class="form-grid">' +
      fld('Service title', 'title', s.title, { required: true, full: true, max: 150 }) +
      fld('Category', 'category', s.category, { type: 'select', options: CATS }) + fld('Icon (used when there is no photo)', 'icon', s.icon, { type: 'select', options: ICONS.map(function (i) { return [i, i]; }) }) +
      fld('Short summary', 'summary', s.summary, { full: true, max: 300 }) + fld('Description', 'description', s.description, { type: 'textarea', required: true, full: true }) +
      fld('Display order', 'sort_order', s.sort_order, { type: 'number' }) + fld('Published (visible on the website)', 'is_published', s.is_published, { type: 'checkbox' }) +
      '<div class="field full"><label for="svc-img">Photograph (optional)</label><div id="svc-prev"></div><input type="file" id="svc-img" accept="image/jpeg,image/png,image/webp"><p class="hint">JPG, PNG or WEBP, up to 5 MB.</p></div></div></form>',
      '<button type="button" class="btn btn-sm btn-ghost" data-close>Cancel</button><button type="button" class="btn btn-sm btn-primary" id="svc-save">Save</button>');
    function prev() {
      var u = R.safeUrl(pending.url);
      $('#svc-prev', d).innerHTML = u ? '<img src="' + esc(u) + '" alt="" style="max-width:220px;border-radius:8px;margin-bottom:8px"><br><button type="button" class="btn btn-sm btn-danger" id="svc-img-rm">Remove photograph</button>' : '<p class="muted">No photograph: the icon will be shown.</p>';
      var rm = $('#svc-img-rm', d); if (rm) rm.addEventListener('click', function () { pending.removeOld = pending.path; pending.url = ''; pending.path = null; prev(); });
    }
    prev();
    $('#svc-img', d).addEventListener('change', function (e) {
      var file = e.target.files[0]; if (!file) return;
      uploadImage(file, 'services').then(function (u) { pending.removeOld = pending.path; pending.url = u.url; pending.path = u.path; prev(); toast('Photograph uploaded. Click Save to apply.'); })
        .catch(function (err) { toast(err.message, true); e.target.value = ''; });
    });
    $('#svc-save', d).addEventListener('click', function () {
      var f = $('#svc-form', d); if (!requireFields(f, ['title', 'description'])) return;
      var row = { title: val(f, 'title'), category: val(f, 'category'), icon: val(f, 'icon'), summary: val(f, 'summary'), description: val(f, 'description'),
        sort_order: parseInt(val(f, 'sort_order'), 10) || 0, is_published: val(f, 'is_published'), image_url: pending.url || null, image_path: pending.path };
      if (!id) row.slug = slugify(row.title) + '-' + Math.random().toString(36).slice(2, 6);
      var q = id ? S.db.from('services').update(row).eq('id', id).select().single() : S.db.from('services').insert(row).select().single();
      q.then(function (r) {
        if (fail(r, 'Saving service')) return;
        if (pending.removeOld && pending.removeOld !== pending.path) removeStored(pending.removeOld);
        if (id) Object.assign(s, r.data); else S.services.push(r.data);
        S.services.sort(function (a, b) { return a.sort_order - b.sort_order; }); d.close(); renderServices(); toast('Service saved.');
      });
    });
  }

  /* ---------- Team ---------- */
  function loadTeam() {
    view('<p class="adm-loading">Loading team…</p>');
    S.db.from('team_members').select('*').order('sort_order').then(function (r) {
      if (fail(r, 'Loading team')) return view('<div class="alert alert-err">Could not load team profiles.</div>');
      S.team = r.data; renderTeam();
    });
  }
  function renderTeam() {
    var v = view('<div class="adm-section-title"><h2>Team profiles</h2><button type="button" class="btn btn-sm btn-primary" id="tm-add">Add team member</button></div>' +
      '<p class="muted">Profiles appear on the Our Team page only when they are marked as published.</p><div class="adm-card"><table class="adm-table"><thead><tr><th>Photo</th><th>Name</th><th>Position</th><th>Visibility</th><th><span class="sr-only">Actions</span></th></tr></thead><tbody>' +
      (S.team.length ? S.team.map(function (m) {
        return '<tr><td>' + (R.safeUrl(m.photo_url) ? '<img class="thumb" src="' + esc(R.safeUrl(m.photo_url)) + '" alt="">' : '<span class="muted">None</span>') + '</td><td><strong>' + esc(m.name) + '</strong></td><td>' + esc(m.position) + '</td><td>' + pubBadge(m.is_published) + '</td>' +
          '<td><div class="actions"><button type="button" class="btn btn-sm btn-ghost" data-edit="' + m.id + '">Edit</button><button type="button" class="btn btn-sm btn-danger" data-del="' + m.id + '">Delete</button></div></td></tr>';
      }).join('') : '<tr><td colspan="5" class="muted center" style="padding:30px">No team profiles yet.</td></tr>') + '</tbody></table></div>');
    $('#tm-add', v).addEventListener('click', function () { editMember(null); });
    $$('[data-edit]', v).forEach(function (b) { b.addEventListener('click', function () { editMember(b.getAttribute('data-edit')); }); });
    $$('[data-del]', v).forEach(function (b) { b.addEventListener('click', function () {
      var m = S.team.find(function (x) { return x.id === b.getAttribute('data-del'); });
      if (!confirm('Delete the profile for ' + m.name + '?')) return;
      S.db.from('team_members').delete().eq('id', m.id).then(function (r) { if (fail(r, 'Deleting profile')) return; removeStored(m.photo_path); S.team = S.team.filter(function (x) { return x.id !== m.id; }); renderTeam(); toast('Profile deleted.'); });
    }); });
  }
  function editMember(id) {
    var m = id ? S.team.find(function (x) { return x.id === id; }) : { name: '', position: '', bio: '', expertise: '', sort_order: S.team.length + 1, is_published: true, photo_url: '' };
    var pending = { url: m.photo_url || '', path: m.photo_path || null, removeOld: null };
    var d = dialog(id ? 'Edit team member' : 'Add team member', '<form id="tm-form" novalidate><div class="form-grid">' +
      fld('Full name', 'name', m.name, { required: true, max: 120 }) + fld('Position', 'position', m.position, { required: true, max: 120 }) +
      fld('Area of expertise', 'expertise', m.expertise, { full: true, max: 300 }) + fld('Professional biography', 'bio', m.bio, { type: 'textarea', full: true, max: 2000 }) +
      fld('Display order', 'sort_order', m.sort_order, { type: 'number' }) + fld('Published (visible on the website)', 'is_published', m.is_published, { type: 'checkbox' }) +
      '<div class="field full"><label for="tm-img">Photograph</label><div id="tm-prev"></div><input type="file" id="tm-img" accept="image/jpeg,image/png,image/webp"><p class="hint">Portrait photographs work best. JPG, PNG or WEBP, up to 5 MB.</p></div></div></form>',
      '<button type="button" class="btn btn-sm btn-ghost" data-close>Cancel</button><button type="button" class="btn btn-sm btn-primary" id="tm-save">Save</button>');
    function prev() {
      var u = R.safeUrl(pending.url);
      $('#tm-prev', d).innerHTML = u ? '<img src="' + esc(u) + '" alt="" style="max-width:160px;border-radius:8px;margin-bottom:8px"><br><button type="button" class="btn btn-sm btn-danger" id="tm-img-rm">Remove photograph</button>' : '<p class="muted">No photograph.</p>';
      var rm = $('#tm-img-rm', d); if (rm) rm.addEventListener('click', function () { pending.removeOld = pending.path; pending.url = ''; pending.path = null; prev(); });
    }
    prev();
    $('#tm-img', d).addEventListener('change', function (e) {
      var file = e.target.files[0]; if (!file) return;
      uploadImage(file, 'team').then(function (u) { pending.removeOld = pending.path; pending.url = u.url; pending.path = u.path; prev(); toast('Photograph uploaded. Click Save to apply.'); })
        .catch(function (err) { toast(err.message, true); e.target.value = ''; });
    });
    $('#tm-save', d).addEventListener('click', function () {
      var f = $('#tm-form', d); if (!requireFields(f, ['name', 'position'])) return;
      var row = { name: val(f, 'name'), position: val(f, 'position'), expertise: val(f, 'expertise'), bio: val(f, 'bio'),
        sort_order: parseInt(val(f, 'sort_order'), 10) || 0, is_published: val(f, 'is_published'), photo_url: pending.url || null, photo_path: pending.path };
      var q = id ? S.db.from('team_members').update(row).eq('id', id).select().single() : S.db.from('team_members').insert(row).select().single();
      q.then(function (r) {
        if (fail(r, 'Saving profile')) return;
        if (pending.removeOld && pending.removeOld !== pending.path) removeStored(pending.removeOld);
        if (id) Object.assign(m, r.data); else S.team.push(r.data);
        S.team.sort(function (a, b) { return a.sort_order - b.sort_order; }); d.close(); renderTeam(); toast('Profile saved.');
      });
    });
  }

  /* ---------- Company info ---------- */
  var CO_FIELDS = [['name', 'Company name', 1], ['tagline', 'Tagline', 1], ['phone_primary', 'Telephone (primary)', 1], ['phone_secondary', 'Telephone (secondary)'], ['whatsapp_number', 'WhatsApp number', 1],
    ['email', 'Email address', 1], ['address', 'Physical address', 1], ['registration_no', 'Company registration number'], ['tax_reference', 'Tax reference number'], ['established', 'Year established']];
  function loadCompany() {
    view('<p class="adm-loading">Loading company information…</p>');
    S.db.from('company_info').select('*').eq('id', 1).maybeSingle().then(function (r) {
      if (fail(r, 'Loading company information')) return view('<div class="alert alert-err">Could not load company information.</div>');
      S.company = r.data || { id: 1 };
      var v = view('<div class="adm-section-title"><h2>Company information</h2></div><div class="form-card"><p class="muted">Changes here update the contact details shown across the website. Enter phone numbers in international format, e.g. +27 71 221 1641.</p><form id="co-form" novalidate><div class="form-grid">' +
        CO_FIELDS.map(function (f) { return fld(f[1], f[0], S.company[f[0]], { required: !!f[2], full: f[0] === 'address', type: f[0] === 'email' ? 'email' : 'text' }); }).join('') +
        '</div><button type="submit" class="btn btn-primary" style="margin-top:18px">Save company information</button></form>' +
        '<div class="alert alert-info" style="margin-top:24px"><strong>Email notifications:</strong> new enquiries are emailed to the company only after the <code>notify-enquiry</code> function and database webhook have been set up (README, Step 5). All enquiries are always saved and visible on the Enquiries tab.</div></div>');
      $('#co-form', v).addEventListener('submit', function (e) {
        e.preventDefault(); var f = e.target;
        if (!requireFields(f, CO_FIELDS.filter(function (x) { return x[2]; }).map(function (x) { return x[0]; }))) return;
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val(f, 'email'))) return toast('Please enter a valid email address.', true);
        var row = { id: 1 }; CO_FIELDS.forEach(function (x) { row[x[0]] = val(f, x[0]); });
        S.db.from('company_info').upsert(row).then(function (r) { if (!fail(r, 'Saving company information')) { S.company = row; toast('Company information saved.'); } });
      });
    });
  }
})();
