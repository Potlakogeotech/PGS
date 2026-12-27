/* PGS public site behaviour: navigation, animation, live content from Supabase, forms. */
(function () {
  'use strict';
  document.documentElement.classList.remove('no-js');
  var CFG = window.PGS_CONFIG || {}, R = window.PGS_RENDER, D = window.PGS_DATA;
  var SUPABASE_CDN = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
  var configured = !!(CFG.supabaseUrl && CFG.supabaseAnonKey);
  var dbPromise = null;
  var projectsState = D.projects.slice();

  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function loadScript(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script'); s.src = src; s.async = true;
      s.onload = res; s.onerror = function () { rej(new Error('Could not load ' + src)); };
      document.head.appendChild(s);
    });
  }
  function getDb() {
    if (!configured) return Promise.resolve(null);
    if (!dbPromise) {
      dbPromise = (window.supabase ? Promise.resolve() : loadScript(SUPABASE_CDN))
        .then(function () { return window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, { auth: { persistSession: false } }); })
        .catch(function (e) { console.warn('[PGS] Database unavailable:', e.message); return null; });
    }
    return dbPromise;
  }
  var digits = function (n) { return String(n || '').replace(/\D/g, ''); };
  var intl = function (n) { var d = digits(n); return d.charAt(0) === '0' ? '27' + d.slice(1) : d; };
  var hrefFor = { tel: function (v) { return 'tel:+' + intl(v); }, mailto: function (v) { return 'mailto:' + v; }, wa: function (v) { return 'https://wa.me/' + intl(v); } };

  /* ---------- Navigation ---------- */
  var toggle = $('.nav-toggle'), menu = $('#menu');
  if (toggle && menu) {
    toggle.addEventListener('click', function () {
      var open = menu.classList.toggle('open'); toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('open')) { menu.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); toggle.focus(); }
    });
    $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { menu.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); }); });
  }
  var header = $('.site-header');
  function onScroll() { if (header) header.classList.toggle('scrolled', window.scrollY > 10); }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- Reveal on scroll ---------- */
  var io = ('IntersectionObserver' in window) ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 }) : null;
  function observe(root) { $$('.reveal:not(.in)', root).forEach(function (el) { if (io) io.observe(el); else el.classList.add('in'); }); }
  observe(document);

  /* ---------- Lightbox ---------- */
  var lb = $('#lightbox'), lbIdx = 0, lbImgs = [];
  function lbShow() {
    var it = lbImgs[lbIdx]; if (!it) return;
    $('img', lb).src = R.safeUrl(it.image_url); $('img', lb).alt = it.caption || 'Project photograph';
    $('.lb-cap', lb).textContent = (it.caption || '') + (lbImgs.length > 1 ? '  (' + (lbIdx + 1) + ' of ' + lbImgs.length + ')' : '');
    $('.lb-prev', lb).hidden = $('.lb-next', lb).hidden = lbImgs.length < 2;
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-gallery]'); if (!b || !lb) return;
    var p = projectsState[+b.getAttribute('data-gallery')]; if (!p) return;
    lbImgs = (p.images && p.images.length) ? p.images : (p.cover_image_url ? [{ image_url: p.cover_image_url, caption: p.title }] : []);
    if (!lbImgs.length) return;
    lbIdx = 0; lbShow(); if (lb.showModal) lb.showModal(); else lb.setAttribute('open', '');
  });
  if (lb) {
    $('.lb-close', lb).addEventListener('click', function () { lb.close(); });
    $('.lb-prev', lb).addEventListener('click', function () { lbIdx = (lbIdx - 1 + lbImgs.length) % lbImgs.length; lbShow(); });
    $('.lb-next', lb).addEventListener('click', function () { lbIdx = (lbIdx + 1) % lbImgs.length; lbShow(); });
    lb.addEventListener('click', function (e) { if (e.target === lb) lb.close(); });
    lb.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') $('.lb-prev', lb).click(); if (e.key === 'ArrowRight') $('.lb-next', lb).click(); });
  }

  /* ---------- Live content from database ---------- */
  function applyCompany(ci) {
    Object.keys(ci).forEach(function (k) { if (ci[k] != null && ci[k] !== '') D.company[k] = ci[k]; });
    $$('[data-ci]').forEach(function (el) {
      var v = D.company[el.getAttribute('data-ci')]; if (!v) return;
      var h = el.getAttribute('data-ci-href');
      if (h && hrefFor[h]) el.setAttribute('href', hrefFor[h](v));
      if (!el.hasAttribute('data-ci-keep') && el.children.length === 0) el.textContent = v;
    });
  }
  function renderProjects(list) {
    projectsState = list;
    $$('[data-projects]').forEach(function (c) {
      var featured = c.getAttribute('data-projects') === 'featured', items = featured ? list.slice(0, 3) : list;
      c.innerHTML = items.length ? items.map(R.projectCard).join('') + (featured && items.length < 3 ? R.projectCta() : '') : '<p class="notice-empty">Project information will be published here soon.</p>';
      observe(c);
    });
  }
  function loadLive(db) {
    if (!db) return;
    db.from('company_info').select('*').eq('id', 1).maybeSingle().then(function (r) { if (!r.error && r.data) applyCompany(r.data); });
    if ($('[data-services]')) {
      db.from('services').select('*').eq('is_published', true).order('sort_order').then(function (r) {
        if (r.error) return console.warn('[PGS] services:', r.error.message);
        $$('[data-services]').forEach(function (c) {
          var rows = r.data.filter(function (s) { return s.category === c.getAttribute('data-services'); });
          c.innerHTML = rows.map(R.serviceCard).join(''); observe(c);
        });
      });
    }
    if ($('[data-projects]')) {
      Promise.all([
        db.from('projects').select('*').eq('is_published', true).order('sort_order').order('project_date', { ascending: false }),
        db.from('project_images').select('*').order('sort_order')
      ]).then(function (res) {
        if (res[0].error || res[1].error) return console.warn('[PGS] projects:', (res[0].error || res[1].error).message);
        var imgs = res[1].data;
        renderProjects(res[0].data.map(function (p) {
          p.images = imgs.filter(function (i) { return i.project_id === p.id; }); return p;
        }));
      });
    }
    var tg = $('[data-team]');
    if (tg) {
      db.from('team_members').select('*').eq('is_published', true).order('sort_order').then(function (r) {
        if (r.error || !r.data.length) return;
        tg.innerHTML = r.data.map(R.teamCard).join(''); $('[data-team-section]').hidden = false; observe(tg);
      });
    }
  }
  getDb().then(loadLive);

  /* ---------- Forms ---------- */
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var ALLOWED = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
  var maxBytes = (CFG.maxUploadMB || 10) * 1024 * 1024;

  function fieldError(input) {
    var v = input.type === 'file' ? input.files : (input.type === 'checkbox' ? input.checked : input.value.trim());
    if (input.type === 'checkbox') return input.required && !v;
    if (input.type === 'file') {
      if (!v || !v.length) return false;
      var f = v[0], ext = (f.name.split('.').pop() || '').toLowerCase();
      var okType = ALLOWED.indexOf(f.type) >= 0 || ['pdf', 'jpg', 'jpeg', 'png', 'webp', 'doc', 'docx'].indexOf(ext) >= 0;
      return !okType || f.size > maxBytes || f.size === 0;
    }
    if (input.required && !v) return true;
    if (!v) return false;
    if (input.name === 'email') return !EMAIL_RE.test(v);
    if (input.name === 'phone') { var d = digits(v); return !/^[\d\s()+\-]+$/.test(v) || d.length < 9 || d.length > 15; }
    if (input.name === 'message') return v.length < 20;
    if (input.name === 'full_name') return v.length < 2;
    return false;
  }
  function validate(form) {
    var first = null;
    $$('input:not([name=website]),select,textarea', form).forEach(function (inp) {
      var bad = fieldError(inp), wrap = inp.closest('.field');
      if (wrap) wrap.classList.toggle('invalid', bad);
      inp.setAttribute('aria-invalid', bad ? 'true' : 'false');
      if (bad && !first) first = inp;
    });
    if (first) first.focus();
    return !first;
  }
  function status(form, cls, html) { var s = $('.form-status', form); s.innerHTML = html ? '<div class="alert ' + cls + '">' + html + '</div>' : ''; if (html) s.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  function collect(form) {
    var fd = new FormData(form), o = {};
    ['full_name', 'company_name', 'email', 'phone', 'service', 'location', 'subject', 'message'].forEach(function (k) { var v = fd.get(k); o[k] = v == null ? null : String(v).trim() || null; });
    return o;
  }
  function composeText(type, o) {
    return (type === 'quote' ? 'QUOTATION REQUEST' : 'WEBSITE ENQUIRY') + '\n\nName: ' + o.full_name + '\nCompany: ' + (o.company_name || '-') +
      '\nEmail: ' + o.email + '\nPhone: ' + o.phone + (o.service ? '\nService: ' + o.service : '') + (o.location ? '\nLocation: ' + o.location : '') +
      (o.subject ? '\nSubject: ' + o.subject : '') + '\n\n' + o.message;
  }
  function safeName(n) { return n.toLowerCase().replace(/[^a-z0-9.\-_]+/g, '-').replace(/-+/g, '-').slice(-80); }
  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    var b = crypto.getRandomValues(new Uint8Array(16)); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    var h = Array.prototype.map.call(b, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
  }

  $$('form[data-form]').forEach(function (form) {
    var type = form.getAttribute('data-form'), started = Date.now(), btn = $('button[type=submit]', form), btnText = btn.textContent;
    if (type === 'quote') {
      var pre = new URLSearchParams(location.search).get('service'), sel = $('select[name=service]', form);
      if (pre && sel) $$('option', sel).forEach(function (o) { if (o.value === pre) sel.value = pre; });
    }
    $$('input,select,textarea', form).forEach(function (inp) {
      inp.addEventListener(inp.tagName === 'SELECT' || inp.type === 'file' || inp.type === 'checkbox' ? 'change' : 'input', function () {
        var w = inp.closest('.field'); if (w && w.classList.contains('invalid')) { var bad = fieldError(inp); w.classList.toggle('invalid', bad); inp.setAttribute('aria-invalid', bad); }
      });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault(); status(form);
      if ($('input[name=website]', form).value) return; // bot trap: silently ignore
      if (!validate(form)) { status(form, 'alert-err', 'Please correct the highlighted fields and try again.'); return; }
      if (Date.now() - started < 2500) { status(form, 'alert-err', 'Please take a moment to check your details, then submit again.'); return; }
      var o = collect(form), fileInput = $('input[type=file]', form), file = fileInput && fileInput.files[0];
      var C = D.company;
      btn.disabled = true; btn.innerHTML = '<span class="spinner" aria-hidden="true"></span> Submitting…';
      getDb().then(function (db) {
        if (!db) {
          var subj = (type === 'quote' ? 'Quotation request: ' + (o.service || '') : 'Website enquiry: ' + (o.subject || '')) + ' - ' + o.full_name;
          var body = composeText(type, o);
          status(form, 'alert-info', '<strong>Your details have not been sent yet.</strong> The online form is temporarily unavailable. Please send your ' + (type === 'quote' ? 'request' : 'message') + ' using one of the options below; your details will be filled in for you.' +
            (file ? '<br>Please remember to attach your file manually.' : '') +
            '<br><a class="btn btn-primary btn-sm" href="mailto:' + R.esc(C.email) + '?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(body) + '">Send by email</a>' +
            '<a class="btn btn-outline btn-sm" target="_blank" rel="noopener" href="https://wa.me/' + intl(C.whatsapp_number) + '?text=' + encodeURIComponent(body) + '">Send via WhatsApp</a>');
          return;
        }
        var id = uuid(), path = null;
        var up = file ? db.storage.from('enquiry-attachments').upload(id + '/' + safeName(file.name), file, { contentType: file.type || 'application/octet-stream', upsert: false })
          .then(function (r) { if (r.error) throw new Error('attachment: ' + r.error.message); path = r.data.path; }) : Promise.resolve();
        return up.then(function () {
          var row = { id: id, type: type, full_name: o.full_name, company_name: o.company_name, email: o.email, phone: o.phone,
            service: o.service, location: o.location, subject: o.subject, message: o.message,
            attachment_path: path, attachment_name: file ? file.name.slice(0, 200) : null, source_page: location.pathname };
          return db.from('enquiries').insert(row);
        }).then(function (r) {
          if (r.error) throw new Error(r.error.message);
          var ref = 'PGS-' + id.slice(0, 8).toUpperCase();
          form.innerHTML = '<div class="success-panel" role="status"><div class="tick"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m5 12 5 5 9-10"/></svg></div>' +
            '<h2 style="font-size:1.5rem">Thank you, ' + R.esc(o.full_name.split(' ')[0]) + '</h2>' +
            '<p>Your ' + (type === 'quote' ? 'quotation request' : 'message') + ' has been received and saved. Our team will contact you on <strong>' + R.esc(o.phone) + '</strong> or <strong>' + R.esc(o.email) + '</strong>.</p>' +
            '<p>Your reference number is <strong>' + ref + '</strong>.</p><p><a class="btn btn-outline btn-sm" href="/">Back to home</a></p></div>';
          form.scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
      }).catch(function (err) {
        console.warn('[PGS] submit failed:', err && err.message);
        status(form, 'alert-err', '<strong>Sorry, we could not submit your ' + (type === 'quote' ? 'request' : 'message') + '.</strong> Please try again, or contact us directly on <a href="tel:+' + intl(C.phone_primary) + '">' + R.esc(C.phone_primary) + '</a> or <a href="mailto:' + R.esc(C.email) + '">' + R.esc(C.email) + '</a>.');
      }).then(function () { if (document.body.contains(btn)) { btn.disabled = false; btn.textContent = btnText; } });
    });
  });
})();
