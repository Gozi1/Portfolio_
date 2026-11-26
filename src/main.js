// Boot: render content, loader, resize, main loop.
// Each frame: read input -> update world (depth, camera, storm) -> update the current ->
// update + draw the back canvas -> rows -> front canvas.
import './styles/base.css';
import './styles/zones.css';
import { CONTENT } from './content.js';
import { TEMPLATES } from './templates.js';
import { $, $$, reduced, coarse } from './engine/util.js';
import { S, L, ZONES, measureWorld, depthAt, colorAt, updateCamera, zoneAt } from './engine/world.js';
import { updateCurrent } from './engine/current.js';
import { resizeLayers, drawBack, drawFront, watchFrame } from './engine/layers.js';
import { initParticles, updateParticles } from './engine/particles.js';
import { updateFish, F } from './engine/cursor.js';
import { initBeach, measureBeach, updateBeach, trackCrab } from './engine/beach.js';
import { buildTerrain } from './engine/terrain.js';
import { spawnCreatures, updateCreatures, syncWorld, setWhaleCall, world } from './engine/creatures/index.js';
import { initEntries, measureEntries, updateEntries } from './engine/entries.js';
import { updateEdgeScroll } from './engine/edgescroll.js';
import { updateStorm } from './engine/storm.js';
import { initRipple, updateRipple } from './engine/ripple.js';
import { clickFx } from './engine/clickfx.js';
import { Sound } from './engine/audio.js';

/* ---------- render content ---------- */
const ALL = new Map();
$('#h-kicker').textContent = CONTENT.kicker;
$('#h-name').textContent = CONTENT.name;
$('#h-lede').textContent = CONTENT.lede;
$('#h-role').textContent = CONTENT.role;
$('#mail').textContent = CONTENT.email;
$('#mail').href = `mailto:${CONTENT.email}`;
$('#links').innerHTML = CONTENT.links.map(l => `<li><a href="${l.href}" target="_blank" rel="noopener" data-glow>${l.label}</a></li>`).join('');
$('#foot').textContent = `© ${new Date().getFullYear()} ${CONTENT.name}`;
$('#training').innerHTML = CONTENT.training.map(t => `<li><b>${t.what}</b><span>${t.where}</span>${t.when ? `<small>${t.when}</small>` : ''}</li>`).join('');
$('#earlier').innerHTML = CONTENT.earlier && CONTENT.earlier.length
  ? `<span class="meta">Before tech</span> ${CONTENT.earlier.map(x => `${x.what}, ${x.where}`).join(' · ')}` : '';
$('#about-body').innerHTML = TEMPLATES.about(CONTENT.about);

// Every list is the same thing: rows on hairlines that open in place.
for (const box of $$('.entries')) {
  const items = CONTENT[box.dataset.list] || [];
  box.innerHTML = items.map(e => {
    ALL.set(e.id, e);
    const tpl = TEMPLATES[e.template || e.type] || TEMPLATES.job;
    return `
    <article class="entry" id="${e.id}">
      <button class="e-row" aria-expanded="false" aria-controls="d-${e.id}">
        <span class="e-when">${e.when || ''}</span>
        <span class="e-main"><span class="e-title">${e.title}</span><span class="e-org">${e.org || ''}</span><span class="e-blurb">${e.blurb || ''}</span></span>
        <span class="e-icon" aria-hidden="true"></span>
      </button>
      <div class="e-detail" id="d-${e.id}" role="region" aria-label="${e.title}"><div><div class="e-inner">${tpl(e)}</div></div></div>
    </article>`;
  }).join('');
}

// Project images: only used once the file has actually loaded, so a missing screenshot
// never shows as a broken image. Then it appears inside the opened row, and faintly behind
// the row on hover, like something seen through the water.
for (const e of [...ALL.values()]) {
  if (!e.image) continue;
  const img = new Image();
  img.onload = () => {
    const entry = document.getElementById(e.id); if (!entry) return;
    entry.classList.add('has-img');
    entry.style.setProperty('--img', `url("${e.image}")`);
    const fig = document.createElement('figure');
    fig.className = 'e-shot';
    fig.innerHTML = `<img src="${e.image}" alt="${e.title}" loading="lazy" width="${img.naturalWidth}" height="${img.naturalHeight}">`;
    entry.querySelector('.e-inner').prepend(fig);
  };
  img.src = e.image;
}

