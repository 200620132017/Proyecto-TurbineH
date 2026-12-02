/*
  TurbineH · deck.js: the stand presentation's navigation.
  Load it as a plain deferred script (it also works opened from the file):  <script defer src="js/deck.js"></script>

  - Scenes are the <section class="scene"> in #deck-scenes, in the order of the guion. One is active.
  - One click is one scene: everything in it enters at once, staggered. The flows scene ([data-tabs])
    is the one exception the guion asks for: each click opens the next tab (DS-01 to DS-06), and a
    click on a tab moves there.
  - Next: the button, → ↓ PageDown, space or Enter. Previous: ← ↑ PageUp or Backspace (going back shows
    the previous scene whole). Home / End: first scene / closing. 1 2 3: start of each block.
    G: index of scenes. F: full screen. Esc: closes the index or the picture. A swipe works on touch.
  - The scene is kept in the address (#s-arq), so a reload or a shared link lands on the same scene.
  - The speakers are set once in BLOCKS below.
*/

/* ------------------------------------------------------------------ configuration */
const BLOCKS = {
  1: { title: 'Negocio, módulos y casos de uso', speaker: 'Ponente 1' },
  2: { title: 'Arquitectura, dominio OO y PostgreSQL', speaker: 'Eduardo · Ponente 2' },
  3: { title: 'Flujos en vivo, trazabilidad y cierre', speaker: 'Ponente 3' },
};
const W = 1600, H = 900;          // the stage's design size (css/deck.css)
const LEAVE_MS = 520;

/* ------------------------------------------------------------------ elements */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const html = document.documentElement;
const deck = $('#deck');
const stage = $('#deck-stage');
const scenes = $$('#deck-scenes > .scene');
const ui = {
  label: $('#deck-label'), count: $('#deck-count'), progress: $('#deck-progress'),
  speaker: $('#deck-speaker'), steps: $('#deck-steps'),
  prev: $('#deck-prev'), next: $('#deck-next'), nextLabel: $('#deck-next-label'),
  index: $('#deck-index'), indexCols: $('#deck-index-cols'), indexBtn: $('#deck-index-btn'),
  full: $('#deck-full-btn'), lightbox: $('#deck-lightbox'),
};
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ------------------------------------------------------------------ fit the stage to the screen */
function fit() {
  const s = Math.min(innerWidth / W, innerHeight / H);
  stage.style.setProperty('--scale', s.toFixed(4));
}
addEventListener('resize', fit);
fit();

/* ------------------------------------------------------------------ prepare each scene */
// stagger: every [data-a] / [data-a-media] gets its order in the scene
scenes.forEach(sc => {
  $$('[data-a], [data-a-media]', sc).forEach((el, i) => el.style.setProperty('--i', i));
  // children that enter one after another inside a visual
  $$('.hub__node, .tiers__list > li, .acid__chain > li, .seq ol > li', sc).forEach(el => {
    el.style.setProperty('--n', [...el.parentElement.children].filter(c => c.matches(el.tagName)).indexOf(el));
  });
  $$('.er__block', sc).forEach((b, bi) => $$('li', b).forEach((li, i) => li.style.setProperty('--n', bi * 2 + i)));
  sc._steps = sc.hasAttribute('data-tabs') ? $$('[role="tab"]', sc).length - 1 : 0;
});

// speaker names written into the dividers
$$('[data-speaker-name]').forEach(el => { el.textContent = BLOCKS[el.dataset.speakerName]?.speaker || ''; });

// "Diseño antes que código": its letters start scattered and assemble (seeded, the same every time)
$$('.lt-type').forEach(h => {
  const text = h.textContent;
  h.setAttribute('aria-label', text);
  h.textContent = '';
  let a = 0x9e3779b1;
  const rnd = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const chars = [...text];
  chars.forEach((ch, i) => {
    const s = document.createElement('span');
    s.className = 'lt-ch';
    s.setAttribute('aria-hidden', 'true');
    s.textContent = ch;
    s.style.setProperty('--x', ((rnd() * 2 - 1) * 1.5).toFixed(3) + 'em');
    s.style.setProperty('--y', ((0.5 + rnd() * 1.3) * (rnd() < 0.55 ? 1 : -1)).toFixed(3) + 'em');
    s.style.setProperty('--r', ((rnd() * 2 - 1) * 46).toFixed(1) + 'deg');
    s.style.setProperty('--d', Math.round((i / Math.max(1, chars.length - 1)) * 650));
    h.append(s);
  });
});

