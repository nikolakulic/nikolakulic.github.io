const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// Pinned scenes: write how far each one has scrolled to --p, and how far it has entered to --in.
if (!calm) {
  const films = [...document.querySelectorAll('[data-film]')].map(el => ({ el, p: null, enter: null }));
  // hold: a very short stretch in which the side photos are fully open. Scrolling on folds them in. The page itself is never held
  films.forEach(f => { f.el.classList.add('play'); f.hold = f.el.classList.contains('holds') ? .15 : 0; f.el.style.setProperty('--extra', f.hold * 100 + 'svh'); f.own = f.el.classList.contains('lumentum') ? .12 : 0; f.fan = f.el.querySelector('.leaf') && f.el; f.over = f.el.classList.contains('stage') && f.el.nextElementSibling?.classList.contains('stage'); f.el.classList.toggle('last', f.el.classList.contains('stage') && !f.over); });
  const smooth = matchMedia('(pointer: fine)').matches;
  let busy = false;
  const frame = () => {
    busy = false;
    const vh = innerHeight;
    const rects = films.map(f => f.el.getBoundingClientRect());
    films.forEach((f, i) => {
      const r = rects[i];
      const real = -r.top;
      const p = clamp((real - f.hold * vh) / Math.max(1, r.height - vh * (1 + f.hold) - (f.over ? vh : 0))), under = f.over ? clamp((vh * 2 - r.bottom) / vh) : 0, enter = clamp((vh - r.top) / vh);
      if (f.own) f.el.classList.toggle('opened', enter > f.own); // plays by itself from here on
      const near = r.top < vh * 1.2 && r.bottom > -vh * .2;
      if (!near && f.p === p && f.enter === enter && f.under === under) return;
      f.p = smooth && near && f.p !== null ? f.p + (p - f.p) * .22 : p;
      if (Math.abs(p - f.p) < .0004) f.p = p; else ask();
      f.enter = enter; f.under = under;
      f.el.style.setProperty('--p', f.p.toFixed(4));
      f.el.style.setProperty('--in', enter.toFixed(4));
      if (f.over) f.el.style.setProperty('--under', under.toFixed(4)); // how far the next project has slid over this one
      // side photos open on their own clock. Scrolling on folds them in again (--shut in style.css)
      if (f.fan) {
        const open = enter > .72;
        if (open !== f.open) { f.open = open; f.fan.classList.toggle('fanned', open); }
      }
      f.el.style.setProperty('--v', f.p > .33 ? 'visible' : 'hidden');
    });
  };
  const ask = () => { if (!busy) { busy = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  document.querySelectorAll('.xray .note').forEach(n => new ResizeObserver(() => n.closest('.stage').style.setProperty('--lift', n.offsetHeight + 'px')).observe(n));
  frame();
}

// Strips of rendered frames laid exactly over a product picture: kibble pours into Dietrich's bowl, Gatekeeper's handle turns and its bolt slides in.
// Each plays when the side photos open (the section gets the class "fanned") and goes back to its first frame when they close.
if (!calm) document.querySelectorAll('canvas[data-fx]').forEach(c => {
  const s = JSON.parse(c.dataset.fx), g = c.getContext('2d'), section = c.closest('.stage'), img = new Image(), turns = c.dataset.kind === 'turn';
  const ms = turns ? 900 : 2540, ease = t => t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
  const at = k => turns ? (n => n >= s.n ? -1 : n)(Math.round(ease(k) * s.n)) : Math.min(s.n - 1, Math.floor(k * s.n)); // -1: nothing on top, the picture itself is the last frame
  let id = 0, now = null, open = false, ready = false;
  const show = n => { if (n === now || !ready) return; now = n; g.clearRect(0, 0, s.w, s.h); if (n >= 0) g.drawImage(img, n % s.cols * s.w, Math.floor(n / s.cols) * s.h, s.w, s.h, 0, 0, s.w, s.h); };
  const sync = () => {
    const is = section.classList.contains('fanned'); if (is === open || !ready) return;
    open = is; cancelAnimationFrame(id); if (!open) return show(0);
    const t0 = performance.now(), tick = t => { const k = clamp((t - t0) / ms); show(at(k)); if (k < 1) id = requestAnimationFrame(tick); }; id = requestAnimationFrame(tick);
  };
  new MutationObserver(sync).observe(section, { attributes: true, attributeFilter: ['class'] });
  const eye = new IntersectionObserver(l => { if (!l.at(-1).isIntersecting) return; eye.disconnect(); img.src = s.src; img.decode().then(() => { ready = true; show(0); sync(); }).catch(() => {}); }, { rootMargin: '200% 0px' });
  eye.observe(section);
});

// Videos play only while they are on screen, and stay paused once someone pauses them.
const seen = new IntersectionObserver(list => list.forEach(({ target: v, isIntersecting }) => {
  if (isIntersecting && !v.dataset.held) v.play().catch(() => {});
  else { v.pause(); if (!isIntersecting && !v.dataset.held && v.currentTime) v.currentTime = 0; } // each visit starts at the beginning of the clip
}), { threshold: .35 });
document.querySelectorAll('video[data-play]').forEach(v => {
  const b = v.parentElement.querySelector('.pause');
  const show = () => { b.classList.toggle('off', v.paused); b.setAttribute('aria-label', v.paused ? 'Play video' : 'Pause video'); };
  v.addEventListener('play', show); v.addEventListener('pause', show); show();
  b.addEventListener('click', () => { if (v.paused) { delete v.dataset.held; v.play(); } else { v.dataset.held = 1; v.pause(); } });
  if (calm) v.dataset.held = 1;
  seen.observe(v);
});

// Infyl: a nozzle prints the logo, holds it, then starts again.
const nozzle = document.querySelector('.nozzle');
if (nozzle) {
  const $ = id => document.getElementById('nz-' + id);
  const TIP = [1349, 256], HOP = 150; // where the nozzle tip is in the logo, and how much of the run each move between strokes takes
  $('shown').setAttribute('transform', $('strokes').getAttribute('transform'));
  let at = 0;
  const runs = [...$('strokes').children].map(p => {
    const c = p.cloneNode(); for (const k of ['fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin']) c.setAttribute(k, $('strokes').getAttribute(k));
    $('shown').append(c);
    const len = Math.max(p.getTotalLength(), 1), hot = Array.from({ length: 12 }, (_, i) => [190 - i * 15, .17]).map(([size, o]) => { const h = p.cloneNode(); h.setAttribute('stroke', '#ff8a10'); h.setAttribute('stroke-width', 112); h.setAttribute('opacity', o); $('hot').append(h); return { h, size }; });
    const linked = p.dataset.n === 'f' || p.dataset.n === 'y' || p.dataset.n === 'tail'; // these carry on where the last stroke ended
    const from = at + (at && !linked ? HOP : 0), cost = p.dataset.n === 'dot' ? 90 : len; at = from + cost;
    return { c, len, hot, from, cost, a: p.getPointAtLength(0), p };
  });
  const total = at;
  // v: how much is printed, 0 to 1. back: how far the finished logo has faded and the nozzle has gone home, 0 to 1
  const draw = (v, back = 0) => {
    const d = clamp(v / .9) * total, end = clamp((v - .88) / .06);
    let x = runs[0].a.x, y = runs[0].a.y, live = 0;
    runs.forEach((r, i) => {
      const k = clamp((d - r.from) / r.cost), on = r.len * k;
      r.c.style.visibility = k > 0 ? 'visible' : 'hidden'; r.c.setAttribute('stroke-dasharray', `${on} 9999`);
      r.hot.forEach(({ h, size }) => { const cool = clamp((d - r.from - r.cost) / size), start = Math.max(0, on - size) + size * cool; h.style.visibility = k > 0 && cool < 1 && start < on + .01 ? 'visible' : 'hidden'; h.setAttribute('stroke-dasharray', `${Math.max(.01, on - start)} 9999`); h.setAttribute('stroke-dashoffset', -start); });
      if (d >= r.from) { const q = r.p.getPointAtLength(on); x = q.x; y = q.y; live = k < 1 ? 1 : 0;
        const n = runs[i + 1]; if (k === 1 && n && d < n.from) { const t = clamp((d - r.from - r.cost) / HOP), s = t * t * (3 - 2 * t); x += (n.a.x - x) * s; y += (n.a.y - y) * s - Math.sin(Math.PI * t) * 40; } }
    });
    x += (TIP[0] - x) * end; y += (TIP[1] - y) * end;
    const home = clamp((back - .3) / .7), glide = home * home * (3 - 2 * home), faded = clamp(back / .45);
    x += (runs[0].a.x - x) * glide; y += (runs[0].a.y - y) * glide;
    $('hot').style.display = back ? 'none' : '';
    $('letters').style.visibility = back ? 'hidden' : 'visible';
    $('head').setAttribute('transform', `translate(${(x - TIP[0]) / 2} ${(y - TIP[1]) / 2})`);
    $('glow').setAttribute('cx', 130 + x / 2); $('glow').setAttribute('cy', 60 + y / 2); $('glow').setAttribute('opacity', live && v > 0 ? 1 : 0);
    $('whole').setAttribute('opacity', clamp((v - .9) / .05) * (1 - faded));
  };
  // One loop, in milliseconds: print, hold the finished logo, fade and go home, short breath.
  const PRINT = 6000, HOLD = 3000, BACK = 1500, REST = 350, LOOP = PRINT + HOLD + BACK + REST;
  const show = t => { t %= LOOP; t < PRINT ? draw(t / PRINT) : t < PRINT + HOLD ? draw(1) : draw(1, clamp((t - PRINT - HOLD) / BACK)); };
  // It runs only while it is on screen, and carries on from where it was.
  let clock = calm ? PRINT : 0, last = 0, id = 0, visible = false, held = calm;
  const button = nozzle.querySelector('.pause');
  const tick = now => { clock += Math.min(now - last, 100); last = now; show(clock); id = requestAnimationFrame(tick); };
  const run = () => { cancelAnimationFrame(id); button.classList.toggle('off', held); button.setAttribute('aria-label', held ? 'Play animation' : 'Pause animation'); if (visible && !held) { last = performance.now(); id = requestAnimationFrame(tick); } };
  button.addEventListener('click', () => { held = !held; run(); });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }, { threshold: .3 }).observe(nozzle);
  show(clock); run();
}

