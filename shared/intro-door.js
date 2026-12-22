/* Studio intro. First the chain, while the room loads. Then you stand in the corridor, in front of
   the HKZ door: you hear the session through it, you set the level, you open it. The door is part
   of the 3D set: open() makes it swing and walks the camera in. */
import { manager } from './three-kit.js';
import { chainVideo, chainPoster, reducedMotion } from './content.js';
import { score, pointer, clamp, q } from './cine.js';

export function doorIntro({ line, ask, enter, open, arrive }) {
  const el = document.createElement('div'); el.className = 'di'; const N = 40;
  el.innerHTML = `<div class="di-velvet"><div class="di-hang"><video src="${chainVideo}" poster="${chainPoster}" muted loop playsinline autoplay preload="auto" aria-label="The CEO 1.9 diamond chain"></video></div><div class="di-lamp"></div><div class="di-bar" role="progressbar" aria-label="Loading"><i></i></div></div>
    <div class="di-ui" inert><h1>${line}</h1>
      <div class="di-fader"><label for="diLevel">${ask}</label><div class="di-track"><div class="di-leds" aria-hidden="true">${'<i></i>'.repeat(N)}</div><input id="diLevel" type="range" min="0" max="100" value="70"></div><div class="di-ends" aria-hidden="true"><span>Silent</span><span>Loud</span></div></div>
      <button type="button" class="btn warm di-go">${enter}</button></div>`;
  document.body.append(el); document.documentElement.style.overflow = 'hidden'; scrollTo(0, 0);
  const $ = s => el.querySelector(s), hang = $('.di-hang'), v = $('video'), leds = [...el.querySelectorAll('.di-leds i')], inp = $('input'), go = $('.di-go'), ui = $('.di-ui'), born = performance.now();
  v.play().catch(() => {});
  let k = 0, ready = false, gone = false, th = .05, om = 0, last = born, lx = .5, ly = .4, px = 0, shown = 0, lit = -1, t = 0, stop = false;
  const level = () => +inp.value / 100, speak = () => inp.setAttribute('aria-valuetext', level() < .02 ? 'Silent' : `${inp.value} percent`); speak();
  inp.oninput = () => { speak(); if (level() < .02) { if (score.on) score.set(false); return; } score.level(level()); if (!score.on) score.set(true); score.cutoff(420, .05); };
  inp.onchange = () => { if (level() >= .02) { score.set(true); score.cutoff(420, .05); } };
  manager.onProgress = (_, l, n) => { k = Math.max(k, l / n); el.style.setProperty('--k', k); };
  const done = () => { if (ready) return; ready = true; el.classList.add('ready'); arrive?.(); ui.inert = false; setTimeout(() => { if (!gone) go.focus({ preventScroll: true }); v.pause(); }, 1500); };
  // the chain gets its moment, even on a fast connection
  manager.onLoad = () => setTimeout(done, Math.max(300, 2600 - (performance.now() - born))); setTimeout(done, 15000);

  const api = new Promise(res => {
    const finish = () => { stop = true; el.remove(); document.documentElement.style.overflow = ''; document.body.classList.add('live'); res({ sound: score.on }); };
    const loop = now => { if (stop) return; const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt; const en = score.energy(t);
      om += (-th * 9 - om * .9 + (pointer.tx - px) * 1.3) * dt * 1.6; px += (pointer.tx - px) * .08; th += om * dt; lx += ((pointer.tx + 1) / 2 - lx) * .07; ly += ((1 - (pointer.ty || .15)) / 2 - ly) * .07;
      if (ready) { shown += (level() * (.84 + en * .3) - shown) * .2; const n = Math.round(clamp(shown) * N); if (n !== lit) { leds.forEach((x, i) => x.classList.toggle('on', i < n)); lit = n; } }
      else { el.style.setProperty('--lx', lx * 100 + '%'); el.style.setProperty('--ly', ly * 100 + '%'); hang.style.transform = reducedMotion ? '' : `rotateZ(${th * 14}deg) rotateY(${(lx - .5) * 9}deg)`; }
      requestAnimationFrame(loop); };
    const push = async () => { if (gone || !ready) return; gone = true; if (level() >= .02) { score.level(level()); score.set(true); score.hit('low'); score.cutoff(420, .01); setTimeout(() => score.cutoff(18000, .7), 900); } else score.set(false); el.classList.add('going'); ui.inert = true; await open(); finish(); };
    go.onclick = push; doorIntro.push = push;
    if (q.has('skip')) { ready = gone = true; stop = true; el.remove(); document.documentElement.style.overflow = ''; document.body.classList.add('live'); open(true); res({ sound: false }); return; }
    requestAnimationFrame(loop);
  });
  return api;
}
