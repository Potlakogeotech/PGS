// Pre-renders the static pages of the PGS website.
// Usage: node tools/build.mjs   (re-run only if you change page templates or default content)
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', 'site');
require(path.join(ROOT, 'assets/js/data.js')); require(path.join(ROOT, 'assets/js/render.js'));
const D = globalThis.PGS_DATA, R = globalThis.PGS_RENDER, C = D.company, esc = R.esc, icon = R.icon;
const SITE_URL = process.env.SITE_URL || 'https://potlakogeotech.vercel.app';
const tel = n => 'tel:' + n.replace(/[^\d+]/g, '');
const wa = n => 'https://wa.me/' + n.replace(/\D/g, '');
const VER = '1';

const SVG = {
  phone: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z"/></svg>',
  mail: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 6-10 7L2 6"/></svg>',
  pin: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11Z"/><circle cx="12" cy="10" r="2.5"/></svg>',
  wa: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.1-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.4-.5.3-.5v-.5c0-.1-.7-1.6-.9-2.2-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.2-.3-.3-.6-.4ZM12 2a10 10 0 0 0-8.6 15l-1.4 5 5.2-1.4A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3.1.8.8-3-.2-.3A8.2 8.2 0 1 1 12 20.2Z"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>',
  shield: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/></svg>',
  users: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2a5 5 0 0 1 5.5 4.8"/></svg>',
  gear: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/></svg>',
  leaf: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10Z"/><path d="M2 21c0-3 1.9-5.4 5.1-6"/></svg>',
  star: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1L12 2Z"/></svg>',
  hand: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.4-9.2C1.2 8.3 3.3 4.5 7 4.5c2 0 3.5 1 5 3 1.5-2 3-3 5-3 3.7 0 5.8 3.8 4.4 7.3C19.5 16.4 12 21 12 21Z"/></svg>',
  medal: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="15" r="6"/><path d="M8.5 10 6 2h4l2 5 2-5h4l-2.5 8"/></svg>'
};

const NAV = [['/', 'Home', 'home'], ['/about.html', 'About Us', 'about'], ['/services.html', 'Our Services', 'services'],
  ['/projects.html', 'Projects', 'projects'], ['/team.html', 'Our Team', 'team'], ['/contact.html', 'Contact Us', 'contact']];

function head({ title, desc, pathName, page, noindex, img }) {
  const url = SITE_URL + pathName; const ogi = SITE_URL + (img || '/assets/img/brand/og-image.jpg');
  return `<!doctype html>
<html lang="en-ZA" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex, nofollow">' : `<link rel="canonical" href="${url}">`}
<meta name="theme-color" content="#0B2A5B">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(C.name)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${ogi}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:locale" content="en_ZA">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${ogi}">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Montserrat:wght@600;700;800&display=swap">
<link rel="stylesheet" href="/assets/css/styles.css?v=${VER}">
${page === 'admin' ? '<link rel="stylesheet" href="/assets/css/admin.css?v=' + VER + '">' : ''}
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'ProfessionalService', name: C.name, alternateName: 'PGS', slogan: C.tagline, url: SITE_URL, logo: SITE_URL + '/assets/img/brand/pgs-logo.png', image: ogi, email: C.email, telephone: [C.phone_primary, C.phone_secondary], foundingDate: C.established, address: { '@type': 'PostalAddress', streetAddress: 'No. 64 Lekgwareng, Ga-Nchabeleng', addressLocality: 'Polokwane', addressRegion: 'Limpopo', postalCode: '0741', addressCountry: 'ZA' }, areaServed: 'South Africa' })}</script>
</head>`;
}

function header(page) {
  const items = NAV.map(([h, l, k]) => `<li><a href="${h}"${k === page ? ' aria-current="page"' : ''}>${l}</a></li>`).join('');
  return `<body data-page="${page}">
<a class="skip" href="#main">Skip to content</a>
<div class="topbar"><div class="wrap">
  <div><span><a data-ci="phone_primary" data-ci-href="tel" href="${tel(C.phone_primary)}">${esc(C.phone_primary)}</a></span><span class="hide-sm"><a data-ci="phone_secondary" data-ci-href="tel" href="${tel(C.phone_secondary)}">${esc(C.phone_secondary)}</a></span></div>
  <div><a data-ci="email" data-ci-href="mailto" href="mailto:${C.email}">${esc(C.email)}</a></div>
</div></div>
<header class="site-header"><div class="wrap nav">
  <a class="brand" href="/" aria-label="${esc(C.name)} home"><img src="/assets/img/brand/pgs-mark.png" alt="" width="101" height="42"><span class="brand-text"><b>POTLAKO GEOTECHNICAL</b><small>SOLUTIONS</small></span></a>
  <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="menu"><span class="sr-only">Menu</span>${SVG.menu}</button>
  <nav aria-label="Main"><ul class="menu" id="menu">${items}<li><a class="btn btn-primary" href="/quote.html"${page === 'quote' ? ' aria-current="page"' : ''}>Request a Quote</a></li></ul></nav>
</div></header>
<main id="main">`;
}

