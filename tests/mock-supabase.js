/* In-browser mock of the subset of supabase-js used by the site. For automated testing only. */
(function () {
  var KEY = 'pgs-mockdb';
  function load() { var s = localStorage.getItem(KEY); return s ? JSON.parse(s) : null; }
  function save(db) { localStorage.setItem(KEY, JSON.stringify(db)); }
  function uuid() { return crypto.randomUUID(); }
  var db = load();
  if (!db) {
    var D = window.PGS_DATA;
    db = { tables: { company_info: [Object.assign({ id: 1 }, D.company)], services: [], projects: [], project_images: [], team_members: [], enquiries: [],
      admin_users: [{ user_id: 'u-admin', role: 'admin' }, { user_id: 'u-editor', role: 'editor' }] },
      users: [{ id: 'u-admin', email: 'admin@pgs.test', password: 'Passw0rd!' }, { id: 'u-editor', email: 'editor@pgs.test', password: 'Passw0rd!' }, { id: 'u-nobody', email: 'nobody@pgs.test', password: 'Passw0rd!' }],
      storage: {}, session: null };
    D.services.forEach(function (s) { db.tables.services.push(Object.assign({ id: uuid() }, s)); });
    D.projects.forEach(function (p) { var id = uuid(); var r = Object.assign({}, p, { id: id }); delete r.images; db.tables.projects.push(r);
      p.images.forEach(function (im, i) { db.tables.project_images.push({ id: uuid(), project_id: id, image_url: im.image_url, caption: im.caption, sort_order: i + 1 }); }); });
    save(db);
  }
  var SECURE = { enquiries: 'admin', admin_users: 'self' };
  function role() { if (!db.session) return null; var a = db.tables.admin_users.find(function (x) { return x.user_id === db.session.user.id; }); return a ? a.role : null; }
  function Q(table) { this.t = table; this.op = 'select'; this.f = []; this.o = []; this.lim = null; this.ret = false; this.one = null; }
  Q.prototype.select = function () { if (this.op === 'select') this.op = 'select'; else this.ret = true; return this; };
  Q.prototype.insert = function (r) { this.op = 'insert'; this.payload = r; return this; };
  Q.prototype.upsert = function (r) { this.op = 'upsert'; this.payload = r; return this; };
  Q.prototype.update = function (r) { this.op = 'update'; this.payload = r; return this; };
  Q.prototype.delete = function () { this.op = 'delete'; return this; };
  Q.prototype.eq = function (c, v) { this.f.push([c, v]); return this; };
  Q.prototype.order = function (c, o) { this.o.push([c, !(o && o.ascending === false)]); return this; };
  Q.prototype.limit = function (n) { this.lim = n; return this; };
  Q.prototype.single = function () { this.one = 'single'; return this; };
  Q.prototype.maybeSingle = function () { this.one = 'maybe'; return this; };
  Q.prototype.then = function (res, rej) { var self = this; return new Promise(function (r) { setTimeout(function () { r(self.exec()); }, 20); }).then(res, rej); };
  Q.prototype.exec = function () {
    db = load(); var T = db.tables[this.t], self = this, rl = role();
    var match = function (row) { return self.f.every(function (f) { return row[f[0]] === f[1]; }); };
    var writeAllowed = this.t === 'enquiries' ? (this.op === 'insert' || rl === 'admin') : (this.t === 'company_info' ? rl === 'admin' : !!rl);
    if (this.op !== 'select' && !writeAllowed) return { data: null, error: { message: 'new row violates row-level security policy' } };
    var out;
    if (this.op === 'select') {
      out = T.filter(match);
      if (this.t === 'enquiries' && rl !== 'admin') out = [];
      if (['services', 'projects', 'team_members'].indexOf(this.t) >= 0 && !rl) out = out.filter(function (x) { return x.is_published; });
      this.o.slice().reverse().forEach(function (o) { out.sort(function (a, b) { var x = a[o[0]], y = b[o[0]]; if (x == y) return 0; if (x == null) return 1; if (y == null) return -1; return (x > y ? 1 : -1) * (o[1] ? 1 : -1); }); });
      if (this.lim) out = out.slice(0, this.lim);
    } else if (this.op === 'insert' || this.op === 'upsert') {
      var rows = [].concat(this.payload).map(function (r) {
        r = JSON.parse(JSON.stringify(r)); if (!r.id) r.id = uuid();
        if (self.t === 'enquiries') { if (!r.full_name || !r.email || !r.message || r.message.length < 20) throw new Error('check constraint'); r.status = 'new'; r.created_at = new Date().toISOString(); }
        if (self.t === 'projects') r.created_at = new Date().toISOString();
        var ex = T.findIndex(function (x) { return x.id === r.id; });
        if (ex >= 0) { if (self.op === 'insert') throw new Error('duplicate key'); T[ex] = Object.assign(T[ex], r); return T[ex]; }
        T.push(r); return r;
      });
      out = rows;
    } else if (this.op === 'update') {
      out = T.filter(match); out.forEach(function (r) { Object.assign(r, JSON.parse(JSON.stringify(self.payload))); });
    } else if (this.op === 'delete') {
      out = T.filter(match); db.tables[this.t] = T.filter(function (r) { return !match(r); });
      if (this.t === 'projects') { var ids = out.map(function (p) { return p.id; }); db.tables.project_images = db.tables.project_images.filter(function (i) { return ids.indexOf(i.project_id) < 0; }); }
    }
    save(db);
    if (this.op !== 'select' && !this.ret) return { data: null, error: null };
    out = JSON.parse(JSON.stringify(out));
    if (this.one === 'single') return out.length === 1 ? { data: out[0], error: null } : { data: null, error: { message: 'JSON object requested, multiple (or no) rows returned' } };
    if (this.one === 'maybe') return { data: out[0] || null, error: null };
    return { data: out, error: null };
  };
  function wrapExec(q) { var orig = q.exec; q.exec = function () { try { return orig.call(q); } catch (e) { return { data: null, error: { message: e.message } }; } }; return q; }
  var BASE = 'https://mock.supabase.co/storage/v1/object/public/';
  window.supabase = { createClient: function () {
    return {
      from: function (t) { return wrapExec(new Q(t)); },
      auth: {
        getSession: function () { db = load(); return Promise.resolve({ data: { session: db.session }, error: null }); },
        signInWithPassword: function (c) { db = load(); var u = db.users.find(function (x) { return x.email === c.email && x.password === c.password; });
          if (!u) return Promise.resolve({ data: {}, error: { message: 'Invalid login credentials' } });
          db.session = { user: { id: u.id, email: u.email } }; save(db); return Promise.resolve({ data: { user: db.session.user, session: db.session }, error: null }); },
        signOut: function () { db = load(); db.session = null; save(db); return Promise.resolve({ error: null }); }
      },
      storage: { from: function (b) { return {
        upload: function (p, file) { db = load();
          if (b === 'site-media' && !role()) return Promise.resolve({ data: null, error: { message: 'row-level security' } });
          db.storage[b + '/' + p] = { size: file.size, type: file.type }; save(db); return Promise.resolve({ data: { path: p }, error: null }); },
        getPublicUrl: function (p) { return { data: { publicUrl: BASE + b + '/' + p } }; },
        remove: function (ps) { db = load(); ps.forEach(function (p) { delete db.storage[b + '/' + p]; }); save(db); return Promise.resolve({ data: [], error: null }); },
        createSignedUrl: function (p) { return Promise.resolve({ data: { signedUrl: BASE + b + '/' + p + '?token=x' }, error: null }); }
      }; } }
    };
  } };
})();