function setOpen(entry, open) {
  if (entry.classList.contains('open') !== open) Sound.bubble(open);
  entry.classList.toggle('open', open);
  entry.querySelector('.e-row').setAttribute('aria-expanded', open);
  // the page grows while the row opens: re-measure the world when it settles
  clearTimeout(setOpen.t); setOpen.t = setTimeout(measureAll, 650);
}
document.addEventListener('click', e => {
  const row = e.target.closest('.e-row');
  if (!row) return;
  const entry = row.closest('.entry'), open = !entry.classList.contains('open');
  setOpen(entry, open);
  try { history.replaceState(null, '', open ? '#' + entry.id : location.pathname + location.search); } catch (_) {}
});

/* ---------- gauge + keys ---------- */
$('#glist').innerHTML = ZONES.map(z => `<li><a href="#${z.id}" data-goto="${z.id}"><span>${z.label}</span><i></i></a></li>`).join('');
const gaugeLinks = $$('#glist a');
document.addEventListener('click', e => {
  const g = e.target.closest('[data-goto]');
  if (!g) return;
  e.preventDefault();
  goTo(g.dataset.goto);
});
function goTo(id) {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
}
addEventListener('keydown', e => {
  if (e.target.closest('input,textarea')) return;
  if (e.key === 'Escape') $$('.entry.open').forEach(en => setOpen(en, false));
  if (/^[1-5]$/.test(e.key)) goTo(ZONES[+e.key - 1].id);
});
$('#bottle').addEventListener('click', e => { e.stopPropagation(); clickFx(e.clientX, e.clientY, $('#surface')); goTo('about'); });

/* ---------- fish toggle + pointer ---------- */
S.fishOn = !coarse && !reduced;   // reduced motion: fish off by default
if (!S.fishOn) document.documentElement.classList.remove('fish');
const fishBtn = $('#fishBtn');
if (coarse) fishBtn.style.display = 'none';
fishBtn.setAttribute('aria-pressed', S.fishOn);
fishBtn.addEventListener('click', () => {
  S.fishOn = !S.fishOn;
  document.documentElement.classList.toggle('fish', S.fishOn);
  fishBtn.setAttribute('aria-pressed', S.fishOn);
});
addEventListener('pointermove', e => {
  if (e.pointerType === 'touch') return;
  S.mx = e.clientX; S.my = e.clientY; S.hasMouse = true;
}, { passive: true });
document.addEventListener('pointerover', e => { S.hover = !!e.target.closest('a,button'); });

/* ---------- clicks in the world ---------- */
document.addEventListener('click', e => {
  if (e.target.closest('#gauge, .controls, a, button')) return;   // controls just do their job
  // the ripple pulls in a little from beyond the canvas edge: make what's there the same water colour
  document.body.style.backgroundColor = `rgb(${colorAt(S.y + S.H * 0.5).map(v => v | 0).join(',')})`;
  clickFx(e.clientX, e.clientY, e.target.closest('section.zone'));
});

function handleHash() {
  const h = decodeURIComponent(location.hash.slice(1));
  if (!h) return;
  const el = document.getElementById(h);
  if (el && el.classList.contains('entry')) {
    setOpen(el, true);
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
  } else if (el) goTo(h);
}

/* ---------- copy email ---------- */
$('#copy').addEventListener('click', async e => {
  const b = e.currentTarget;
  try { await navigator.clipboard.writeText(CONTENT.email); b.textContent = 'Copied'; }
  catch (_) { b.textContent = 'Select it'; }
  setTimeout(() => b.textContent = 'Copy', 1800);
});

/* ---------- résumé download ---------- */
// A real PDF at public/resume.pdf wins. Without one, "Download" prints the résumé page alone,
// on white, so the browser's "Save as PDF" makes a clean copy.
(async function resumeDownload() {
  const a = $('#cv-dl'); if (!a) return;
  let hasPdf = false;
  try { const r = await fetch(a.getAttribute('href'), { method: 'HEAD' }); hasPdf = r.ok && /pdf/i.test(r.headers.get('content-type') || ''); } catch (_) {}
  if (hasPdf) return;
  const view = $('#cv-view'); if (view) view.remove();   // nothing to open without the file
  a.removeAttribute('download');
  a.innerHTML = 'Save as PDF <span aria-hidden="true">↓</span>';
  a.addEventListener('click', ev => {
    ev.preventDefault();
    const sheet = document.createElement('div');
    sheet.id = 'print-cv';
    sheet.innerHTML = $('#resume .cv').outerHTML;
    document.body.append(sheet);
    document.documentElement.classList.add('printing');
    const done = () => { sheet.remove(); document.documentElement.classList.remove('printing'); removeEventListener('afterprint', done); };
    addEventListener('afterprint', done);
    print();
  });
})();

