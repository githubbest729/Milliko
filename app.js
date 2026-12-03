/* ==========================================================
   Milli Centh — Portfolio PWA bootstrap (ES module)
   Self-contained: works with built-in fallbacks, and upgrades
   automatically when config.json and data/portfolio.json exist.
   ========================================================== */

const FALLBACK_CONFIG = {
  siteName: 'Milli Centh',
  siteUrl: 'https://githubbest729.github.io/Milliko/',
  basePath: '/Milliko/',
  features: { darkMode: true, animations: true, installPrompt: true, share: true }
};

const FALLBACK_DATA = {
  tagline: 'Welcome to my personal corner of the web — who I am, what I do, and what I’m proud of.',
  about: [
    'I’m Milli Centh. This portfolio is where I share a little about myself, the things I’m good at, and the work I’m proud of.',
    'Edit data/portfolio.json to replace this text, the skills, projects, timeline and testimonials with your own.'
  ],
  skills: ['Communication', 'Creativity', 'Teamwork', 'Problem solving', 'Organization'],
  highlights: [
    { icon: '✨', title: 'Creative mindset', text: 'Turning ideas into something people enjoy.' },
    { icon: '🤝', title: 'People first', text: 'Building friendly, lasting connections.' },
    { icon: '🎯', title: 'Focused', text: 'Following projects through from start to finish.' }
  ],
  projects: [
    { id: 'p1', title: 'Sample project one', summary: 'A short description of your first featured project.', description: 'Replace this with a longer description of the project, your role, and the outcome.', tags: ['Sample', 'Design'], link: '' },
    { id: 'p2', title: 'Sample project two', summary: 'A short description of your second featured project.', description: 'Replace this with a longer description of the project, your role, and the outcome.', tags: ['Sample', 'Community'], link: '' },
    { id: 'p3', title: 'Sample project three', summary: 'A short description of your third featured project.', description: 'Replace this with a longer description of the project, your role, and the outcome.', tags: ['Sample'], link: '' }
  ],
  timeline: [
    { date: '2026', title: 'Launched this portfolio', text: 'Published an installable personal site.' }
  ],
  testimonials: [
    { quote: 'Add a kind word from a friend, teacher, or colleague here.', author: 'Someone who knows you' }
  ]
};

/* ---------- tiny helpers ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

function h(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, val] of Object.entries(attrs)) {
    if (val === false || val == null) continue;
    if (key === 'class') node.className = val;
    else if (key === 'text') node.textContent = val;
    else if (key.startsWith('on') && typeof val === 'function') node.addEventListener(key.slice(2), val);
    else node.setAttribute(key, val === true ? '' : val);
  }
  for (const child of [].concat(children)) {
    if (child == null) continue;
    node.append(child.nodeType ? child : document.createTextNode(String(child)));
  }
  return node;
}

const store = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, val) { try { localStorage.setItem(key, val); } catch { /* storage unavailable */ } }
};

async function loadJSON(path, fallback) {
  try {
    const res = await fetch(new URL(path, document.baseURI), { cache: 'no-cache' });
    if (!res.ok) throw new Error(`${res.status}`);
    return await res.json();
  } catch (err) {
    console.info(`[app] ${path} unavailable, using built-in defaults.`, err.message || err);
    return fallback;
  }
}

/* ---------- toast ---------- */
function showToast(message, actions = [], { timeout = 0 } = {}) {
  const region = $('#toast-region');
  const toast = h('div', { class: 'toast', role: 'status' }, [h('p', { text: message })]);
  const close = () => toast.remove();
  for (const act of actions) {
    toast.append(h('button', {
      class: `btn ${act.primary ? 'btn--accent' : 'btn--ghost'}`,
      type: 'button',
      text: act.label,
      onclick: () => { act.onClick?.(); close(); }
    }));
  }
  region.append(toast);
  if (timeout) setTimeout(close, timeout);
  return close;
}

/* ---------- theme ---------- */
function initTheme(config) {
  const btn = $('#theme-toggle');
  if (config.features?.darkMode === false) { btn.hidden = true; return; }

  const apply = (theme) => {
    document.documentElement.setAttribute('data-theme', theme);
    const dark = theme === 'dark';
    btn.setAttribute('aria-pressed', String(dark));
    btn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    $('.icon-btn__glyph', btn).textContent = dark ? '☀️' : '🌙';
  };
  apply(document.documentElement.getAttribute('data-theme') || 'light');

  btn.addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    store.set('mc-theme', next);
    apply(next);
  });

  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', (e) => {
    if (!store.get('mc-theme')) apply(e.matches ? 'dark' : 'light');
  });
}

