// Renders every page in every language from locales/*.json. No dependencies.
// Usage: node src/build.mjs
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATEGORIES, LANGUAGES, QUESTIONS, YESNO, LIMITS } from '../public/js/schema.js';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));

const SITE = 'https://ai.dominikphotofficial.lt';
const EMAIL = 'ai@dominikphotofficial.lt';
const LANG_NAMES = { en: 'English', lt: 'Lietuvių', ru: 'Русский' };
const LOGO_SRC = '/assets/aistudio/Generated_Image_December_12__2026_-_2_39PM__1__a70af90e.png';
const PROJECTS = [
  {
    domain: 'azuolynasfilmfestival.lt',
    image: '/assets/aistudio/IMG_7461_f6293504.png',
    frameClass: 'media-box--16x9 media-box--festival',
    device: 'browser',
    num: '01',
    label: 'AISFF · Film Festival',
  },
  {
    domain: 'corporation.dominikphotofficial.lt',
    image: '/assets/aistudio/IMG_7462_b475bcbf.png',
    frameClass: 'media-box--corp',
    device: 'mobile',
    num: '02',
    label: 'DP | Corporation',
  },
];
const locales = Object.fromEntries(
  LANGUAGES.map((l) => [l, JSON.parse(readFileSync(`locales/${l}.json`, 'utf8'))]),
);

// Fail the build if a translation is missing or has a different shape.
function compare(a, b, path) {
  if (typeof a !== typeof b || Array.isArray(a) !== Array.isArray(b)) throw new Error(`Mismatch at ${path}`);
  if (typeof a === 'string') { if (!b.trim()) throw new Error(`Empty string at ${path}`); return; }
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const key of keys) {
    if (!(key in a) || !(key in b)) throw new Error(`Missing key ${path}.${key}`);
    compare(a[key], b[key], `${path}.${key}`);
  }
}
LANGUAGES.forEach((l) => compare(locales.en, locales[l], l));

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const rich = (s) => esc(s)
  .replace(/\[[^\]]+\]/g, (m) => `<mark>${m}</mark>`)
  .replace(/ai@dominikphotofficial\.lt/g, `<a href="mailto:${EMAIL}">${EMAIL}</a>`);
const map = (list, fn) => list.map(fn).join('\n');
const prefix = (l) => (l === 'en' ? '' : `/${l}`);
const url = (l, path) => `${prefix(l)}/${path}`;

const BOOT = "document.documentElement.classList.add('js')";
const BOOT_HASH = createHash('sha256').update(BOOT).digest('base64');
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'sha256-${BOOT_HASH}'`,
  "connect-src 'self' https://*.cloudfunctions.net https://*.run.app",
  "img-src 'self' data:",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ');

function head(l, t, { path, title, description, noindex }) {
  const canonical = `${SITE}${url(l, path)}`;
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'AI Development',
    url: canonical,
    inLanguage: l,
    description: t.meta.description,
    creator: { '@type': 'Person', name: 'Dominik Šuškevič' },
  };
  return `<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="strict-origin-when-cross-origin">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${canonical}">
${map(LANGUAGES, (x) => `<link rel="alternate" hreflang="${x}" href="${SITE}${url(x, path)}">`)}
<link rel="alternate" hreflang="x-default" href="${SITE}${url('en', path)}">`}
<meta property="og:type" content="website">
<meta property="og:site_name" content="AI Development">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:locale" content="${t.meta.ogLocale}">
<meta property="og:image" content="${SITE}/images/og-${l}.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(t.hero.title.join(' '))}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${SITE}/images/og-${l}.png">
<meta name="theme-color" content="#f4f5f2">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/icons/icon-192.png" type="image/png">
<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="preload" href="/fonts/jost-${l === 'ru' ? 'cyrillic' : 'latin'}-700-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/manrope-${l === 'ru' ? 'cyrillic' : 'latin'}-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
${map(['reset', 'variables', 'typography', 'layout', 'components', 'stage', 'responsive'], (n) => `<link rel="stylesheet" href="/css/${n}.css">`)}
<script>${BOOT}</script>
<script type="module" src="/js/main.js"></script>
${path === '' ? `<script type="application/ld+json">${JSON.stringify(ld)}</script>` : ''}
</head>`;
}