function footer(page) {
  const svcLinks = [['Geotechnical Services', '#geotechnical'], ['Hydrological Services', '#hydrological'], ['Borehole Water Survey', '#borehole-water-survey']]
    .map(([l, h]) => `<li><a href="/services.html${h}">${l}</a></li>`).join('');
  return `</main>
<footer class="site-footer"><div class="wrap">
  <div class="footer-grid">
    <div><img class="footer-logo" src="/assets/img/brand/pgs-logo-white.png" alt="${esc(C.name)}" width="510" height="305" loading="lazy">
      <p>Geotechnical investigations, groundwater exploration, borehole drilling and hydrogeological services across South Africa.</p></div>
    <div><h4>Company</h4><ul><li><a href="/about.html">About Us</a></li><li><a href="/projects.html">Projects</a></li><li><a href="/team.html">Our Team</a></li><li><a href="/quote.html">Request a Quote</a></li><li><a href="/contact.html">Contact Us</a></li></ul></div>
    <div><h4>Services</h4><ul>${svcLinks}</ul></div>
    <div><h4>Contact</h4><ul>
      <li><a data-ci="phone_primary" data-ci-href="tel" href="${tel(C.phone_primary)}">${esc(C.phone_primary)}</a></li>
      <li><a data-ci="phone_secondary" data-ci-href="tel" href="${tel(C.phone_secondary)}">${esc(C.phone_secondary)}</a></li>
      <li><a data-ci="email" data-ci-href="mailto" href="mailto:${C.email}">${esc(C.email)}</a></li>
      <li data-ci="address">${esc(C.address)}</li></ul></div>
  </div>
  <div class="footer-bottom"><span>&copy; <span data-year>2026</span> ${esc(C.name)} (Pty) Ltd. Reg. No. <span data-ci="registration_no">${esc(C.registration_no)}</span></span><span><a href="/admin/" rel="nofollow">Staff login</a></span></div>
</div></footer>
<a class="wa-float" data-ci="whatsapp_number" data-ci-href="wa" href="${wa(C.whatsapp_number)}" target="_blank" rel="noopener" aria-label="Chat with PGS on WhatsApp">${SVG.wa}</a>
<dialog class="lightbox" id="lightbox" aria-label="Photo viewer"><div class="lb-inner"><button type="button" class="lb-close" aria-label="Close">&times;</button><img alt=""><button type="button" class="lb-btn lb-prev" aria-label="Previous photo">&#8249;</button><button type="button" class="lb-btn lb-next" aria-label="Next photo">&#8250;</button><p class="lb-cap"></p></div></dialog>
<script src="/assets/js/config.js?v=${VER}"></script>
<script src="/assets/js/data.js?v=${VER}"></script>
<script src="/assets/js/render.js?v=${VER}"></script>
<script src="/assets/js/app.js?v=${VER}"></script>
</body>
</html>`;
}

function pageHero(title, sub, crumb, img) {
  return `<section class="page-hero" style="--hero-img:url('${img}')"><div class="wrap"><p class="crumbs"><a href="/">Home</a> / ${esc(crumb)}</p><h1>${esc(title)}</h1><p>${esc(sub)}</p></div></section>`;
}
const ctaBand = `<section class="section section-cta"><div class="wrap"><div class="cta-band reveal">
  <div><h2>Planning a build, a borehole or a site investigation?</h2><p>Tell us about your project and the PGS team will come back to you with a scope and quotation.</p></div>
  <div class="btns"><a class="btn btn-light" href="/quote.html">Request a Quote</a><a class="btn btn-light" data-ci="phone_primary" data-ci-href="tel" data-ci-keep href="${tel(C.phone_primary)}">Call Us</a></div>
</div></div></section>`;