/* ---------- sound ---------- */
const soundBtn = $('#soundBtn');
soundBtn.addEventListener('click', () => {
  let state = false;
  try { state = Sound.toggle(); } catch (_) { soundBtn.querySelector('.lbl').textContent = 'No audio'; return; }
  soundBtn.setAttribute('aria-pressed', state);
  soundBtn.querySelector('.lbl').textContent = state ? 'Sound on' : 'Sound off';
});
setWhaleCall(() => Sound.whale());

/* ---------- measure ---------- */
let spawnedFor = '';
function measureAll() {
  measureWorld();
  buildTerrain();
  measureEntries();
  measureBeach();
  // Respawn creatures only when the layout really changed (not for every mobile URL-bar wiggle).
  const key = `${S.W}x${Math.round(S.H / 120)}x${Math.round(L.docH / 400)}`;
  if (key !== spawnedFor) { spawnedFor = key; spawnCreatures(); }
}

/* ---------- main loop ---------- */
const metersEl = $('#meters');
let last = performance.now(), lastY = scrollY, shownM = -1;

function frame(now) {
  const t0 = performance.now();
  S.dt = Math.min(3, (now - last) / 16.67); last = now;
  S.t += S.dt / 60;

  S.y = scrollY; S.dy = S.y - lastY; lastY = S.y;

  const mid = S.y + S.H * 0.5, z = zoneAt(mid);
  let zoneChanged = false;
  if (z !== S.zone) {
    zoneChanged = S.zone !== -1;
    S.zone = z;
    gaugeLinks.forEach((a, i) => a.classList.toggle('on', i === z));
    document.body.dataset.tone = z === 0 ? 'light' : 'dark';
    if (zoneChanged) Sound.level(z);
  }
  updateStorm(S.dt, zoneChanged);
  updateCamera(S.dt);
  updateCurrent(S.dt);
  updateEdgeScroll(S.dt);

  if (S.fishOn) updateFish(S.dt);
  trackCrab();
  syncWorld();
  updateCreatures(S.dt, world);
  updateParticles(S.dt);
  updateBeach(S.dt);

  drawBack();
  updateEntries(S.dt);
  drawFront();
  updateRipple(now);

  const m = Math.round(depthAt(mid).m);
  if (m !== shownM) { metersEl.textContent = m.toLocaleString('en-US'); shownM = m; }
  Sound.update(depthAt(S.y + S.H * 0.4).n, S.storm, S.y + S.H * 0.4 < L.wl);
  // the water rushing past: as loud as you're fast (scrolling, or the fish darting about)
  Sound.flow(Math.max(Math.abs(S.dy) / Math.max(0.5, S.dt), S.fishOn && !F.land ? F.speed * 1.6 : 0));

  watchFrame(performance.now() - t0);
  if (!paused) requestAnimationFrame(frame);
}

/* ---------- loader ---------- */
// A plain cover that fades away as soon as the fonts are in (so the name is engraved in the
// right typeface from the first frame), never later than 1.2 s.
(function loader() {
  const el = $('#loader');
  let done = false;
  const reveal = () => {
    if (done) return; done = true;
    measureAll();
    el.classList.add('done');
    setTimeout(() => el.remove(), 700);
    setTimeout(handleHash, 300);
  };
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(reveal);
  setTimeout(reveal, 1200);
})();

// Nothing to animate while the tab is hidden: stop the loop, pick up again on return.
let paused = false;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) paused = true;
  else if (paused) { paused = false; last = performance.now(); requestAnimationFrame(frame); }
});

/* ---------- boot ---------- */
let resizeT = 0;
addEventListener('resize', () => {
  resizeLayers();
  clearTimeout(resizeT);
  resizeT = setTimeout(measureAll, 150);
});
addEventListener('load', measureAll);
if (document.fonts) document.fonts.ready.then(measureAll);

resizeLayers();
initBeach($('#h-name'), CONTENT.name);
initEntries();
initRipple();
measureAll();
initParticles();
requestAnimationFrame(frame);
