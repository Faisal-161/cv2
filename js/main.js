document.documentElement.classList.add('js');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Mobile navigation toggle
const toggle = document.querySelector('.nav-toggle');
const links = document.querySelector('.nav-links');
toggle.addEventListener('click', () => {
  const open = links.classList.toggle('open');
  toggle.setAttribute('aria-expanded', String(open));
});
links.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
  links.classList.remove('open');
  toggle.setAttribute('aria-expanded', 'false');
}));

// Highlight the nav link of the section in view
const navAnchors = [...links.querySelectorAll('a[href^="#"]')];
const sections = navAnchors.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
const spy = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    navAnchors.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + entry.target.id));
  });
}, { rootMargin: '-45% 0px -50% 0px' });
sections.forEach(s => spy.observe(s));

// Header shadow, reading progress and timeline fill, in one scroll handler
const header = document.querySelector('.site-header');
const bar = document.querySelector('.progress span');
const timeline = document.querySelector('.timeline');
const tlItems = timeline ? [...timeline.querySelectorAll('.tl-item')] : [];
let ticking = false;
function onScroll() {
  const y = window.scrollY;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  header.classList.toggle('scrolled', y > 8);
  if (bar) bar.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
  if (timeline && !reduceMotion) {
    const r = timeline.getBoundingClientRect();
    const mark = window.innerHeight * 0.6;
    const fill = Math.max(0, Math.min(1, (mark - r.top) / r.height));
    timeline.style.setProperty('--fill', fill.toFixed(3));
    tlItems.forEach(it => it.classList.toggle('lit', it.getBoundingClientRect().top + 32 < mark));
  }
  ticking = false;
}
window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
onScroll();
if (reduceMotion) tlItems.forEach(it => it.classList.add('lit'));

// Section title underline draws in once
const titleObs = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); titleObs.unobserve(e.target); } });
}, { threshold: 0.6 });
document.querySelectorAll('.section-title').forEach(t => titleObs.observe(t));

// Stat counters count up once when first seen
const counters = document.querySelectorAll('[data-count]');
const countObs = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (!e.isIntersecting) return;
    countObs.unobserve(e.target);
    const el = e.target, end = Number(el.dataset.count);
    if (reduceMotion || end <= 1) { el.textContent = end; return; }
    const dur = 900, t0 = performance.now();
    const step = now => {
      const p = Math.min(1, (now - t0) / dur);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    el.textContent = 0;
    requestAnimationFrame(step);
  });
}, { threshold: 0.6 });
counters.forEach(c => countObs.observe(c));

// Answer-check panel: plays once on load, replays on request, tabs switch projects
const trace = document.querySelector('.trace');
if (trace) {
  const tabs = [...trace.querySelectorAll('.trace-tab')];
  const panels = [...trace.querySelectorAll('.trace-panel')];
  const replay = trace.querySelector('.trace-replay');
  let current = panels[0];
  let timers = [];
  const clear = () => { timers.forEach(clearTimeout); timers = []; };
  function showAll(panel) {
    panel.querySelectorAll('.trace-steps li').forEach(s => {
      s.classList.add('shown'); s.classList.remove('active');
      if (s.dataset.kind === 'flag') s.classList.add('struck');
    });
  }
  function play(panel) {
    clear();
    const steps = [...panel.querySelectorAll('.trace-steps li')];
    if (reduceMotion) { showAll(panel); return; }
    trace.classList.add('armed');
    steps.forEach(s => s.classList.remove('shown', 'active', 'struck'));
    let t = 300;
    steps.forEach((s, i) => {
      timers.push(setTimeout(() => {
        steps.forEach(x => x.classList.remove('active'));
        s.classList.add('shown', 'active');
      }, t));
      if (s.dataset.kind === 'flag') timers.push(setTimeout(() => s.classList.add('struck'), t + 700));
      t += s.dataset.kind === 'flag' ? 1300 : 620;
      if (i === steps.length - 1) timers.push(setTimeout(() => s.classList.remove('active'), t + 400));
    });
  }
  function select(tab) {
    tabs.forEach(t => t.setAttribute('aria-selected', String(t === tab)));
    panels.forEach(p => { p.hidden = p.id !== tab.getAttribute('aria-controls'); });
    current = panels.find(p => !p.hidden);
    play(current);
  }
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      next.focus(); select(next);
    });
  });
  replay.addEventListener('click', () => play(current));
  panels.slice(1).forEach(showAll);
  play(current);
}

// Thesis PDF preview
document.querySelectorAll('.pdf-toggle').forEach(btn => {
  btn.addEventListener('click', () => {
    const preview = btn.nextElementSibling;
    const show = preview.hidden;
    preview.hidden = !show;
    btn.setAttribute('aria-expanded', String(show));
    btn.innerHTML = show
      ? '<i class="fa-regular fa-file-pdf"></i> Hide thesis PDF'
      : '<i class="fa-regular fa-file-pdf"></i> Preview thesis PDF';
  });
});

// Footer year
document.getElementById('year').textContent = new Date().getFullYear();