const geo = D.services.filter(s => s.category === 'geotechnical'), hyd = D.services.filter(s => s.category === 'hydrological'), sur = D.services.filter(s => s.category === 'survey');
const groundSvg = `<svg viewBox="0 0 600 400" role="img" aria-label="Illustration of a borehole drilled through soil and rock layers into an aquifer" xmlns="http://www.w3.org/2000/svg">
<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0B2A5B"/><stop offset="1" stop-color="#037DC9"/></linearGradient></defs>
<rect width="600" height="110" fill="url(#sky)"/><rect y="110" width="600" height="60" fill="#B5652E"/><rect y="170" width="600" height="70" fill="#8C4A22"/>
<rect y="240" width="600" height="80" fill="#5A6B7F"/><path d="M0 320h600v80H0z" fill="#1C4E86"/>
<g fill="#5DB3EA" opacity=".55">${Array.from({ length: 24 }, (_, i) => `<circle cx="${(i * 53) % 600 + 12}" cy="${335 + (i * 17) % 55}" r="${3 + (i % 3)}"/>`).join('')}</g>
<g stroke="#fff" stroke-opacity=".15">${Array.from({ length: 12 }, (_, i) => `<path d="M${i * 55} 250l30 60"/>`).join('')}</g>
<rect x="286" y="60" width="28" height="330" fill="#E8EEF5" stroke="#0B2A5B" stroke-width="3"/><rect x="294" y="330" width="12" height="40" fill="#037DC9"/>
<path d="M270 110h60M262 60h76l-10-30h-56z" stroke="#fff" stroke-width="4" fill="none"/><path d="M300 30V8" stroke="#fff" stroke-width="4"/>
<g font-family="Montserrat,Arial" font-size="15" font-weight="700" fill="#fff"><text x="24" y="146">TOPSOIL</text><text x="24" y="212">WEATHERED ZONE</text><text x="24" y="286">FRACTURED ROCK</text><text x="24" y="362">AQUIFER</text></g>
<path d="M330 350c40 0 60-20 100-20s60 20 100 20" stroke="#fff" stroke-width="3" fill="none" stroke-dasharray="6 6"/>
</svg>`;

const pages = {};