function header(l, t, path) {
  const home = url(l, '');
  const nav = [['about', 'about'], ['what-we-do', 'work'], ['how-it-works', 'process'], ['projects', 'projects'], ['faq', 'faq']];
  return `<a class="skip" href="#main">${esc(t.ui.skip)}</a>
<header class="site-header">
<div class="wrap header-row">
<a class="wordmark" href="${home}" title="AI Development"><span class="brand-mark" aria-hidden="true"><img src="${LOGO_SRC}" alt=""></span><span>AI WebDev</span></a>
<button class="nav-toggle btn btn--ghost btn--small" type="button" aria-expanded="false" aria-controls="site-nav" data-open="${esc(t.ui.menu)}" data-close="${esc(t.ui.close)}">${esc(t.ui.menu)}</button>
<div class="site-nav" id="site-nav">
<nav aria-label="${esc(t.ui.mainNav)}"><ul class="nav-list">
${map(nav, ([id, key]) => `<li><a href="${path === '' ? '' : home}#${id}">${esc(t.nav[key])}</a></li>`)}
</ul></nav>
<div class="header-actions">
<nav aria-label="${esc(t.ui.language)}"><ul class="lang">
${map(LANGUAGES, (x) => `<li><a href="${url(x, path)}" lang="${x}" hreflang="${x}" title="${LANG_NAMES[x]}"${x === l ? ' aria-current="true"' : ''}>${x.toUpperCase()}</a></li>`)}
</ul></nav>
<a class="btn btn--small" href="${url(l, 'pages/start.html')}">${esc(t.ui.start)}</a>
</div>
</div>
</div>
</header>`;
}

const footer = (l, t) => `<footer class="site-footer">
<div class="wrap">
<p class="footer-sign" aria-hidden="true"><span class="brand-mark"><img src="${LOGO_SRC}" alt=""></span><span>AI WebDev</span></p>
<div class="footer-row">
<p>${esc(t.footer.by)} ${esc(t.footer.nocookies)}</p>
<nav aria-label="${esc(t.ui.footerNav)}"><ul>
<li><a href="${url(l, 'pages/privacy.html')}">${esc(t.footer.privacy)}</a></li>
<li><a href="${url(l, 'pages/terms.html')}">${esc(t.footer.terms)}</a></li>
<li><a href="mailto:${EMAIL}">${EMAIL}</a></li>
</ul></nav>
</div>
</div>
</footer>`;

const page = (l, t, meta, body) => `<!doctype html>
<html lang="${l}">
${head(l, t, meta)}
<body id="top">
${header(l, t, meta.path)}
<main id="main">
${body}
</main>
${footer(l, t)}
</body>
</html>
`;

const sectionHead = (title, lead) => `<div class="section-head" data-reveal><h2>${esc(title)}</h2>${lead ? `<p class="lead muted">${esc(lead)}</p>` : ''}</div>`;

// One small page drawn in seven states. CSS does the drawing; process.js picks the state.
const miniPage = (t) => `<div class="mini">
<div class="m m-nav"><i></i><i></i><i></i></div>
<div class="m m-title">${esc(t.stage.name)}</div>
<div class="m m-text"><i></i><i></i><i></i></div>
<div class="m m-image"></div>
<div class="m m-cols"><i></i><i></i><i></i></div>
<div class="m m-button"></div>
</div>`;

const stage = (t) => `<div class="stage" data-stage="7" aria-hidden="true">
<div class="win"><div class="win-bar"><i></i><i></i><i></i><span>${esc(t.stage.domain)}</span></div>${miniPage(t)}</div>
<div class="phone">${miniPage(t)}</div>
<p class="idea">${esc(t.stage.idea)}</p>
<p class="pin">✓</p>
<p class="owned">${esc(t.stage.owned)}</p>
</div>`;