/* ------------------------------------------------------------------ numbers that count up */
const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
function countUp(sc) {
  $$('[data-count]', sc).forEach(el => {
    const to = +el.dataset.count, pre = el.dataset.prefix || '';
    if (reduced()) { el.textContent = pre + fmt(to); return; }
    cancelAnimationFrame(el._raf);
    const t0 = performance.now() + 350, ms = 1300;
    const step = now => {
      const k = Math.max(0, Math.min(1, (now - t0) / ms));
      el.textContent = pre + fmt(to * (1 - Math.pow(1 - k, 4)));
      if (k < 1) el._raf = requestAnimationFrame(step);
    };
    el.textContent = pre + '0';
    el._raf = requestAnimationFrame(step);
    // a frame that never comes (a hidden tab) still ends on the written number
    clearTimeout(el._done);
    el._done = setTimeout(() => { cancelAnimationFrame(el._raf); el.textContent = pre + fmt(to); }, 1900);
  });
}

/* ------------------------------------------------------------------ state */
let at = -1, step = 0, leaveTimer = 0;

function setStep(sc, s) {
  step = Math.max(0, Math.min(sc._steps, s));
  if (sc.hasAttribute('data-tabs')) {
    selectTab(sc, step);
  }
  chrome();
}

function go(i, { toStep = 0, dir } = {}) {
  i = Math.max(0, Math.min(scenes.length - 1, i));
  const sc = scenes[i];
  if (i === at) { setStep(sc, toStep === 'end' ? sc._steps : toStep); return; }
  const from = scenes[at];
  const d = dir ?? (i > at ? 1 : -1);
  deck.style.setProperty('--dir', d);
  scenes.forEach(s => s.classList.remove('is-leaving'));
  clearTimeout(leaveTimer);
  if (from) {
    from.classList.remove('is-active');
    from.classList.add('is-leaving');
    from.setAttribute('aria-hidden', 'true');
    from.inert = true;
    leaveTimer = setTimeout(() => from.classList.remove('is-leaving'), LEAVE_MS);
  }
  at = i;
  // restart the entrance animations even when coming back to a scene
  sc.classList.remove('is-active');
  void sc.offsetWidth;
  sc.classList.add('is-active');
  sc.removeAttribute('aria-hidden');
  sc.inert = false;
  setStep(sc, toStep === 'end' ? sc._steps : toStep);
  countUp(sc);
  history.replaceState(null, '', '#' + sc.id);
  document.title = `${sc.dataset.title} · TurbineH`;
}

const next = () => { const sc = scenes[at]; if (step < sc._steps) setStep(sc, step + 1); else if (at < scenes.length - 1) go(at + 1, { dir: 1 }); };
const prev = () => { const sc = scenes[at]; if (step > 0) setStep(sc, step - 1); else if (at > 0) go(at - 1, { toStep: 'end', dir: -1 }); };
const goId = id => { const i = scenes.findIndex(s => s.id === id); if (i >= 0) go(i); };
const goBlock = b => { const i = scenes.findIndex(s => s.dataset.block === String(b)); if (i >= 0) go(i); };

/* ------------------------------------------------------------------ chrome: where we are */
function chrome() {
  const sc = scenes[at];
  const block = sc.dataset.block;
  const info = BLOCKS[block];
  ui.label.textContent = sc.dataset.label || '';
  ui.count.textContent = `${String(at + 1).padStart(2, '0')} / ${scenes.length}`;
  // progress through the talk, counting the tabs of the flows scene
  const p = (at + (sc._steps ? step / (sc._steps + 1) : 0)) / Math.max(1, scenes.length - 1);
  ui.progress.style.setProperty('--p', Math.min(1, p).toFixed(4));
  $$('.deck-bar__block').forEach(b => {
    const n = b.dataset.goBlock;
    b.classList.toggle('is-on', n === block);
    b.classList.toggle('is-done', +n < +block);
    b.setAttribute('aria-current', n === block ? 'step' : 'false');
  });
  ui.speaker.innerHTML = `<b>Bloque ${block}</b> ${info?.speaker || ''}`;
  // step dots
  ui.steps.innerHTML = sc._steps ? Array.from({ length: sc._steps + 1 }, (_, k) => `<i class="${k <= step ? 'is-on' : ''} ${k === step ? 'is-now' : ''}"></i>`).join('') : '';
  // the next button says what comes next
  const last = at === scenes.length - 1;
  let label = 'Siguiente';
  if (step < sc._steps) label = `Siguiente: ${$$('[role="tab"] .mono', sc)[step + 1]?.textContent || 'flujo'}`;
  else if (!last) {
    const nx = scenes[at + 1];
    if (nx.dataset.block === block) label = `Siguiente: ${nx.dataset.title}`;
    else label = `Pase a ${BLOCKS[nx.dataset.block].speaker.split(' · ')[0]}`;
  } else label = 'Fin';
  ui.nextLabel.textContent = label;
  ui.next.disabled = last && step >= sc._steps;
  ui.prev.disabled = at === 0 && step === 0;
  ui.next.classList.toggle('is-end', ui.next.disabled);
  // index
  $$('button[data-index-to]', ui.indexCols).forEach(b => b.classList.toggle('is-on', +b.dataset.indexTo === at));
}