pages['index.html'] = { title: `${C.name} | Geotechnical & Groundwater Engineering, Limpopo`, desc: 'Potlako Geotechnical Solutions (PGS) provides geotechnical investigations, groundwater surveys, borehole drilling and hydrogeological services to mining, construction, agricultural and industrial clients in South Africa.', page: 'home', body: `
<section class="hero"><div class="wrap">
  <div class="hero-copy">
    <img class="hero-logo" src="/assets/img/brand/pgs-logo.png" alt="Potlako Geotechnical Solutions" width="510" height="305">
    <h1><em>Engineering the Ground.</em> Securing the Future.</h1>
    <p class="hero-lead">Geotechnical investigations, groundwater exploration, borehole drilling and hydrogeological services for mining, construction, agricultural, industrial, commercial and residential clients.</p>
    <div class="hero-ctas"><a class="btn btn-primary" href="/services.html">Explore Our Services</a><a class="btn btn-outline" href="/quote.html">Request a Quote</a></div>
  </div>
  <div class="hero-visual">
    <div class="hero-photo"><img src="/assets/img/team/pgs-team.jpg" alt="Two members of the PGS team on site in branded PGS safety vests" width="840" height="590" fetchpriority="high"></div>
    <div class="hero-inset"><img src="/assets/img/team/field-team-dcp.jpg" alt="PGS field team carrying out a DCP test" width="720" height="960"></div>
    <div class="hero-badge">Established<span>${C.established}</span></div>
  </div>
</div></section>

<section class="section"><div class="wrap grid-2">
  <div class="img-stack reveal"><img class="main" src="/assets/img/projects/eaglescrest-tp01-samples.jpg" alt="Soil and rock samples from test pit TP01 at Eagles Crest Estate" width="960" height="1280" loading="lazy"><img class="sub" src="/assets/img/team/soil-profiling.jpg" alt="PGS team member measuring a soil profile in a test pit" width="960" height="1280" loading="lazy"></div>
  <div class="reveal"><span class="eyebrow">Who we are</span><h2>Ground and groundwater expertise you can build on</h2>
    <p class="lead">Potlako Geotechnical Solutions (PGS) is a South African engineering company specialising in geotechnical investigations, groundwater exploration, borehole drilling and hydrogeological services.</p>
    <p>Using geophysical technology and industry best practice, we deliver accurate data and practical recommendations that support informed decisions on infrastructure development, water resource management and environmental sustainability.</p>
    <ul class="check-list"><li>Field investigations with traceable, well-documented test positions</li><li>One partner for both geotechnical and groundwater work</li><li>Practical recommendations, not just raw data</li></ul>
    <a class="link-arrow" href="/about.html">More about PGS</a></div>
</div></section>

<section class="section section-alt"><div class="wrap">
  <div class="sec-head center reveal"><span class="eyebrow">What we do</span><h2>Our services</h2><p class="lead">Three service lines covering everything from the first test pit to a working borehole.</p></div>
  <div class="grid-3">
    <div class="pillar reveal"><div class="ico-wrap">${icon('layers')}</div><h3>Geotechnical Services</h3><p>Understanding the ground. Building with confidence.</p><ul class="svc-mini">${geo.map(R.serviceMini).join('')}</ul></div>
    <div class="pillar reveal"><div class="ico-wrap">${icon('drop')}</div><h3>Hydrological Services</h3><p>Water is life. We find it, test it, and deliver it.</p><ul class="svc-mini">${hyd.slice(0, 6).map(R.serviceMini).join('')}<li><a href="/services.html#hydrological">${icon('swap')}<span>+ ${hyd.length - 6} more hydrological services</span></a></li></ul></div>
    <div class="pillar reveal"><div class="ico-wrap">${icon('search')}</div><h3>Borehole Water Survey</h3><p>Accurate data. Reliable results. Informed decisions.</p><p>${esc(sur[0].description)}</p><a class="link-arrow" href="/services.html#borehole-water-survey">About the survey</a></div>
  </div>
  <p class="center" style="margin-top:36px"><a class="btn btn-primary" href="/services.html">View all services</a></p>
</div></section>

<section class="section section-dark"><div class="wrap">
  <div class="sec-head reveal"><span class="eyebrow">Why choose PGS</span><h2>Built on accuracy, safety and accountability</h2></div>
  <div class="grid-4">
    <div class="pillar reveal"><div class="ico-wrap">${SVG.shield}</div><h3>Accurate &amp; Reliable</h3><p>Every test position is labelled, photographed and logged, so results are traceable to the exact point on site.</p></div>
    <div class="pillar reveal"><div class="ico-wrap">${SVG.users}</div><h3>Hands-on Team</h3><p>Our team works in the field, on every site, from excavation and testing through to reporting.</p></div>
    <div class="pillar reveal"><div class="ico-wrap">${SVG.gear}</div><h3>Modern Equipment</h3><p>Geophysical and in-situ testing equipment for deeper insight into what lies beneath your site.</p></div>
    <div class="pillar reveal"><div class="ico-wrap">${SVG.leaf}</div><h3>Safety &amp; Environment</h3><p>We care about people and the planet, working safely and responsibly on every site.</p></div>
  </div>
  <div class="stats reveal" style="margin-top:46px">
    <div class="stat"><b>${C.established}</b><span>Year established</span></div>
    <div class="stat"><b>${D.services.length}</b><span>Specialist services offered</span></div>
    <div class="stat"><b>2</b><span>Service divisions: geotechnical &amp; hydrological</span></div>
    <div class="stat"><b>2</b><span>Provinces with recent fieldwork: Limpopo &amp; Mpumalanga</span></div>
  </div>
</div></section>

<section class="section"><div class="wrap">
  <div class="sec-head reveal"><span class="eyebrow">Featured projects</span><h2>Recent fieldwork</h2><p class="lead">A selection of recent geotechnical investigations completed by PGS.</p></div>
  <div class="proj-grid" data-projects="featured">${D.projects.slice(0, 3).map(R.projectCard).join('') + (D.projects.length < 3 ? R.projectCta() : '')}</div>
  <p style="margin-top:30px"><a class="link-arrow" href="/projects.html">View the full project portfolio</a></p>
</div></section>
${ctaBand}` };

