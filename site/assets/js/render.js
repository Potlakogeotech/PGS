/* Shared rendering helpers: used by the build script (Node) and in the browser. */
(function (root) {
  'use strict';
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  // Only allow site-relative paths or https URLs for images/links
  function safeUrl(u) {
    u = String(u || '').trim();
    if (/^\/(?!\/)/.test(u) || /^https:\/\//i.test(u)) return u;
    return '';
  }
  var ICONS = {
    layers: '<path d="M12 3 2 8l10 5 10-5-10-5Z"/><path d="m2 13 10 5 10-5"/><path d="m2 18 10 5 10-5" opacity=".5"/>',
    ruler: '<rect x="3" y="7" width="18" height="10" rx="1.5"/><path d="M7 7v4M11 7v3M15 7v4M19 7v3"/>',
    flask: '<path d="M9 3h6M10 3v6L4.5 19a1.5 1.5 0 0 0 1.3 2h12.4a1.5 1.5 0 0 0 1.3-2L14 9V3"/><path d="M7 15h10"/>',
    clipboard: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3"/>',
    flow: '<path d="M3 8c3-3 6 3 9 0s6 3 9 0M3 14c3-3 6 3 9 0s6 3 9 0"/><path d="m17 18 3 2-3 2" />',
    map: '<path d="m9 4-6 2v14l6-2 6 2 6-2V4l-6 2-6-2Z"/><path d="M9 4v14M15 6v14"/>',
    wave: '<path d="M2 12h3l2-6 3 12 3-9 2 5 2-2h5"/>',
    pin: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11Z"/><circle cx="12" cy="10" r="2.5"/>',
    drill: '<path d="M12 2v4M8 6h8l-1 4H9L8 6ZM10 10l2 12 2-12"/><path d="M10.5 13h3M11 16h2"/>',
    gauge: '<path d="M4 18a8 8 0 1 1 16 0"/><path d="m12 18 4-6"/><circle cx="12" cy="18" r="1.2"/>',
    sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.9-3M4 13a8 8 0 0 0 14.9 3"/><path d="M4 4v4h4M20 20v-4h-4"/>',
    pipe: '<rect x="8" y="2" width="8" height="20" rx="1"/><path d="M8 7h8M8 12h8M8 17h8"/>',
    pump: '<rect x="8" y="3" width="8" height="14" rx="2"/><path d="M12 17v4M9 7h6M9 11h6"/><path d="M12 3V1"/>',
    swap: '<path d="M4 8h13l-3-3M20 16H7l3 3"/>',
    drop: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z"/>',
    check: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z"/><path d="m9 14 2 2 4-4"/>',
    search: '<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5M11 8v6M8 11h6"/>'
  };
  function icon(name) {
    return '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || ICONS.layers) + '</svg>';
  }
  function serviceCard(s) {
    var img = safeUrl(s.image_url);
    return '<article class="svc-card reveal" id="' + esc(s.slug) + '">' +
      (img ? '<div class="svc-media"><img src="' + esc(img) + '" alt="' + esc(s.title) + '" loading="lazy" width="600" height="400"></div>'
           : '<div class="svc-media svc-media--icon">' + icon(s.icon) + '</div>') +
      '<div class="svc-body"><h3>' + esc(s.title) + '</h3>' +
      '<p class="svc-summary">' + esc(s.summary) + '</p>' +
      '<p>' + esc(s.description) + '</p>' +
      '<a class="link-arrow" href="/quote.html?service=' + encodeURIComponent(s.title) + '">Request this service</a></div></article>';
  }
  function serviceMini(s) {
    return '<li><a href="/services.html#' + esc(s.slug) + '">' + icon(s.icon) + '<span>' + esc(s.title) + '</span></a></li>';
  }
  function fmtDate(d) {
    if (!d) return '';
    var dt = new Date(d + (String(d).length === 10 ? 'T00:00:00' : ''));
    if (isNaN(dt)) return '';
    return dt.toLocaleDateString('en-ZA', { day: 'numeric', month: 'long', year: 'numeric' });
  }
  function projectCard(p, idx) {
    var cover = safeUrl(p.cover_image_url || (p.images && p.images[0] && p.images[0].image_url));
    var svcs = (p.services || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    return '<article class="proj-card reveal">' +
      '<button type="button" class="proj-media" data-gallery="' + idx + '" aria-label="View photographs: ' + esc(p.title) + '">' +
      (cover ? '<img src="' + esc(cover) + '" alt="' + esc(p.title) + '" loading="lazy" width="600" height="450">' : '<span class="proj-noimg">No photograph yet</span>') +
      ((p.images && p.images.length > 1) ? '<span class="proj-count">' + p.images.length + ' photos</span>' : '') + '</button>' +
      '<div class="proj-body"><p class="proj-loc">' + icon('pin') + esc(p.location) + '</p>' +
      '<h3>' + esc(p.title) + '</h3>' +
      (p.project_date ? '<p class="proj-date">' + esc(fmtDate(p.project_date)) + '</p>' : '') +
      '<p>' + esc(p.description) + '</p>' +
      (svcs ? '<ul class="tags" aria-label="Services provided">' + svcs + '</ul>' : '') + '</div></article>';
  }
  function teamCard(m) {
    var img = safeUrl(m.photo_url);
    return '<article class="team-card reveal">' +
      '<div class="team-photo">' + (img ? '<img src="' + esc(img) + '" alt="' + esc(m.name) + '" loading="lazy" width="400" height="500">' : icon('layers')) + '</div>' +
      '<div class="team-body"><h3>' + esc(m.name) + '</h3><p class="team-pos">' + esc(m.position) + '</p>' +
      (m.expertise ? '<p class="team-exp"><strong>Expertise:</strong> ' + esc(m.expertise) + '</p>' : '') +
      (m.bio ? '<p>' + esc(m.bio) + '</p>' : '') + '</div></article>';
  }
  function projectCta() {
    return '<div class="proj-cta reveal"><span class="eyebrow" style="color:#9fd0f3">Your project</span><h3>Could your site be next?</h3><p>Tell us what you are planning and we will recommend the right investigation or groundwater solution.</p><a class="btn btn-light btn-sm" href="/quote.html">Request a Quote</a></div>';
  }
  root.PGS_RENDER = { projectCta: projectCta, esc: esc, safeUrl: safeUrl, icon: icon, serviceCard: serviceCard, serviceMini: serviceMini, projectCard: projectCard, teamCard: teamCard, fmtDate: fmtDate };
})(typeof window !== 'undefined' ? window : globalThis);