const home = (l, t) => `<section class="hero wrap" aria-labelledby="hero-title">
<div class="hero-split">
<div class="hero-copy">
<div>
<p class="hero-kicker">AI WebDev · Intelligent Web Solutions</p>
<h1 id="hero-title">${map(t.hero.title, (line) => `<span>${esc(line)} </span>`)}</h1>
</div>
<div class="hero-lead-wrap">
<p class="lead">${esc(t.hero.lead)}</p>
<div class="actions">
<a class="btn" href="${url(l, 'pages/start.html')}">${esc(t.ui.start)}</a>
<a class="btn btn--ghost" href="#initiative">${esc(t.hero.secondary)}</a>
</div>
</div>
</div>
<figure class="hero-frame">
<div class="media-box"><img src="/images/hero-studio.jpg" alt="${esc(t.hero.title.join(' '))}" referrerpolicy="no-referrer"></div>
<figcaption class="hero-logo-band">
<div class="hero-logo-frame"><img src="${LOGO_SRC}" alt="AI WebDev — Intelligent Web Solutions" referrerpolicy="no-referrer"></div>
<div class="hero-logo-meta"><strong>AI WebDev</strong><p class="hero-note">${esc(t.hero.note)}</p></div>
</figcaption>
</figure>
</div>
<ul class="hero-ledger" aria-label="${esc(t.initiative.isTitle)}">
${map(t.initiative.is.slice(0, 3), (item, i) => `<li><span class="ledger-num">0${i + 1}</span><strong>${esc(item)}</strong></li>`)}
</ul>
</section>

<section class="section section--alt" id="initiative">
<div class="wrap">
<div class="grid" data-reveal>
<h2 class="col-5">${esc(t.initiative.title)}</h2>
<div class="col-7-end stack"><p class="statement">${esc(t.initiative.lead)}</p><p class="muted">${esc(t.initiative.body)}</p></div>
</div>
<div class="lists">
<div data-reveal data-delay="0"><h3>${esc(t.initiative.isTitle)}</h3><ul class="is">${map(t.initiative.is, (x) => `<li>${esc(x)}</li>`)}</ul></div>
<div data-reveal data-delay="90"><h3>${esc(t.initiative.isNotTitle)}</h3><ul class="not">${map(t.initiative.isNot, (x) => `<li>${esc(x)}</li>`)}</ul></div>
</div>
</div>
</section>

<section class="section" id="what-we-do">
<div class="wrap">
${sectionHead(t.work.title, t.work.lead)}
<ul class="index">
${map(t.work.items, ([name, text], i) => `<li data-reveal data-delay="${(i % 4) * 55}"><div class="index-head"><h3>${esc(name)}</h3></div><p>${esc(text)}</p></li>`)}
</ul>
</div>
</section>

<section class="section process" id="how-it-works">
<div class="wrap">
${sectionHead(t.process.title, t.process.lead)}
<div class="process-grid">
<figure class="stage-wrap">
${stage(t)}
<figcaption class="small muted">${esc(t.stage.caption)}</figcaption>
</figure>
<ol class="steps">
${map(t.process.steps, ([name, text]) => `<li><div><h3>${esc(name)}</h3><p>${esc(text)}</p></div></li>`)}
</ol>
</div>
</div>
</section>

<section class="section section--pine" id="ownership">
<div class="wrap">
${sectionHead(t.ownership.title, t.ownership.lead)}
<div class="ownership-grid">
<ul class="handover">${map(t.ownership.items, (x, i) => `<li data-reveal data-delay="${(i % 4) * 55}">${esc(x)}</li>`)}</ul>
<div class="control" data-reveal data-delay="90"><h3>${esc(t.ownership.controlTitle)}</h3><p>${esc(t.ownership.control)}</p></div>
</div>
</div>
</section>

<section class="section" id="projects">
<div class="wrap">
${sectionHead(t.projects.title, t.projects.lead)}
<div class="projects">
${map(PROJECTS, ({ domain, image, frameClass, device, num, label }, i) => {
  const media = `<div class="media-box ${frameClass}"><img src="${image}" alt="${esc(label)} — ${esc(domain)}" referrerpolicy="no-referrer" loading="lazy"></div>`;
  const framed = device === 'browser'
    ? `<div class="browser-frame"><div class="browser-bar" aria-hidden="true"><i></i><i></i><i></i><span>${esc(domain)}</span></div>${media}</div>`
    : `<div class="mobile-frame">${media}</div>`;
  return `<article class="project" data-reveal data-delay="${i * 90}">