pages['about.html'] = { title: `About Us | ${C.name}`, desc: 'Learn about Potlako Geotechnical Solutions (PGS): our history since 2021, mission, vision and values.', page: 'about', body: `
${pageHero('About Potlako Geotechnical Solutions', 'A South African engineering company focused on the ground beneath your project and the water within it.', 'About Us', '/assets/img/projects/eaglescrest-tp01-pit.jpg')}
<section class="section"><div class="wrap grid-2">
  <div class="reveal"><span class="eyebrow">Who we are</span><h2>Engineering the ground since ${C.established}</h2>
    <p class="lead">Potlako Geotechnical Solutions (PGS) is a South African engineering company specialising in geotechnical investigations, groundwater exploration, borehole drilling and hydrogeological services.</p>
    <p>We provide innovative, cost-effective and reliable solutions to clients in the mining, construction, agriculture, industrial, commercial and residential sectors.</p>
    <p>Using advanced geophysical technology and industry best practices, we deliver accurate data and practical recommendations that support informed decision-making for infrastructure development, water resource management and environmental sustainability.</p>
    <p>At PGS, we are committed to professionalism, technical excellence, safety, quality and customer satisfaction.</p></div>
  <div class="img-stack reveal"><img class="main" src="/assets/img/team/pgs-team.jpg" alt="The PGS team on site" width="840" height="590" loading="lazy"><img class="sub" src="/assets/img/team/soil-profiling.jpg" alt="Soil profiling in a test pit" width="960" height="1280" loading="lazy"></div>
</div></section>
<section class="section section-alt"><div class="wrap">
  <div class="sec-head reveal"><span class="eyebrow">Our history</span><h2>From Limpopo, for South Africa</h2></div>
  <div class="grid-2" style="align-items:start">
    <div class="reveal"><p>PGS was registered in ${C.established} in Limpopo with a clear purpose: to give developers, landowners and industry access to dependable ground and groundwater information close to where they work.</p>
    <p>Today the company offers a combined geotechnical and hydrological service, from test pits, soil profiling and in-situ testing through to groundwater surveys, borehole drilling, pump installation and water-quality testing.</p>
    <p>In 2026 PGS completed geotechnical fieldwork at The Heads Estate in Lydenburg, Mpumalanga, and at Eagles Crest Estate in Bendor, Polokwane, Limpopo.</p></div>
    <div class="reveal"><table class="facts"><caption class="sr-only">Company details</caption><tbody>
      <tr><th scope="row">Registered name</th><td>${esc(C.name)}</td></tr>
      <tr><th scope="row">Established</th><td>${C.established}</td></tr>
      <tr><th scope="row">Company registration</th><td data-ci="registration_no">${esc(C.registration_no)}</td></tr>
      <tr><th scope="row">Tax reference</th><td data-ci="tax_reference">${esc(C.tax_reference)}</td></tr>
      <tr><th scope="row">Head office</th><td data-ci="address">${esc(C.address)}</td></tr></tbody></table></div>
  </div>
</div></section>
<section class="section"><div class="wrap grid-2" style="align-items:stretch">
  <div class="mv reveal"><span class="eyebrow">Our mission</span><h3>Mission</h3><p class="mb-0">To become South Africa’s preferred provider of geotechnical and hydrogeological solutions through innovation, excellence and sustainable service delivery.</p></div>
  <div class="mv reveal"><span class="eyebrow">Our vision</span><h3>Vision</h3><p class="mb-0">To provide reliable, accurate and environmentally responsible geotechnical engineering and groundwater solutions while building lasting relationships with our clients through quality service and integrity.</p></div>
</div></section>
<section class="section section-alt"><div class="wrap">
  <div class="sec-head center reveal"><span class="eyebrow">Our values</span><h2>What we stand for</h2></div>
  <div class="values">
    <div class="value reveal">${SVG.shield}<h3>Integrity</h3></div>
    <div class="value reveal">${SVG.medal}<h3>Professionalism</h3></div>
    <div class="value reveal">${SVG.users}<h3>Safety First</h3></div>
    <div class="value reveal">${SVG.star}<h3>Customer Satisfaction</h3></div>
    <div class="value reveal">${SVG.leaf}<h3>Environmental Responsibility</h3></div>
  </div>
</div></section>
${ctaBand}` };

pages['services.html'] = { title: `Our Services | Geotechnical, Hydrological & Borehole Water Survey | PGS`, desc: 'Geotechnical investigations, soil profiling, sampling, groundwater geophysical surveys, borehole siting, drilling, yield testing, rehabilitation, pump installation and water quality testing.', page: 'services', body: `
${pageHero('Our Services', 'Geotechnical and hydrological services delivered by one accountable team.', 'Our Services', '/assets/img/team/field-team-dcp.jpg')}
<nav class="subnav" aria-label="Service categories"><div class="wrap"><a href="#geotechnical">Geotechnical Services</a><a href="#hydrological">Hydrological Services</a><a href="#borehole-water-survey">Borehole Water Survey</a></div></nav>
<section class="section" id="geotechnical" style="scroll-margin-top:130px"><div class="wrap">
  <div class="sec-head reveal"><span class="eyebrow">Geotechnical services</span><h2>Understanding the ground. Building with confidence.</h2><p class="lead">Reliable information about soil and rock conditions is the foundation of every safe, cost-effective structure. Our investigations give designers and developers the facts they need.</p></div>
  <div class="svc-grid" data-services="geotechnical">${geo.map(R.serviceCard).join('')}</div>
</div></section>
<section class="section section-alt" id="hydrological" style="scroll-margin-top:130px"><div class="wrap">
  <div class="cat-head"><div class="reveal"><span class="eyebrow">Hydrological services</span><h2>Water is life. We find it, test it, and deliver it.</h2><p class="lead">From locating groundwater to keeping your borehole and pump performing, PGS supports the full life cycle of your water supply.</p></div>
  <div class="illus reveal">${groundSvg}</div></div>
  <div class="svc-grid" data-services="hydrological">${hyd.map(R.serviceCard).join('')}</div>
</div></section>
<section class="section"><div class="wrap">
  <div class="sec-head reveal"><span class="eyebrow">Borehole water survey</span><h2>Accurate data. Reliable results. Informed decisions.</h2></div>
  <div class="svc-grid" data-services="survey">${sur.map(R.serviceCard).join('')}</div>
</div></section>
${ctaBand}` };