// Coming in from another page to a section: go straight there, now that the sections above have their full height.
if (location.hash.length > 1) { const go = () => document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' }); go(); if (document.readyState !== 'complete') addEventListener('load', go, { once: true }); }

// Menu: stays on screen. Once the page has moved it gets its own background, and on the home page it marks where you are.
{
  const root = document.documentElement, links = [...document.querySelectorAll('.top nav > a, .tab > a')];
  const marks = links.map(a => a.getAttribute('href').startsWith('#') && document.getElementById(a.hash.slice(1)));
  const update = () => {
    root.classList.toggle('moved', scrollY > 40 || root.classList.contains('deep'));
    let on = -1;
    marks.forEach((m, i) => { if (m && m.offsetParent !== null && m.getBoundingClientRect().top < innerHeight * .5) on = i; });
    links.forEach((a, i) => i === on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  };
  addEventListener('scroll', update, { passive: true });
  update();
}

// Projects and Catalog menus. A mouse opens them by pointing, and a click still goes to that part of the home page.
// A tap or the Enter key opens and closes them.
{
  const tabs = [...document.querySelectorAll('.tab')];
  let from = 0;
  const set = (tab, open) => {
    clearTimeout(tab.wait);
    tab.classList.toggle('open', open); tab.firstElementChild.setAttribute('aria-expanded', open);
    if (open) { from = scrollY; tabs.forEach(t => t !== tab && set(t, false)); }
  };
  const close = () => tabs.forEach(t => set(t, false));
  for (const tab of tabs) {
    const link = tab.firstElementChild;
    link.setAttribute('aria-expanded', false);
    tab.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') set(tab, true); });
    tab.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') tab.wait = setTimeout(set, 180, tab, false); });
    link.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.detail && e.pointerType === 'mouse') return close();
      e.preventDefault(); set(tab, !tab.classList.contains('open'));
    });
    tab.querySelector('.drop').addEventListener('click', e => { if (e.target.closest('a')) close(); });
    tab.addEventListener('focusout', e => { if (e.relatedTarget && !tab.contains(e.relatedTarget)) set(tab, false); });
    tab.addEventListener('keydown', e => { if (e.key === 'Escape' && tab.classList.contains('open')) { set(tab, false); link.focus(); } });
  }
  addEventListener('pointerdown', e => { if (!e.target.closest('.tab')) close(); });
  addEventListener('scroll', () => { if (Math.abs(scrollY - from) > 150) tabs.forEach(t => t.classList.contains('open') && !t.matches(':hover') && set(t, false)); }, { passive: true });
  addEventListener('pageshow', e => { if (e.persisted) close(); });
}