<figure><div class="showcase-frame">${framed}</div></figure>
<div class="project-meta"><span>${num}</span><span aria-hidden="true">·</span><span>${esc(label)}</span></div>
<h3>${domain.replace(/\./g, '.<wbr>')}</h3>
<p>${esc(t.projects.desc)}</p>
<a class="project-link" href="https://${domain}" rel="noopener">${esc(t.projects.visit)} <span aria-hidden="true">↗</span><span class="trap"> ${domain}</span></a>
</article>`;
})}
<article class="project-archive" data-reveal>
<div>
<h3>${esc(t.projects.moreTitle)}</h3>
<p class="muted">${esc(t.projects.more)}</p>
</div>
<a class="btn btn--ghost btn--small" href="${url(l, 'pages/start.html')}">${esc(t.ui.start)}</a>
</article>
</div>
</div>
</section>

<section class="section section--alt" id="about">
<div class="wrap grid">
<div class="col-5" data-reveal>
<figure class="hero-frame">
<div class="media-box media-box--portrait"><img src="/images/about-studio.jpg" alt="Dominik Šuškevič" referrerpolicy="no-referrer" loading="lazy"></div>
</figure>
</div>
<div class="col-7-end stack" data-reveal data-delay="90">
<h2>${esc(t.about.title)}</h2>
<p class="statement">${esc(t.about.lead)}</p>
${map(t.about.body, (x) => `<p class="muted">${esc(x)}</p>`)}
<div class="about-logo-lockup">
<div class="about-logo-frame"><img src="${LOGO_SRC}" alt="AI WebDev — Intelligent Web Solutions" referrerpolicy="no-referrer" loading="lazy"></div>
<div class="small muted"><strong class="brand-title">AI WebDev</strong><br>Intelligent Web Solutions</div>
</div>
</div>
</div>
</section>

<section class="section" id="faq">
<div class="wrap grid">
<div class="col-5 sticky">${sectionHead(t.faq.title)}</div>
<div class="faq col-7-end">
${map(t.faq.items, ([q, a], i) => `<details data-reveal data-delay="${(i % 4) * 45}"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`)}
</div>
</div>
</section>

<section class="section" id="contact">
<div class="wrap" data-reveal>
${sectionHead(t.contact.title, t.contact.lead)}
<a class="mail-link" href="mailto:${EMAIL}">ai@<wbr>dominikphotofficial.lt</a>
<p class="muted small">${esc(t.contact.privacy)}</p>
<div class="actions"><a class="btn" href="${url(l, 'pages/start.html')}">${esc(t.ui.start)}</a></div>
</div>
</section>`;