pages['projects.html'] = { title: `Project Portfolio | ${C.name}`, desc: 'Recent geotechnical and groundwater projects completed by Potlako Geotechnical Solutions in Limpopo and Mpumalanga.', page: 'projects', body: `
${pageHero('Project Portfolio', 'Selected fieldwork completed by the PGS team. Select a photograph to view the project gallery.', 'Projects', '/assets/img/projects/heads-tp01.jpg')}
<section class="section"><div class="wrap">
  <div class="proj-grid" data-projects="all">${D.projects.map(R.projectCard).join('')}</div>
</div></section>
<section class="section section-alt"><div class="wrap">
  <div class="sec-head reveal"><span class="eyebrow">In the field</span><h2>Our team at work</h2></div>
  <div class="gallery">${D.fieldwork.map(f => `<figure class="reveal"><img src="${f.image_url}" alt="${esc(f.caption)}" loading="lazy" width="600" height="750"><figcaption>${esc(f.caption)}</figcaption></figure>`).join('')}</div>
</div></section>
${ctaBand}` };

pages['team.html'] = { title: `Our Team | ${C.name}`, desc: 'Meet the field team behind Potlako Geotechnical Solutions.', page: 'team', body: `
${pageHero('Our Team', 'The people who carry out our fieldwork, testing and reporting.', 'Our Team', '/assets/img/team/pgs-team.jpg')}
<section class="section"><div class="wrap grid-2">
  <div class="reveal"><img src="/assets/img/team/pgs-team.jpg" alt="Two PGS team members on site in branded safety vests" width="840" height="590" style="border-radius:14px;box-shadow:var(--shadow)"></div>
  <div class="reveal"><span class="eyebrow">People first</span><h2>A hands-on, field-based team</h2><p class="lead">At PGS the people who plan your investigation are the same people on site, excavating, testing, logging and sampling.</p><p>We work safely, wear the correct personal protective equipment and document every test position so that our results can be trusted.</p></div>
</div></section>
<section class="section section-alt" data-team-section hidden><div class="wrap">
  <div class="sec-head reveal"><span class="eyebrow">Meet the team</span><h2>Team profiles</h2></div>
  <div class="team-grid" data-team></div>
</div></section>
<section class="section"><div class="wrap">
  <div class="sec-head reveal"><span class="eyebrow">In the field</span><h2>Our team at work</h2></div>
  <div class="gallery">${D.fieldwork.map(f => `<figure class="reveal"><img src="${f.image_url}" alt="${esc(f.caption)}" loading="lazy" width="600" height="750"><figcaption>${esc(f.caption)}</figcaption></figure>`).join('')}</div>
</div></section>
${ctaBand}` };

const serviceOptions = ['Geotechnical Services', ...geo.map(s => s.title)].map((t, i) => i === 0 ? `<optgroup label="${t}">` : `<option>${esc(t)}</option>`).join('') + '</optgroup>' +
  `<optgroup label="Hydrological Services">${hyd.map(s => `<option>${esc(s.title)}</option>`).join('')}</optgroup>` +
  `<optgroup label="Survey">${sur.map(s => `<option>${esc(s.title)}</option>`).join('')}</optgroup><option>Other / not sure</option>`;