// Dock: appears after the opening and marks the project on screen.
const dock = document.querySelector('.dock');
if (dock) {
  const links = [...dock.querySelectorAll('a')];
  const marks = links.map(a => document.getElementById(a.hash.slice(1)));
  const work = document.getElementById('work'), more = document.getElementById('more');
  const update = () => {
    const mid = innerHeight * .5;
    dock.classList.toggle('on', work.getBoundingClientRect().top < mid && more.getBoundingClientRect().top > innerHeight * .35);
    let on = -1;
    marks.forEach((m, i) => { if (m.getBoundingClientRect().top < mid) on = i; });
    links.forEach((a, i) => i === on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  };
  addEventListener('scroll', update, { passive: true });
  update();
}

// Opening. It waits, on its first frame, until the photos are ready and the page can actually be seen.
// A real scroll or a scroll key skips to the end; a stray touch of the trackpad or a click does not.
const box = document.querySelector('.opening');
let turn = 0;
const onScreen = el => new Promise(done => new IntersectionObserver((list, eye) => { if (list.at(-1).isIntersecting) { eye.disconnect(); done(); } }).observe(el));
const awake = () => new Promise(done => { const look = () => { if (!document.hidden) { document.removeEventListener('visibilitychange', look); done(); } }; document.addEventListener('visibilitychange', look); look(); });
async function intro() {
  const mine = ++turn, root = document.documentElement, moves = () => box.getAnimations({ subtree: true });
  root.classList.remove('begin'); box.getBoundingClientRect(); root.classList.add('begin');
  moves().forEach(a => a.pause());
  const photos = [...box.querySelectorAll('img')].map(i => i.decode().catch(() => {}));
  await Promise.race([Promise.all(photos), new Promise(r => setTimeout(r, 4000))]);
  await awake(); await onScreen(box);
  if (mine !== turn) return;
  moves().forEach(a => a.playState === 'paused' && a.play());
  const stop = new AbortController(), on = { passive: true, signal: stop.signal };
  const skip = () => { stop.abort(); if (mine === turn) moves().forEach(a => a.finish()); };
  let pushed = 0;
  addEventListener('wheel', e => { pushed += Math.abs(e.deltaY); if (pushed > 160) skip(); }, on);
  addEventListener('touchmove', skip, on);
  addEventListener('keydown', e => ['ArrowDown', 'PageDown', 'End', ' ', 'Tab', 'Enter', 'Escape'].includes(e.key) && skip(), on);
}
if (box) {
  if (document.documentElement.classList.contains('begin')) intro();
  box.addEventListener('replay', intro);
}

// Headings wipe in word by word, and rows unfold, the first time they are seen.
if (!calm) {
  const once = new IntersectionObserver(list => list.forEach(e => { if (e.isIntersecting) { e.target.classList.add('shown'); once.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
  document.querySelectorAll('main h2:not(.explode h2), .big, .contact h2').forEach(h => {
    if (!h.firstElementChild) h.innerHTML = h.textContent.trim().split(/\s+/).map((w, i) => `<span class="w"><i style="--n:${i}">${w.replace(/&/g, '&amp;')}</i></span>`).join(' ');
    h.classList.add('wipe'); once.observe(h);
  });
  document.querySelectorAll('.wins li, .exp li, .specs dl > div').forEach(r => { r.classList.add('fold'); once.observe(r); });
}

// First places: the photo of the row you point at follows the cursor.
const wins = document.querySelector('.wins ul');
if (wins && !calm && matchMedia('(hover: hover) and (min-width: 900px)').matches) {
  let x = 0, y = 0, tx = 0, ty = 0, id = 0;
  const step = () => { x += (tx - x) * .16; y += (ty - y) * .16; wins.style.setProperty('--x', x.toFixed(1) + 'px'); wins.style.setProperty('--y', y.toFixed(1) + 'px'); wins.style.setProperty('--tip', clamp((tx - x) * .05, -9, 9).toFixed(2) + 'deg'); id = Math.abs(tx - x) + Math.abs(ty - y) > .3 ? requestAnimationFrame(step) : 0; };
  const aim = e => { const b = wins.getBoundingClientRect(); tx = clamp(e.clientX - b.left, b.width * .45, b.width - 150); ty = e.clientY - b.top; };
  const peek = document.createElement('div'), rows = [...wins.children], pics = rows.map(li => li.querySelector('img'));
  peek.className = 'peek'; peek.setAttribute('aria-hidden', 'true'); peek.append(...pics); wins.append(peek);
  const show = li => pics.forEach((p, i) => p.classList.toggle('on', rows[i] === li));
  rows.forEach(li => { li.addEventListener('pointerenter', () => show(li)); li.addEventListener('focusin', () => { tx = wins.offsetWidth * .8; ty = li.offsetTop + li.offsetHeight / 2; show(li); if (!id) id = requestAnimationFrame(step); }); });
  wins.addEventListener('pointerleave', () => show()); wins.addEventListener('focusout', () => show());
  wins.addEventListener('pointerenter', e => { aim(e); x = tx; y = ty; step(); });
  wins.addEventListener('pointermove', e => { aim(e); if (!id) id = requestAnimationFrame(step); });
}

// The cylinder: a tilted ring of every project. Turns by drag, sideways swipe, arrows or keyboard. Without motion it stays a plain row.
const rail = document.querySelector('.rail');
if (rail) {
  const cards = [...rail.children], n = cards.length, step = 360 / n, buttons = document.querySelectorAll('.arrows button');
  if (calm) buttons.forEach(b => b.addEventListener('click', () => rail.scrollBy({ left: b.dataset.dir * cards[0].offsetWidth })));
  else {
    const wheel = rail.parentElement;
    wheel.classList.add('on'); rail.classList.add('drum'); rail.style.setProperty('--c', n); cards.forEach((c, i) => c.style.setProperty('--i', i));
    let now = 75, to = 0, speed = 0, held = null, moved = false, id = 0, rest = 0;
    const near = r => Math.round(r / step) * step;
    const paint = () => {
      rail.style.setProperty('--r', now.toFixed(3));
      cards.forEach((c, i) => { const a = Math.abs(((i * step + now) % 360 + 540) % 360 - 180); c.style.setProperty('--far', clamp(a / 180).toFixed(3)); c.style.setProperty('--face', clamp(1 - a / step).toFixed(3)); c.classList.toggle('back', a > 88); });
    };
    const tick = () => { id = 0; if (!held) now += (to - now) * .11; if (!held && Math.abs(to - now) < .02) now = to; paint(); if (!held && now !== to) go(); };
    const go = () => { if (!id) id = requestAnimationFrame(tick); };
    const face = i => { to = -i * step; to += Math.round((now - to) / 360) * 360; go(); };
    paint();
    new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); go(); } }, { threshold: .3 }).observe(wheel); // rolls in the first time it is seen
    buttons.forEach(b => b.addEventListener('click', () => { to = near(to) - b.dataset.dir * step; go(); }));
    wheel.addEventListener('wheel', e => { // two fingers sideways on a trackpad
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) && !e.shiftKey) return;
      e.preventDefault(); to -= (e.deltaX || e.deltaY) * (e.deltaMode ? 2 : .11); go();
      clearTimeout(rest); rest = setTimeout(() => { to = near(to); go(); }, 140);
    }, { passive: false });
    wheel.addEventListener('pointerdown', e => { if (e.button) return; held = { x: e.clientX, r: now, last: e.clientX, t: e.timeStamp }; speed = 0; moved = false; });
    addEventListener('pointermove', e => {
      if (!held) return;
      const d = e.clientX - held.x;
      if (!moved && Math.abs(d) > 6) { moved = true; wheel.classList.add('held'); }
      if (!moved) return;
      speed = speed * .6 + (e.clientX - held.last) / Math.max(1, e.timeStamp - held.t) * .4; held.last = e.clientX; held.t = e.timeStamp;
      now = to = held.r + d * (innerWidth < 768 ? .16 : .09); go();
    });
    const drop = () => { if (!held) return; held = null; wheel.classList.remove('held'); if (moved) to = near(now + clamp(speed * 26, -110, 110)); go(); };
    addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
    wheel.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    wheel.addEventListener('dragstart', e => e.preventDefault());
    rail.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) face(cards.indexOf(e.target.closest('li'))); });
    rail.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); cards[(cards.indexOf(e.target.closest('li')) + d + n) % n].firstElementChild.focus({ preventScroll: true }); } });
  }
}