function field(t, f, name, { type = 'text', optional = false, hint, options, autocomplete, rows } = {}) {
  const described = [hint && `${name}-hint`, `${name}-error`].filter(Boolean).join(' ');
  const limit = (LIMITS[name] ?? LIMITS.answer)[1];
  const attrs = `id="${name}" name="${name}" aria-describedby="${described}"${optional ? '' : ' required'}${autocomplete ? ` autocomplete="${autocomplete}"` : ''}`;
  let control;
  if (options) control = `<select ${attrs}>${map(options, ([v, label, selected]) => `<option value="${v}"${selected ? ' selected' : ''}>${esc(label)}</option>`)}</select>`;
  else if (rows) control = `<textarea ${attrs} rows="${rows}" maxlength="${limit}"></textarea>`;
  else control = `<input ${attrs} type="${type}" maxlength="${limit}">`;
  return `<div class="field">
<label for="${name}">${esc(f.fields[name])}${optional ? ` <span class="opt">(${esc(f.optional)})</span>` : ''}</label>
${hint ? `<p class="hint" id="${name}-hint">${esc(hint)}</p>` : ''}
${control}
<p class="error" id="${name}-error" hidden></p>
</div>`;
}

function start(l, t) {
  const f = t.form;
  const choose = ['', f.choose];
  const panel = (i, content) => `<section data-step="${i}" aria-labelledby="step-${i}"${i ? ' hidden' : ''}>
<h2 id="step-${i}" tabindex="-1">${esc(f.steps[i])}</h2>
${content}
</section>`;
  const questions = map(QUESTIONS, (q) => {
    const html = q.type === 'yesno'
      ? field(t, f, q.id, { optional: true, options: [choose, ...YESNO.map((v) => [v, f.yesno[v]])] })
      : field(t, f, q.id, { optional: true, rows: 3, hint: q.hint && f.hints[q.id] });
    return `<div data-question="${q.id}">${html}</div>`;
  });
  const { fields, steps, progress, errors, offline, sending, send, edit, empty } = f;
  const strings = JSON.stringify({ fields, steps, progress, errors, offline, sending, send, edit, empty }).replace(/</g, '\\u003c');

  return `<div class="wrap">
<div class="form-page">
<a class="crumb" href="${url(l, '')}">← ${esc(t.nav.home)}</a>
<div id="form-intro"><h1>${esc(f.title)}</h1><p class="lead muted">${esc(f.lead)}</p></div>
<noscript><p class="note">${esc(f.noscript)} <a href="mailto:${EMAIL}">${EMAIL}</a></p></noscript>
<form id="project-form" novalidate hidden>
<ol class="progress" aria-hidden="true"><li></li><li></li><li></li><li></li></ol>
<div class="step-labels" aria-hidden="true">${map(f.steps, (label, i) => `<span${i === 0 ? ' class="current"' : ''}>0${i + 1} · ${esc(label)}</span>`)}</div>
<p class="muted small" id="step-status" aria-live="polite"></p>
${panel(0, [
    field(t, f, 'name', { autocomplete: 'name' }),
    field(t, f, 'email', { type: 'email', autocomplete: 'email' }),
    field(t, f, 'language', { options: LANGUAGES.map((x) => [x, LANG_NAMES[x], x === l]) }),
    `<p class="note small muted">${esc(f.age)}</p>`,
  ].join('\n'))}
${panel(1, [
    field(t, f, 'title'),
    field(t, f, 'category', { options: [choose, ...CATEGORIES.map((c) => [c, f.categories[c]])] }),
    field(t, f, 'description', { rows: 7, hint: f.hints.description }),
  ].join('\n'))}
${panel(2, questions)}
${panel(3, `<div id="review"></div>
<p class="note small muted">${esc(f.notice)} <a href="${url(l, 'pages/privacy.html')}" target="_blank" rel="noopener">${esc(f.privacyLink)}</a></p>
<div class="field">
<div class="check"><input type="checkbox" id="consent" name="consent" aria-describedby="consent-error" required><label for="consent">${esc(f.consent)}</label></div>
<p class="error" id="consent-error" hidden></p>
</div>`)}
<div class="trap" aria-hidden="true"><label for="website">${esc(f.honeypot)}</label><input type="text" id="website" name="website" tabindex="-1" autocomplete="off"></div>
<div class="alert" id="form-alert" role="alert" tabindex="-1" hidden></div>
<div class="form-nav">
<button type="button" class="btn btn--ghost" data-back hidden>${esc(f.back)}</button>
<button type="submit" class="btn" data-next>${esc(f.next)}</button>
<button type="submit" class="btn" data-send hidden>${esc(f.send)}</button>
</div>
</form>
<section id="done" class="stack" hidden>
<h1 tabindex="-1">${esc(f.done.title)}</h1>
<p class="lead">${esc(f.done.body)}</p>
<p class="muted">${esc(f.done.reference)}</p>
<p class="reference"></p>
<p><a class="btn btn--ghost" href="${url(l, '')}">${esc(f.done.home)}</a></p>
</section>
<script type="application/json" id="strings">${strings}</script>
</div>
</div>`;
}