const alertBox = `<div class="form-status" role="status" aria-live="polite"></div>`;
pages['quote.html'] = { title: `Request a Quote | ${C.name}`, desc: 'Request a quotation from Potlako Geotechnical Solutions for geotechnical investigations, borehole surveys, drilling and hydrological services.', page: 'quote', body: `
${pageHero('Request a Quote', 'Tell us about your project. Fields marked * are required.', 'Request a Quote', '/assets/img/projects/heads-dcp02.jpg')}
<section class="section section-alt"><div class="wrap grid-2" style="align-items:start;grid-template-columns:1.5fr 1fr">
  <div class="form-card">
    <form id="quote-form" data-form="quote" novalidate>
      ${alertBox}
      <div class="form-grid">
        <div class="field"><label for="q-name">Full name <span class="req">*</span></label><input id="q-name" name="full_name" autocomplete="name" maxlength="120" required><p class="err">Please enter your full name.</p></div>
        <div class="field"><label for="q-company">Company name <span class="req">*</span></label><input id="q-company" name="company_name" autocomplete="organization" maxlength="160" required><p class="err">Please enter your company name, or "Private" if this is a personal project.</p></div>
        <div class="field"><label for="q-email">Email address <span class="req">*</span></label><input id="q-email" name="email" type="email" autocomplete="email" maxlength="160" required><p class="err">Please enter a valid email address.</p></div>
        <div class="field"><label for="q-phone">Contact number <span class="req">*</span></label><input id="q-phone" name="phone" type="tel" autocomplete="tel" maxlength="20" required placeholder="e.g. 071 234 5678"><p class="err">Please enter a valid contact number.</p></div>
        <div class="field"><label for="q-service">Service required <span class="req">*</span></label><select id="q-service" name="service" required><option value="">Select a service…</option>${serviceOptions}</select><p class="err">Please select a service.</p></div>
        <div class="field"><label for="q-location">Project location <span class="req">*</span></label><input id="q-location" name="location" maxlength="200" required placeholder="Town, estate, farm or erf number"><p class="err">Please enter the project location.</p></div>
        <div class="field full"><label for="q-desc">Project description <span class="req">*</span></label><textarea id="q-desc" name="message" maxlength="4000" required placeholder="Describe the site, the purpose of the work and any deadlines."></textarea><p class="err">Please describe your project (at least 20 characters).</p></div>
        <div class="field full"><label for="q-file">Supporting document or photograph (optional)</label><input id="q-file" name="attachment" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx"><p class="hint">PDF, JPG, PNG, WEBP, DOC or DOCX, up to 10 MB.</p><p class="err">Please choose a PDF, image or Word file of 10 MB or less.</p></div>
        <div class="hp" aria-hidden="true"><label for="q-website">Leave this field empty</label><input id="q-website" name="website" tabindex="-1" autocomplete="off"></div>
        <div class="field full"><label style="font-weight:400;display:flex;gap:10px;align-items:flex-start"><input type="checkbox" name="consent" required style="width:auto;margin-top:5px"> <span>I agree that PGS may use these details to respond to my enquiry. <span class="req">*</span></span></label><p class="err">Please tick this box so that we may contact you.</p></div>
      </div>
      <button class="btn btn-primary" type="submit" style="margin-top:20px">Submit quote request</button>
    </form>
  </div>
  <aside class="reveal"><h2 style="font-size:1.5rem">Prefer to talk?</h2><p>Call or WhatsApp us and we will gladly discuss your project.</p>
    <ul class="contact-list">
      <li><span class="ico-wrap">${SVG.phone}</span><div><strong>Telephone</strong><a data-ci="phone_primary" data-ci-href="tel" href="${tel(C.phone_primary)}">${esc(C.phone_primary)}</a><br><a data-ci="phone_secondary" data-ci-href="tel" href="${tel(C.phone_secondary)}">${esc(C.phone_secondary)}</a></div></li>
      <li><span class="ico-wrap">${SVG.mail}</span><div><strong>Email</strong><a data-ci="email" data-ci-href="mailto" href="mailto:${C.email}">${esc(C.email)}</a></div></li>
    </ul></aside>
</div></section>` };