/* ---------- nav ---------- */
function initNav() {
  const toggle = $('#nav-toggle');
  const menu = $('#nav-menu');
  const setOpen = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.classList.toggle('is-open', open);
  };
  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });

  // highlight current section
  const links = $$('.nav__list a');
  const map = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        links.forEach((a) => a.removeAttribute('aria-current'));
        map.get(entry.target.id)?.setAttribute('aria-current', 'true');
      }
    }, { rootMargin: '-45% 0px -50% 0px' });
    map.forEach((_, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
  }
}

/* ---------- reveal ---------- */
function initReveal(config) {
  const items = $$('.reveal');
  if (config.features?.animations === false || !('IntersectionObserver' in window)) {
    items.forEach((i) => i.classList.add('is-visible'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) { entry.target.classList.add('is-visible'); io.unobserve(entry.target); }
    }
  }, { threshold: 0.08 });
  items.forEach((i) => io.observe(i));
}

/* ---------- rendering ---------- */
function renderStatic(data) {
  if (data.tagline) $('#hero-tagline').textContent = data.tagline;

  const about = $('#about-body');
  if (Array.isArray(data.about) && data.about.length) {
    about.replaceChildren(...data.about.map((t) => h('p', { text: t })));
  }

  $('#skills-list').replaceChildren(...(data.skills || []).map((s) => h('li', { text: s })));

  $('#highlights').replaceChildren(...(data.highlights || []).map((item) =>
    h('article', { class: 'card' }, [
      h('span', { class: 'card__icon', 'aria-hidden': 'true', text: item.icon || '★' }),
      h('h3', { text: item.title }),
      h('p', { text: item.text })
    ])
  ));

  $('#timeline-list').replaceChildren(...(data.timeline || []).map((t) =>
    h('li', {}, [
      h('time', { text: t.date }),
      h('h3', { text: t.title }),
      h('p', { text: t.text })
    ])
  ));

  $('#testimonials').replaceChildren(...(data.testimonials || []).map((q) =>
    h('blockquote', { class: 'quote' }, [
      h('p', { text: `“${q.quote}”` }),
      h('footer', { text: `— ${q.author}` })
    ])
  ));
}

function initProjects(projects) {
  const grid = $('#projects-grid');
  const search = $('#project-search');
  const filters = $('#project-filters');
  const status = $('#project-status');
  const modal = $('#project-modal');

  let activeTag = 'All';
  const tags = ['All', ...new Set(projects.flatMap((p) => p.tags || []))];

  const openModal = (project) => {
    $('#modal-title').textContent = project.title;
    $('#modal-desc').textContent = project.description || project.summary || '';
    $('#modal-tags').replaceChildren(...(project.tags || []).map((t) => h('li', { text: t })));
    const link = $('#modal-link');
    if (project.link) { link.href = project.link; link.hidden = false; } else { link.hidden = true; }
    if (typeof modal.showModal === 'function') modal.showModal(); else modal.setAttribute('open', '');
  };
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.close(); });

  const draw = (list) => {
    grid.replaceChildren(...list.map((p) =>
      h('article', { class: 'card' }, [
        h('h3', { text: p.title }),
        h('p', { text: p.summary }),
        h('ul', { class: 'card__tags', 'aria-label': 'Tags' }, (p.tags || []).map((t) => h('li', { text: t }))),
        h('button', { class: 'btn btn--ghost btn--small', type: 'button', 'aria-label': `Details: ${p.title}`, text: 'Details', onclick: () => openModal(p) })
      ])
    ));
    status.textContent = list.length ? `${list.length} project${list.length === 1 ? '' : 's'} shown.` : 'No projects match your search.';
  };

  const filterLocal = () => {
    const q = search.value.trim().toLowerCase();
    return projects.filter((p) =>
      (activeTag === 'All' || (p.tags || []).includes(activeTag)) &&
      (!q || [p.title, p.summary, ...(p.tags || [])].join(' ').toLowerCase().includes(q))
    );
  };

  // Optional background filtering via Web Worker (js/workers/data-worker.js, added in Phase 2).
  let worker = null;
  let seq = 0;
  try {
    worker = new Worker(new URL('js/workers/data-worker.js', document.baseURI));
    worker.addEventListener('message', (e) => { if (e.data?.id === seq) draw(e.data.results); });
    worker.addEventListener('error', () => { worker = null; });
  } catch { worker = null; }

  const update = () => {
    if (worker) {
      worker.postMessage({ id: ++seq, type: 'filter', items: projects, query: search.value, tag: activeTag });
      // safety net: if the worker never answers, fall back to local filtering
      const mine = seq;
      setTimeout(() => { if (seq === mine && worker && !grid.children.length) draw(filterLocal()); }, 400);
    } else {
      draw(filterLocal());
    }
  };

  const drawFilters = () => {
    filters.replaceChildren(...tags.map((t) =>
      h('button', {
        type: 'button', 'aria-pressed': String(t === activeTag), text: t,
        onclick: () => { activeTag = t; drawFilters(); update(); }
      })
    ));
  };

  let timer;
  search.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(update, 120); });

  drawFilters();
  draw(projects); // immediate first paint
}