const legal = (l, t, doc) => `<div class="wrap doc-wrap">
<a class="crumb" href="${url(l, '')}">← ${esc(t.nav.home)}</a>
<div class="doc-grid">
<nav class="doc-toc" aria-label="${esc(doc.title)}">
<ol>
${map(doc.sections, ([h], i) => `<li><a href="#sec-${i + 1}">${esc(h)}</a></li>`)}
</ol>
</nav>
<article class="doc">
<h1>${esc(doc.title)}</h1>
<p class="muted small">${esc(doc.updated)}</p>
<p class="note">${esc(t.ui.draft)}</p>
${map(doc.sections, ([h, paragraphs], i) => `<h2 id="sec-${i + 1}">${esc(h)}</h2>${map(paragraphs, (p) => `<p>${rich(p)}</p>`)}`)}
</article>
</div>
</div>`;

function write(file, content) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
}

const sitemap = [];
for (const l of LANGUAGES) {
  const t = locales[l];
  const pages = [
    ['', t.meta.title, t.meta.description, home(l, t)],
    ['pages/start.html', t.meta.startTitle, t.meta.startDescription, start(l, t)],
    ['pages/privacy.html', t.meta.privacyTitle, t.meta.privacyDescription, legal(l, t, t.privacy)],
    ['pages/terms.html', t.meta.termsTitle, t.meta.termsDescription, legal(l, t, t.terms)],
  ];
  for (const [path, title, description, body] of pages) {
    write(`public${url(l, path || 'index.html')}`, page(l, t, { path, title, description }, body));
    sitemap.push(`${SITE}${url(l, path)}`);
  }
}

// GitHub Pages serves one 404 page for the whole site, so it offers all three languages.
write('public/404.html', page('en', locales.en, { path: '', title: locales.en.meta.notFoundTitle, description: locales.en.meta.description, noindex: true },
  `<div class="wrap not-found">${map(LANGUAGES, (l) => `<div lang="${l}"><h1>${esc(locales[l].notFound.title)}</h1><p><a class="btn btn--ghost" href="${url(l, '')}">${esc(locales[l].notFound.link)}</a></p><br><br></div>`)}</div>`)
  // Its navigation must point at the real home page, not at anchors on the 404 page.
  .replace(/href="#(top|about|what-we-do|how-it-works|projects|faq|contact)"/g, 'href="/#$1"'));

write('public/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${map(sitemap, (u) => `<url><loc>${u}</loc></url>`)}
</urlset>
`);
write('public/robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
write('public/manifest.webmanifest', JSON.stringify({
  name: 'AI WebDev', short_name: 'AI WebDev', start_url: '/', display: 'browser',
  background_color: '#f4f5f2', theme_color: '#13312a',
  icons: [192, 512].map((s) => ({ src: `/icons/icon-${s}.png`, sizes: `${s}x${s}`, type: 'image/png' })),
}, null, 2));
write('public/CNAME', 'ai.dominikphotofficial.lt\n');

mkdirSync('functions/shared', { recursive: true });
for (const file of ['schema.js', 'validation.js']) copyFileSync(`public/js/${file}`, `functions/shared/${file}`);
console.log(`Built ${sitemap.length + 1} pages.`);