pages['contact.html'] = { title: `Contact Us | ${C.name}`, desc: 'Contact Potlako Geotechnical Solutions by phone, WhatsApp or email. Based in Ga-Nchabeleng, Polokwane, Limpopo.', page: 'contact', body: `
${pageHero('Contact Us', 'We would like to hear about your project.', 'Contact Us', '/assets/img/projects/eaglescrest-tp03.jpg')}
<section class="section"><div class="wrap grid-2" style="align-items:start">
  <div class="reveal">
    <ul class="contact-list">
      <li><span class="ico-wrap">${SVG.phone}</span><div><strong>Telephone</strong><a data-ci="phone_primary" data-ci-href="tel" href="${tel(C.phone_primary)}">${esc(C.phone_primary)}</a> / <a data-ci="phone_secondary" data-ci-href="tel" href="${tel(C.phone_secondary)}">${esc(C.phone_secondary)}</a></div></li>
      <li><span class="ico-wrap" style="background:#25D366">${SVG.wa.replace('<svg', '<svg class="ico"')}</span><div><strong>WhatsApp</strong><a data-ci="whatsapp_number" data-ci-href="wa" data-ci-keep href="${wa(C.whatsapp_number)}" target="_blank" rel="noopener">Chat with us on WhatsApp</a></div></li>
      <li><span class="ico-wrap">${SVG.mail}</span><div><strong>Email</strong><a data-ci="email" data-ci-href="mailto" href="mailto:${C.email}">${esc(C.email)}</a></div></li>
      <li><span class="ico-wrap">${SVG.pin}</span><div><strong>Physical address</strong><span data-ci="address">${esc(C.address)}</span><br><a href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(C.map_query)}" target="_blank" rel="noopener">Get directions</a></div></li>
    </ul>
    <iframe class="map" style="margin-top:20px" title="Map showing Ga-Nchabeleng, Limpopo" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=${encodeURIComponent(C.map_query)}&amp;output=embed"></iframe>
  </div>
  <div class="form-card">
    <h2 style="font-size:1.5rem">Send us a message</h2>
    <form id="contact-form" data-form="contact" novalidate>
      ${alertBox}
      <div class="form-grid">
        <div class="field"><label for="c-name">Full name <span class="req">*</span></label><input id="c-name" name="full_name" autocomplete="name" maxlength="120" required><p class="err">Please enter your full name.</p></div>
        <div class="field"><label for="c-company">Company name</label><input id="c-company" name="company_name" autocomplete="organization" maxlength="160"></div>
        <div class="field"><label for="c-email">Email address <span class="req">*</span></label><input id="c-email" name="email" type="email" autocomplete="email" maxlength="160" required><p class="err">Please enter a valid email address.</p></div>
        <div class="field"><label for="c-phone">Contact number <span class="req">*</span></label><input id="c-phone" name="phone" type="tel" autocomplete="tel" maxlength="20" required><p class="err">Please enter a valid contact number.</p></div>
        <div class="field full"><label for="c-subject">Subject <span class="req">*</span></label><input id="c-subject" name="subject" maxlength="200" required><p class="err">Please enter a subject.</p></div>
        <div class="field full"><label for="c-msg">Message <span class="req">*</span></label><textarea id="c-msg" name="message" maxlength="4000" required></textarea><p class="err">Please enter your message (at least 20 characters).</p></div>
        <div class="hp" aria-hidden="true"><label for="c-website">Leave this field empty</label><input id="c-website" name="website" tabindex="-1" autocomplete="off"></div>
        <div class="field full"><label style="font-weight:400;display:flex;gap:10px;align-items:flex-start"><input type="checkbox" name="consent" required style="width:auto;margin-top:5px"> <span>I agree that PGS may use these details to respond to my enquiry. <span class="req">*</span></span></label><p class="err">Please tick this box so that we may contact you.</p></div>
      </div>
      <button class="btn btn-primary" type="submit" style="margin-top:20px">Send message</button>
    </form>
  </div>
</div></section>` };

pages['404.html'] = { title: `Page not found | ${C.name}`, desc: 'The page you requested could not be found.', page: '404', noindex: true, body: `
<section class="section"><div class="wrap center"><span class="eyebrow">Error 404</span><h1>We could not find that page</h1><p class="lead">The page may have moved. Try one of these instead:</p><p><a class="btn btn-primary" href="/">Home</a> <a class="btn btn-outline" href="/services.html">Our Services</a> <a class="btn btn-outline" href="/contact.html">Contact Us</a></p></div></section>` };

for (const [file, p] of Object.entries(pages)) {
  const pathName = file === 'index.html' ? '/' : '/' + file;
  fs.writeFileSync(path.join(ROOT, file), head({ ...p, pathName }) + '\n' + header(p.page) + p.body + '\n' + footer(p.page));
}

// Admin shell (UI built by admin.js)
fs.writeFileSync(path.join(ROOT, 'admin/index.html'), `<!doctype html>
<html lang="en-ZA"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Admin | ${esc(C.name)}</title><meta name="robots" content="noindex, nofollow">
<link rel="icon" href="/favicon.ico" sizes="any"><link rel="stylesheet" href="/assets/css/styles.css?v=${VER}"><link rel="stylesheet" href="/assets/css/admin.css?v=${VER}">
</head><body class="admin-body"><div id="admin-app" aria-live="polite"><p class="adm-loading">Loading…</p></div>
<script src="/assets/js/config.js?v=${VER}"></script><script src="/assets/js/data.js?v=${VER}"></script><script src="/assets/js/render.js?v=${VER}"></script><script src="/assets/js/admin.js?v=${VER}"></script></body></html>`);

// SEO files
const urls = ['/', '/about.html', '/services.html', '/projects.html', '/team.html', '/quote.html', '/contact.html'];
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${SITE_URL}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(ROOT, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /admin/\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);
fs.writeFileSync(path.join(ROOT, 'site.webmanifest'), JSON.stringify({ name: C.name, short_name: 'PGS', start_url: '/', display: 'standalone', background_color: '#ffffff', theme_color: '#0B2A5B', icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }] }, null, 2));
console.log('Built', Object.keys(pages).length + 1, 'pages for', SITE_URL);
