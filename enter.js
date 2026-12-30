// The way into a project page (Nik, Dec 27): the card comes closer (show.js) while the real page loads, unseen, in its place under the bar. As soon as
// it stands on the first frame of its opening, one single fade goes to it. Then the opening plays: a film as soon as it has loaded, and not before.
// Only a page that takes very long is stood in for by a picture of its first frame (made by tools/first.cjs, at three window shapes).
{
  const SIZES = [1000, 1440, 1905], SHAPES = [1000 / 642, 1440 / 731, 1905 / 853], calm = matchMedia('(prefers-reduced-motion: reduce)').matches, LONG = 1800;
  const bar = () => parseFloat(getComputedStyle(document.documentElement).fontSize) * 3.6, wait = ms => new Promise(r => setTimeout(r, ms));
  const size = () => { const a = innerWidth / (innerHeight - bar()); let k = 0; SHAPES.forEach((s, i) => { if (Math.abs(s - a) < Math.abs(SHAPES[k] - a)) k = i; }); return SIZES[k]; };
  let turn = 0, cover = null, lift = null;
  const clear = () => { cover?.remove(); cover = null; lift = null; }, over = () => dispatchEvent(new Event('entered')); // show.js puts the card back
  // load: starts the page, unseen. swap: shows it
  window.enter = async (to, tone, load, swap) => {
    const mine = ++turn; clear(); if (calm) { swap(); over(); return; }
    let there; const ready = new Promise(r => { there = r; }); lift = there; load();
    let tell = await Promise.race([ready, wait(LONG)]); if (mine !== turn) return;
    const late = !tell; if (late) { const img = Object.assign(new Image(), { src: `first/${to}-${size()}.webp`, alt: '' }); await Promise.race([img.decode().catch(() => {}), wait(400)]); if (mine !== turn) return;
      cover = document.createElement('div'); cover.className = 'first-frame'; cover.setAttribute('aria-hidden', 'true'); cover.style.cssText = `width:100vw;height:${innerHeight - bar()}px;background:${tone}`; cover.append(img); }
    const change = () => { if (mine !== turn) return; swap(); if (cover) document.body.append(cover); };
    if (document.startViewTransition) await document.startViewTransition(change).finished.catch(() => {}); else change();
    over(); if (mine !== turn) return;
    if (late) { tell = await Promise.race([ready, wait(6000)]); if (mine !== turn) return; } // the picture leaves at once, without a fade
    clear(); tell?.({ play: true });
  };
  enter.ready = tell => { if (lift) lift(tell); else tell({ play: true }); };
  enter.stop = home => { turn++; clear(); if (home) over(); };
  // what the pages need first is fetched once the home page is quiet, one page after the other
  const early = async () => { const got = new Set(), get = u => got.has(u) ? 0 : (got.add(u), fetch(u).then(r => r.text()).catch(() => ''));
    for (const u of Object.values(window.PAGES || {})) { const page = u.split('#')[0], at = page.slice(0, page.lastIndexOf('/') + 1), html = await get(page); if (!html) continue; const film = [...html.matchAll(/(?:poster|rel="preload" href)="(img\/[^"]+)"/g)].map(m => m[1]); await Promise.all(['page.js', 'style.css', ...film].map(f => get(at + f))); } };
  addEventListener('load', () => calm || setTimeout(early, 2500));
}