// Project pages always open at the top, also with the browser's back button. The home page keeps its place.
if (document.body.classList.contains('inner')) { history.scrollRestoration = 'manual'; addEventListener('pageshow', e => { if (e.persisted) scrollTo({ top: 0, behavior: 'instant' }); }); }

// Exploded views and the Mantis glide load their 3D code only on pages that have one, and only for people who are fine with motion.
const parts = document.querySelectorAll('[data-explode],[data-glide]');
if (parts.length && !calm && window.WebGL2RenderingContext) {
  const flat = el => { el.classList.remove('run', 'going'); el.classList.add('still'); };
  const close = new IntersectionObserver(list => list.forEach(({ target: el, isIntersecting }) => {
    if (!isIntersecting) return;
    close.unobserve(el);
    import(el.dataset.glide ? './glide.js' : './explode.js').then(m => m.mount(el)).catch(() => flat(el));
  }), { rootMargin: '150% 0px' });
  parts.forEach(el => { el.classList.add(el.dataset.glide ? 'going' : 'run'); close.observe(el); });
} else parts.forEach(el => el.classList.add('still')); // the plain picture instead

// Back to top, on the project pages: shows once the page or its 3D scene has moved on
document.querySelectorAll('.upbar').forEach(bar => {
  const page = bar.parentElement, scenes = () => page.querySelectorAll('[data-glide],[data-explode]');
  const show = () => { if (page.getClientRects().length) bar.hidden = scrollY < 40 && !document.documentElement.classList.contains('deep'); };
  bar.addEventListener('click', () => { scenes().forEach(e => { e.steps?.leave(); e.steps?.first(); }); scrollTo({ top: 0, behavior: calm ? 'instant' : 'smooth' }); });
  addEventListener('scroll', show, { passive: true }); show(); new ResizeObserver(show).observe(page);
});