/* ------------------------------------------------------------------ tabs in the flows scene */
// The deck selects the tabs itself (also when the page is opened from the file, where the
// module scripts do not load); with system.js running too, both set the same state.
function selectTab(sc, k) {
  $$('[role="tab"]', sc).forEach((t, i) => {
    const on = i === k;
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
    (t.getAttribute('aria-controls') || '').split(/\s+/).forEach(id => { const el = id && document.getElementById(id); if (el) el.hidden = !on; });
  });
}
scenes.filter(s => s.hasAttribute('data-tabs')).forEach(sc => {
  $$('[role="tab"]', sc).forEach((t, k) => t.addEventListener('click', () => {
    // the next click continues from the tab chosen by hand
    if (scenes[at] === sc) setStep(sc, k); else selectTab(sc, k);
  }));
});

/* ------------------------------------------------------------------ index of scenes */
function buildIndex() {
  const groups = {};
  scenes.forEach((s, i) => (groups[s.dataset.block] ||= []).push([s, i]));
  ui.indexCols.innerHTML = Object.entries(BLOCKS).map(([b, info]) => groups[b] ? `
    <div class="deck-index__col">
      <h3>Bloque ${b}<small>${info.title} · ${info.speaker}</small></h3>
      <ol>${groups[b].map(([s, i]) => `<li><button type="button" data-index-to="${i}"><span class="mono">${String(i + 1).padStart(2, '0')}</span>${s.dataset.title}</button></li>`).join('')}</ol>
    </div>` : '').join('');
  ui.indexCols.addEventListener('click', e => {
    const b = e.target.closest('[data-index-to]');
    if (b) { toggleIndex(false); go(+b.dataset.indexTo); }
  });
}
function toggleIndex(on = ui.index.hidden) {
  ui.index.hidden = !on;
  if (on) { chrome(); $('button.is-on', ui.indexCols)?.focus(); }
}
ui.indexBtn.addEventListener('click', () => toggleIndex());
ui.index.addEventListener('click', e => { if (e.target === ui.index || e.target.closest('[data-index-close]')) toggleIndex(false); });

/* ------------------------------------------------------------------ pictures in full size */
function openPicture(src, alt) {
  const img = $('img', ui.lightbox);
  img.src = src; img.alt = alt || '';
  ui.lightbox.hidden = false;
}
ui.lightbox.addEventListener('click', () => { ui.lightbox.hidden = true; });
document.addEventListener('click', e => {
  const l = e.target.closest('[data-lightbox]');
  if (l) { e.preventDefault(); openPicture(l.dataset.lightbox, l.dataset.lightboxAlt); }
});

/* ------------------------------------------------------------------ full screen */
function toggleFull() {
  if (document.fullscreenElement) document.exitFullscreen?.();
  else html.requestFullscreen?.().catch(() => {});
}
ui.full.addEventListener('click', toggleFull);

/* ------------------------------------------------------------------ buttons, jumps, keyboard, touch */
ui.next.addEventListener('click', next);
ui.prev.addEventListener('click', prev);
document.addEventListener('click', e => {
  const g = e.target.closest('[data-go]');
  if (g) { e.preventDefault(); goId(g.dataset.go); return; }
  const b = e.target.closest('[data-go-block]');
  if (b) goBlock(b.dataset.goBlock);
});

addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  const k = e.key;
  if (!ui.lightbox.hidden) { if (['Escape', 'Enter', ' '].includes(k)) { e.preventDefault(); ui.lightbox.hidden = true; } return; }
  if (!ui.index.hidden) { if (k === 'Escape' || k === 'g' || k === 'G') { e.preventDefault(); toggleIndex(false); } return; }
  const onButton = e.target.closest?.('button, a');
  let handled = true;
  if (['ArrowRight', 'ArrowDown', 'PageDown'].includes(k) || (k === ' ' && !onButton)) next();
  else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) prev();
  else if (k === 'Home') go(0);
  else if (k === 'End') goId('s-cierre');
  else if (k === 'g' || k === 'G') toggleIndex(true);
  else if (k === 'f' || k === 'F') toggleFull();
  else if (['1', '2', '3'].includes(k)) goBlock(k);
  else handled = false;
  if (handled) { e.preventDefault(); e.stopPropagation(); }
}, true);   // capture: the deck owns the arrows, also when a tab has the focus

let touch = null;
stage.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') touch = { x: e.clientX, y: e.clientY }; });
stage.addEventListener('pointerup', e => {
  if (!touch) return;
  const dx = e.clientX - touch.x, dy = e.clientY - touch.y;
  touch = null;
  if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) (dx < 0 ? next : prev)();
});

/* ------------------------------------------------------------------ start */
scenes.forEach(s => { s.setAttribute('aria-hidden', 'true'); s.inert = true; });
buildIndex();
const fromHash = scenes.findIndex(s => '#' + s.id === location.hash);
go(fromHash >= 0 ? fromHash : 0, { dir: 1 });
addEventListener('hashchange', () => { const i = scenes.findIndex(s => '#' + s.id === location.hash); if (i >= 0 && i !== at) go(i); });