/* ---------- install prompt ---------- */
function initInstall(config) {
  const btn = $('#install-btn');
  if (config.features?.installPrompt === false) return;
  let deferred = null;

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e;
    btn.hidden = false;
  });

  btn.addEventListener('click', async () => {
    if (!deferred) return;
    btn.disabled = true;
    deferred.prompt();
    const { outcome } = await deferred.userChoice;
    deferred = null;
    btn.disabled = false;
    if (outcome === 'accepted') btn.hidden = true;
  });

  window.addEventListener('appinstalled', () => {
    btn.hidden = true;
    showToast('Installed! You can now open Milli Centh from your home screen.', [], { timeout: 5000 });
  });

  // iOS Safari has no install event: show a one-time hint.
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (isIOS && !standalone && !store.get('mc-ios-hint')) {
    setTimeout(() => {
      showToast('To install: tap the Share button, then “Add to Home Screen”.', [
        { label: 'Got it', primary: true, onClick: () => store.set('mc-ios-hint', '1') }
      ]);
    }, 4000);
  }
}

/* ---------- share ---------- */
function initShare(config) {
  const btn = $('#share-btn');
  if (config.features?.share === false || !navigator.share) return;
  btn.hidden = false;
  btn.addEventListener('click', () => {
    navigator.share({ title: config.siteName, text: `${config.siteName} — personal portfolio`, url: config.siteUrl || location.href }).catch(() => {});
  });
}

/* ---------- PWA hooks (events dispatched by sw-register.js) ---------- */
function initPwaHooks() {
  const banner = $('#offline-banner');
  const setOffline = (off) => { banner.hidden = !off; };
  setOffline(!navigator.onLine);
  window.addEventListener('offline', () => setOffline(true));
  window.addEventListener('online', () => setOffline(false));
  window.addEventListener('pwa:offline', () => setOffline(true));
  window.addEventListener('pwa:online', () => setOffline(false));

  let dismissUpdate = null;
  window.addEventListener('pwa:update-available', () => {
    if (dismissUpdate) return;
    dismissUpdate = showToast('A new version is available.', [
      { label: 'Refresh', primary: true, onClick: () => window.__pwa?.applyUpdate?.() },
      { label: 'Later', onClick: () => { dismissUpdate = null; } }
    ]);
  });
}

/* ---------- hero image fallback ---------- */
function initHeroImage() {
  const img = $('#hero-img');
  img.addEventListener('error', () => {
    const fb = img.dataset.fallback;
    if (fb && img.src !== fb) img.src = fb;
  }, { once: true });
}

/* ---------- boot ---------- */
async function boot() {
  const [config, data] = await Promise.all([
    loadJSON('config.json', FALLBACK_CONFIG),
    loadJSON('data/portfolio.json', FALLBACK_DATA)
  ]);
  const cfg = { ...FALLBACK_CONFIG, ...config, features: { ...FALLBACK_CONFIG.features, ...(config.features || {}) } };
  const content = { ...FALLBACK_DATA, ...data };

  $('#year').textContent = String(new Date().getFullYear());
  initHeroImage();
  initTheme(cfg);
  initNav();
  renderStatic(content);
  initProjects(content.projects || []);
  initInstall(cfg);
  initShare(cfg);
  initPwaHooks();
  initReveal(cfg);

  // hide splash
  const splash = $('#splash');
  const hide = () => { splash.classList.add('is-hidden'); setTimeout(() => splash.remove(), 500); };
  if (document.readyState === 'complete') hide(); else window.addEventListener('load', hide, { once: true });
  setTimeout(hide, 3000); // never trap the user behind the splash
}

boot().catch((err) => {
  console.error('[app] boot failed', err);
  $('#splash')?.remove();
  $$('.reveal').forEach((el) => el.classList.add('is-visible'));
});
