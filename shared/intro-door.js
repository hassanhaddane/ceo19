/* Studio intro. The chain hangs on the studio door. You hear the session through it,
   you set the level on a fader, then you open the door. */
import { manager } from './three-kit.js';
import { chainVideo, chainPoster, reducedMotion } from './content.js';
import { score, pointer, clamp, q } from './cine.js';

export function doorIntro({ line, ask, enter }) {
  const el = document.createElement('div'); el.className = 'di'; const N = 40;
  el.innerHTML = `<div class="di-door"><div class="di-hang"><video src="${chainVideo}" poster="${chainPoster}" muted loop playsinline autoplay preload="auto" aria-label="The CEO 1.9 diamond chain, hanging on the studio door"></video></div><div class="di-lamp"></div>
    <button type="button" class="di-handle" tabindex="-1" aria-hidden="true"><i></i></button>
    <div class="di-ui"><h1>${line}</h1>
      <div class="di-fader"><label for="diLevel">${ask}</label><div class="di-track"><div class="di-leds" aria-hidden="true">${'<i></i>'.repeat(N)}</div><input id="diLevel" type="range" min="0" max="100" value="70" disabled></div><div class="di-ends" aria-hidden="true"><span>Silent</span><span>Loud</span></div></div>
      <button type="button" class="btn warm di-go" disabled>Setting up the room</button></div></div><div class="di-jamb"></div>`;
  document.body.append(el); document.documentElement.style.overflow = 'hidden'; scrollTo(0, 0);
  const $ = s => el.querySelector(s), door = $('.di-door'), hang = $('.di-hang'), v = $('video'), leds = [...el.querySelectorAll('.di-leds i')], inp = $('input'), go = $('.di-go'), jamb = $('.di-jamb'), ui = $('.di-ui'), handle = $('.di-handle i');
  v.play().catch(() => {});
  let k = 0, ready = false, opening = 0, th = .05, om = 0, last = performance.now(), lx = .5, ly = .4, px = 0, shown = 0, lit = -1, t = 0;
  const level = () => +inp.value / 100;
  const speak = () => inp.setAttribute('aria-valuetext', level() < .02 ? 'Silent' : `${inp.value} percent`); speak();
  inp.oninput = () => { om += .02 * (Math.random() < .5 ? -1 : 1); speak(); if (level() < .02) { if (score.on) score.set(false); return; } score.level(level()); if (!score.on) score.set(true); score.cutoff(420, .05); };
  inp.onchange = () => { if (level() >= .02) { score.set(true); score.cutoff(420, .05); } };
  manager.onProgress = (_, l, n) => { k = Math.max(k, l / n); };
  const done = () => { if (ready) return; k = 1; ready = true; el.classList.add('ready'); inp.disabled = false; go.disabled = false; go.textContent = enter; go.focus({ preventScroll: true }); };
  manager.onLoad = () => setTimeout(done, 300); setTimeout(done, 15000);

  return new Promise(res => {
    let told = false; const tell = () => { if (told) return; told = true; document.documentElement.style.overflow = ''; document.body.classList.add('live'); res({ sound: score.on }); };
    const loop = now => { const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt; const en = score.energy(t);
      // pendulum: the chain really hangs, your hand moves the air around it
      om += (-th * 9 - om * .9 + (pointer.tx - px) * 1.3) * dt * 1.6; px += (pointer.tx - px) * .08; th += om * dt;
      lx += ((pointer.tx + 1) / 2 - lx) * .07; ly += ((1 - (pointer.ty || .15)) / 2 - ly) * .07;
      const want = ready ? level() * (.84 + en * .3) : k * (.96 + .04 * Math.sin(t * 7)); shown += (want - shown) * (want > shown ? .3 : .12); const n = Math.round(clamp(shown) * N); if (n !== lit) { leds.forEach((x, i) => x.classList.toggle('on', i < n)); lit = n; }
      el.style.setProperty('--lx', lx * 100 + '%'); el.style.setProperty('--ly', ly * 100 + '%'); el.style.setProperty('--lv', ready ? level() : k * .7); el.style.setProperty('--en', en * (ready ? level() : .4));
      hang.style.transform = reducedMotion ? '' : `rotateZ(${th * 14}deg) rotateY(${(lx - .5) * 9}deg)`;
      if (opening) { const T = (now - opening) / 1000, h = clamp(T / .32), o = clamp((T - .3) / 2), e = o < .5 ? 4 * o ** 3 : 1 - Math.pow(-2 * o + 2, 3) / 2; handle.style.transform = `rotate(${Math.sin(h * Math.PI) * 26}deg)`; ui.style.opacity = 1 - clamp(T / .3);
        door.style.transform = `rotateY(${-104 * e}deg)`; door.style.filter = `brightness(${1 - e * .55})`; el.style.transform = `scale(${1 + e * .34})`; jamb.style.opacity = 1 - clamp((o - .62) / .3); if (o > .3) tell();
        if (o >= 1) { v.pause(); v.removeAttribute('src'); v.load(); el.remove(); return; } }
      requestAnimationFrame(loop); };
    const open = () => { if (opening || !ready) return; if (level() >= .02) { score.level(level()); score.set(true); score.hit('low'); score.cutoff(420, .01); setTimeout(() => score.cutoff(18000, .5), 520); } else score.set(false); om += .5; el.classList.add('going'); el.inert = true; if (reducedMotion) { tell(); el.remove(); opening = 1; return; } opening = performance.now(); };
    go.onclick = open; $('.di-handle').onclick = open;
    if (q.has('skip')) { el.remove(); tell(); return; }
    requestAnimationFrame(loop);
  });
}
