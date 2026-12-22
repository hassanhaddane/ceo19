/* CEO1.9 film kit: set, camera rails, chain intro, score, relief portraits, mask, chain, wet floor. */
import * as THREE from 'three';
import { EffectComposer } from '../vendor/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../vendor/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../vendor/postprocessing/OutputPass.js';
import { ShaderPass } from '../vendor/postprocessing/ShaderPass.js';
import { Reflector } from '../vendor/objects/Reflector.js';
import { RoundedBoxGeometry } from '../vendor/geometries/RoundedBoxGeometry.js';
import { manager } from './three-kit.js';
import { CEO, chainVideo, track, shoot, reducedMotion } from './content.js';
import { openPanel, closePanel, setTabs, isOpen, isSide } from './panels.js';
export { THREE, manager, RoundedBoxGeometry, openPanel, closePanel, setTabs, isOpen };

export const q = new URLSearchParams(location.search);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
/** 0 → 1 → 0 window with soft edges */
export const win = (a, b, x, e = .03) => smooth(a, a + e, x) * (1 - smooth(b - e, b, x));
const texL = new THREE.TextureLoader(manager);
export const img = (url, srgb = true) => { const t = texL.load(url); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
/** Waits for the file, not for the screen: decode() is put on hold while the tab is in the background */
export const loaded = (im, src) => new Promise((ok, no) => { im.onload = ok; im.onerror = no; im.src = src; });
export const mobile = matchMedia('(max-width: 760px)').matches;

/* A lamp that does not reach a pixel costs nothing there: the shading is skipped where its light is below what a screen can show,
   or behind the surface. Same picture, and rooms with many lamps stay fluid. */
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replaceAll('RE_Direct( directLight,', `#ifdef USE_CLEARCOAT
  if ( directLight.visible && max( directLight.color.r, max( directLight.color.g, directLight.color.b ) ) > .0015 )
  #else
  if ( directLight.visible && dot( geometryNormal, directLight.direction ) > 0. && max( directLight.color.r, max( directLight.color.g, directLight.color.b ) ) > .0015 )
  #endif
  RE_Direct( directLight,`);

/* ── Set: renderer, composer, grade ── */
export function createSet(canvas, { fov = 38, bloom = .14, threshold = 1.05, radius = .6, exposure = 1, near = .05, far = 200, vignette = .35 } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 1.6));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = exposure;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(fov, 1, near, far);
  // only the scene needs smooth edges: it renders in its own 4x target, the effects work on a plain copy (same picture, far less memory traffic)
  const raw = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }), composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }));
  const first = new RenderPass(scene, camera), draw = first.render.bind(first), copy = new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ gl_FragColor = texture2D(tDiffuse, vUv); }' });
  copy.material.blending = THREE.NoBlending; first.setSize = (w, h) => raw.setSize(w, h); first.render = (r, write, read, dt, mask) => { draw(r, write, raw, dt, mask); copy.render(r, read, raw); };
  composer.addPass(first);
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(256, 256), bloom, radius, threshold); composer.addPass(bloomPass);
  // very hot diamond hits must sparkle, not fog the frame
  const hp = bloomPass.materialHighPassFilter; hp.fragmentShader = hp.fragmentShader.replace('texture2D( tDiffuse, vUv )', 'min(texture2D( tDiffuse, vUv ), vec4(uMax))').replace('void main', 'uniform float uMax;\nvoid main'); hp.uniforms.uMax = { value: 2.2 }; hp.needsUpdate = true;
  composer.addPass(new OutputPass());
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uFade: { value: 0 }, uFlash: { value: 0 }, uVig: { value: vignette }, uCA: { value: .0012 }, uSat: { value: 1 }, uTint: { value: new THREE.Color(1, 1, 1) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uFade, uFlash, uVig, uCA, uSat; uniform vec3 uTint; varying vec2 vUv;
      void main(){ vec2 d = vUv - .5; float r = dot(d, d); vec2 o = d * r * uCA * 8.;
        vec3 c = vec3(texture2D(tDiffuse, vUv + o).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - o).b);
        c = mix(vec3(dot(c, vec3(.299, .587, .114))), c, uSat) * uTint; c *= 1. - uVig * smoothstep(.12, .62, r);
        c = mix(c, vec3(1.), uFlash) * (1. - uFade); gl_FragColor = vec4(c, 1.); }`,
  });
  composer.addPass(grade);
  function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  addEventListener('resize', resize); resize();
  return { canvas, renderer, scene, camera, composer, bloomPass, resize, grade: grade.uniforms, pmrem: new THREE.PMREMGenerator(renderer) };
}

/** Photo-studio environment made of softboxes: [{ pos, size, color, i }] */
export function softboxEnv(set, boxes, { ambient = 0x05070a, intensity = 1 } = {}) {
  const s = new THREE.Scene(); s.background = new THREE.Color(ambient);
  for (const b of boxes) { const m = new THREE.Mesh(new THREE.PlaneGeometry(...b.size), new THREE.MeshBasicMaterial({ color: new THREE.Color(b.color ?? 0xffffff).multiplyScalar(b.i ?? 6), side: THREE.DoubleSide })); m.position.set(...b.pos); m.lookAt(0, 0, 0); s.add(m); }
  set.scene.environment = set.pmrem.fromScene(s, .02).texture; set.scene.environmentIntensity = intensity;
}
export const KEY_BOXES = [{ pos: [-4, 2.5, 3], size: [2.4, 5], i: 7 }, { pos: [5, 1, -1.5], size: [1, 6], i: 9, color: 0xdfe9ff }, { pos: [0, 6, 0], size: [6, 1.2], i: 5 }, { pos: [1.5, -1, 6], size: [1.6, 1], i: 1.2, color: 0xffd9b8 }];

/* ── Pointer, eased ── */
export const pointer = { x: 0, y: 0, tx: 0, ty: 0, down: false, px: innerWidth / 2, py: innerHeight / 2 };
addEventListener('pointermove', e => { pointer.tx = e.clientX / innerWidth * 2 - 1; pointer.ty = -(e.clientY / innerHeight * 2 - 1); pointer.px = e.clientX; pointer.py = e.clientY; });
addEventListener('pointerdown', () => { pointer.down = true; }); for (const n of ['pointerup', 'pointercancel', 'blur']) addEventListener(n, () => { pointer.down = false; });

/* ── Camera rail: keys { at, p, t, fov?, hold? } interpolated as one continuous move ── */
export function rail(keys, fov0 = 38) {
  const K = keys.map(k => [...k.p, ...k.t, k.fov ?? fov0]), T = keys.map(k => k.at), n = K.length;
  const M = K.map((v, i) => v.map((_, j) => (i === 0 || i === n - 1 || keys[i].hold) ? 0 : (K[i + 1][j] - K[i - 1][j]) / (T[i + 1] - T[i - 1])));
  return p => {
    p = clamp(p, T[0], T[n - 1]); let i = 0; while (i < n - 2 && p > T[i + 1]) i++;
    const h = T[i + 1] - T[i], k = (p - T[i]) / h, k2 = k * k, k3 = k2 * k;
    return K[i].map((a, j) => (2 * k3 - 3 * k2 + 1) * a + (k3 - 2 * k2 + k) * h * M[i][j] + (-2 * k3 + 3 * k2) * K[i + 1][j] + (k3 - k2) * h * M[i + 1][j]);
  };
}
const _r = new THREE.Vector3(), _u = new THREE.Vector3(), _t = new THREE.Vector3();
/** Place the camera: pointer moves the camera sideways around its target (true parallax), plus a breath of handheld. */
export function shoot3d(camera, v, time, { par = .25, hand = .006, portraitFov = 1.35 } = {}) {
  camera.position.set(v[0], v[1], v[2]); _t.set(v[3], v[4], v[5]); camera.lookAt(_t); camera.updateMatrix();
  _r.setFromMatrixColumn(camera.matrix, 0); _u.setFromMatrixColumn(camera.matrix, 1);
  const hx = reducedMotion ? 0 : (Math.sin(time * .7) + Math.sin(time * 1.31 + 2)) * hand, hy = reducedMotion ? 0 : (Math.sin(time * .9 + 1) + Math.sin(time * 1.7)) * hand;
  camera.position.addScaledVector(_r, pointer.x * par + hx).addScaledVector(_u, pointer.y * par * .5 + hy); camera.lookAt(_t);
  const f = innerWidth < innerHeight ? Math.min(95, v[6] * portraitFov) : v[6]; if (Math.abs(camera.fov - f) > .01) { camera.fov = f; camera.updateProjectionMatrix(); }
}

/* ── Score: the site's own track, with a filter each scene can close or open ── */
export const score = (() => {
  let el, ctx, filter, gain, an, data, on = false, e = 0, vol = .7;
  const init = () => { if (ctx) return; el = new Audio(track); el.loop = true; el.crossOrigin = 'anonymous'; ctx = new (window.AudioContext || window.webkitAudioContext)(); filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 18000; gain = ctx.createGain(); gain.gain.value = 0; an = ctx.createAnalyser(); an.fftSize = 256; an.smoothingTimeConstant = .7; data = new Uint8Array(an.frequencyBinCount); ctx.createMediaElementSource(el).connect(filter).connect(gain); gain.connect(an); an.connect(ctx.destination); };
  const show = () => document.querySelectorAll('[data-sound]').forEach(b => { b.textContent = on ? 'Sound on' : 'Sound off'; b.setAttribute('aria-pressed', on); });
  return {
    get on() { return on; }, get vol() { return vol; }, level(v) { vol = v; if (on && ctx) gain.gain.setTargetAtTime(v * .6, ctx.currentTime, .08); }, get ctx() { return ctx; }, get out() { return gain; },
    set(v) { on = v; if (v) { init(); ctx.resume(); el.play().catch(() => {}); } if (ctx) { gain.gain.cancelScheduledValues(ctx.currentTime); gain.gain.setTargetAtTime(v ? vol * .6 : 0, ctx.currentTime, v ? .6 : .2); if (!v) setTimeout(() => { if (!on) el.pause(); }, 900); } show(); },
    toggle() { this.set(!on); },
    cutoff(hz, s = .25) { if (ctx) filter.frequency.setTargetAtTime(hz, ctx.currentTime, s); },
    /** 0..1 bass energy; without sound the image keeps a calm pulse of its own */
    energy(t) { let v; if (on && an) { an.getByteFrequencyData(data); v = (data[1] + data[2] + data[3]) / 765; } else v = .25 + .2 * Math.pow(Math.max(0, Math.sin(t * 2.2)), 6); e += (v - e) * .25; return e; },
    /** short metallic or percussive hits */
    hit(kind = 'click') { if (!on || !ctx) return; const c = ctx, t = c.currentTime;
      if (kind === 'shutter' || kind === 'click') { const b = c.createBuffer(1, c.sampleRate * .09, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (c.sampleRate * (kind === 'click' ? .006 : .02))); const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); f.type = 'bandpass'; f.frequency.value = 2600; g.gain.value = .5; s.buffer = b; s.connect(f).connect(g).connect(c.destination); s.start(); }
      else for (const [k, a] of kind === 'chain' ? [[1840, .1], [2770, .07], [4110, .05], [5230, .03]] : [[58, .5], [87, .2]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = k * (1 + Math.random() * .03); g.gain.setValueAtTime(a, t); g.gain.exponentialRampToValueAtTime(.0001, t + (kind === 'chain' ? .5 : 1.1)); o.connect(g).connect(c.destination); o.start(); o.stop(t + 1.2); } },
  };
})();

/* ── Chain intro: CEO's animated chain; the pointer is the light; you go in through an opening eye ── */
export function chainIntro({ line, enter = 'Enter with sound', silent = 'Enter without sound' }) {
  const el = document.createElement('div'); el.className = 'ci';
  el.innerHTML = `<div class="ci-stage"><video src="${chainVideo}" muted loop playsinline autoplay preload="auto" aria-label="CEO 1.9 diamond chain on black velvet"></video></div><div class="ci-light"></div><div class="ci-ui"><h1>${line}</h1><div class="ci-btns"><button class="btn solid" disabled>${enter}</button><button class="btn" disabled>${silent}</button></div><div class="ci-bar" role="progressbar" aria-label="Loading"><i></i></div></div>`;
  document.body.append(el); document.documentElement.style.overflow = 'hidden'; scrollTo(0, 0);
  const st = el.querySelector('.ci-stage'), li = el.querySelector('.ci-light'), v = el.querySelector('video'), btns = el.querySelectorAll('button'); v.play().catch(() => {});
  let lx = .5, ly = .42, going = 0, zoom = 1, raf;
  const loop = now => { const tx = pointer.tx || Math.sin(now / 2600) * .35, ty = pointer.ty || .1; lx += ((tx + 1) / 2 - lx) * .07; ly += ((1 - ty) / 2 - ly) * .07;
    li.style.setProperty('--lx', lx * 100 + '%'); li.style.setProperty('--ly', ly * 100 + '%');
    if (going) { const k = clamp((now - going) / 1900), z = k * k * k; zoom = 1 + z * 2.4; li.style.opacity = 1 - k * 1.6; const o = clamp((now - going - 700) / 1200), s = Math.pow(o, 2.6);
      if (o > 0) { const w = innerWidth, h = innerHeight, cx = w / 2, cy = h / 2, rx = s * w * 1.5 + 2, ry = s * h * 2.4; el.style.clipPath = `path(evenodd, "M0 0H${w}V${h}H0Z M${cx - rx} ${cy}Q${cx} ${cy - ry * 1.15} ${cx + rx} ${cy}Q${cx} ${cy + ry * 1.05} ${cx - rx} ${cy}Z")`; }
      if (o >= 1) { el.remove(); v.pause(); v.removeAttribute('src'); v.load(); return; } }
    st.style.transform = `perspective(1200px) rotateY(${(lx - .5) * 7}deg) rotateX(${(.5 - ly) * 6}deg) scale(${zoom * 1.02})`; st.style.transformOrigin = '50% 74%';
    raf = requestAnimationFrame(loop); }; raf = requestAnimationFrame(loop);
  let ready = false; const done = () => { if (ready) return; ready = true; el.classList.add('ready'); btns.forEach(b => { b.disabled = false; }); btns[0].focus({ preventScroll: true }); };
  manager.onProgress = (_, l, t) => el.style.setProperty('--k', l / t); manager.onLoad = () => setTimeout(done, 200); setTimeout(done, 15000);
  return new Promise(res => {
    const go = s => { score.set(s); el.classList.add('going'); going = performance.now(); document.documentElement.style.overflow = ''; setTimeout(() => { document.body.classList.add('live'); res({ sound: s }); }, reducedMotion ? 0 : 650); };
    btns[0].onclick = () => go(true); btns[1].onclick = () => go(false);
    if (q.has('skip')) { el.remove(); cancelAnimationFrame(raf); document.documentElement.style.overflow = ''; document.body.classList.add('live'); setTimeout(() => scrollTo(0, +(q.get('at') ?? 0) * (document.documentElement.scrollHeight - innerHeight)), 60); res({ sound: false }); }
  });
}

/* ── Film: scroll is the projector ── */
export function film({ vh = 800, caps = [], scenes = [], cue = 'Scroll to move the camera', ease = 3.2, open = openPanel }) {
  document.body.classList.add('wide');
  const reel = document.createElement('div'); reel.className = 'reel'; reel.style.height = vh + 'vh';
  const bars = document.createElement('div'); bars.className = 'bars';
  const box = document.createElement('div'); box.className = 'caps';
  box.innerHTML = caps.map((c, i) => `<${c.pos === 'low' ? 'p' : 'section'} class="cap ${c.pos}" data-i="${i}">${c.html}</${c.pos === 'low' ? 'p' : 'section'}>`).join('');
  const hud = document.createElement('header'); hud.className = 'hud';
  hud.innerHTML = `<a class="mark" href="./" aria-label="CEO1.9, choose a version"><img src="${CEO.logoWhite}" alt="CEO1.9"></a><nav aria-label="Site"><button type="button" data-open="music">Music</button><button type="button" class="opt" data-open="videos">Live</button><button type="button" data-open="shoot">Portraits</button><button type="button" class="opt" data-open="drop">Drop</button><button type="button" data-open="contact">Contact</button><button type="button" data-sound aria-pressed="false">Sound off</button></nav>`;
  const nav = document.createElement('nav'); nav.className = 'rail'; nav.setAttribute('aria-label', 'Scenes'); nav.innerHTML = scenes.map((s, i) => `<button type="button" data-at="${s.at}"><span>${s.name}</span><i></i></button>`).join('');
  const hint = document.createElement('div'); hint.className = 'cue on'; hint.textContent = cue;
  document.body.append(bars, box, hud, nav, hint, reel);
  hud.addEventListener('click', e => { const o = e.target.closest('[data-open]'); if (o) open(o.dataset.open); if (e.target.closest('[data-sound]')) score.toggle(); });
  box.addEventListener('click', e => { const o = e.target.closest('[data-open]'); if (o) openPanel(o.dataset.open, o.dataset.sel); });
  const els = [...box.children]; els.forEach(x => { x.inert = true; });
  const max = () => document.documentElement.scrollHeight - innerHeight, go = at => scrollTo({ top: at * max(), behavior: reducedMotion ? 'auto' : 'smooth' });
  nav.addEventListener('click', e => { const b = e.target.closest('[data-at]'); if (b) go(+b.dataset.at); });
  return { p: +(q.get('at') ?? 0), v: 0, go, box, hint,
    update(dt) { const raw = max() > 0 ? scrollY / max() : 0; const prev = this.p; this.p += (raw - this.p) * (1 - Math.exp(-dt * ease)); this.v = (this.p - prev) / Math.max(dt, .001);
      pointer.x += (pointer.tx - pointer.x) * (1 - Math.exp(-dt * 3)); pointer.y += (pointer.ty - pointer.y) * (1 - Math.exp(-dt * 3));
      const live = document.body.classList.contains('live');
      caps.forEach((c, i) => { const on = live && this.p >= c.from && this.p <= c.to; if (els[i].classList.contains('on') !== on) { els[i].classList.toggle('on', on); els[i].inert = !on; } });
      let cur = 0; scenes.forEach((s, i) => { if (this.p >= s.at - .02) cur = i; }); [...nav.children].forEach((b, i) => b.setAttribute('aria-current', i === cur));
      hint.classList.toggle('on', live && this.p < .012 && !caps.some(c => c.pos === 'low' && c.from <= 0)); return this.p; } };
}
export function run(set, cb) { let last = performance.now(), t = 0, n = 0, acc = 0, warm = 0; const f = now => { const raw = (now - last) / 1000, dt = Math.min(.05, raw); last = now; t += dt;
  // keep it fluid: trade a little resolution for speed when the machine struggles
  if (document.body.classList.contains('live') && raw < .4 && ++warm > 50) { acc += raw; if (++n === 45) { const k = set.renderer.getPixelRatio(); if (acc / n > .0235 && k > .95) { set.renderer.setPixelRatio(Math.max(.95, k * .84)); set.resize(); warm = 20; } else if (acc / n > .03 && (set.slow = (set.slow ?? 0) + 1) < 4) { set.onSlow?.(); warm = 20; } n = acc = 0; } }
  if (!isOpen() || isSide()) { cb(t, dt); set.composer.render(dt); } requestAnimationFrame(f); }; requestAnimationFrame(f); }

/** Merge meshes that never move, one draw call per material. Pass the group that holds them. */
export function batch(root, skip = new Set()) {
  root.updateWorldMatrix(true, true); const inv = root.matrixWorld.clone().invert(), by = new Map(); root.traverse(o => { if (!o.isMesh || o === root || o.isInstancedMesh || skip.has(o) || Array.isArray(o.material) || !o.geometry.attributes.uv) return; for (let q = o; q && q !== root; q = q.parent) if (skip.has(q)) return; const k = o.material.uuid + o.castShadow; (by.get(k) ?? by.set(k, []).get(k)).push(o); });
  for (const L of by.values()) { if (L.length < 2) continue; const P = [], N = [], U = []; const m = new THREE.Matrix4(); for (const o of L) { let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(m.multiplyMatrices(inv, o.matrixWorld)); for (const [a, k] of [[P, 'position'], [N, 'normal'], [U, 'uv']]) { const s = g.attributes[k].array; for (let i = 0; i < s.length; i++) a.push(s[i]); } o.removeFromParent(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); const o = new THREE.Mesh(g, L[0].material); o.castShadow = L[0].castShadow; o.receiveShadow = true; root.add(o); }
}
/* Pick objects that carry userData.pick = { label, act } */
export function picker(set, tagOn = true) {
  const ray = new THREE.Raycaster(), v = new THREE.Vector2(), tag = document.createElement('div'); tag.className = 'tag'; tag.setAttribute('aria-hidden', 'true'); document.body.append(tag);
  const list = []; let hot = null, d0 = null; const root = o => { while (o && !o.userData.pick) o = o.parent; return o; };
  const seen = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  const cast = e => { v.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight * 2 - 1)); ray.setFromCamera(v, set.camera); const h = ray.intersectObjects(list.filter(o => seen(o) && !o.userData.pick.off), true)[0]; return h ? root(h.object) : null; };
  const live = e => e.target === set.canvas || e.target.classList?.contains('reel') || e.target === document.body || e.target === document.documentElement;
  addEventListener('pointermove', e => { hot = live(e) && !isOpen() ? cast(e) : null; document.body.style.cursor = hot ? 'pointer' : ''; tag.classList.toggle('on', !!hot && tagOn); if (hot) { tag.textContent = hot.userData.pick.label; tag.style.left = e.clientX + 'px'; tag.style.top = e.clientY + 'px'; } });
  addEventListener('pointerdown', e => { d0 = live(e) ? [e.clientX, e.clientY] : null; });
  addEventListener('pointerup', e => { if (d0 && Math.hypot(e.clientX - d0[0], e.clientY - d0[1]) < 7 && !isOpen()) { const h = cast(e); if (h) { score.hit('click'); h.userData.pick.act(h); tag.classList.remove('on'); } } d0 = null; });
  return { add(o, label, act) { o.userData.pick = { label, act }; list.push(o); return o; }, get hot() { return hot; } };
}

/** Takes a product photo off its white background: only the white connected to the border goes, with a clean soft edge */
export function cutWhite(c, th = 246) {
  const w = c.width, h = c.height, x = c.getContext('2d', { willReadFrequently: true }), d = x.getImageData(0, 0, w, h), a = d.data, bg = new Uint8Array(w * h), st = [];
  const go = i => { if (!bg[i] && (a[i * 4 + 3] < 128 || Math.min(a[i * 4], a[i * 4 + 1], a[i * 4 + 2]) >= th)) { bg[i] = 1; st.push(i); } };
  for (let i = 0; i < w; i++) { go(i); go((h - 1) * w + i); } for (let j = 0; j < h; j++) { go(j * w); go(j * w + w - 1); }
  while (st.length) { const i = st.pop(), u = i % w; if (u) go(i - 1); if (u < w - 1) go(i + 1); if (i >= w) go(i - w); if (i < w * (h - 1)) go(i + w); }
  const R = 3, t = new Float32Array(w * h), o = new Float32Array(w * h), box = (src, dst, step, n, m, jump) => { for (let j = 0; j < m; j++) { let sum = 0; const b = j * jump; for (let k = -R; k <= R; k++) sum += src[b + clamp(k, 0, n - 1) * step]; for (let i = 0; i < n; i++) { dst[b + i * step] = sum / (2 * R + 1); sum += src[b + Math.min(n - 1, i + R + 1) * step] - src[b + Math.max(0, i - R) * step]; } } };
  box(Float32Array.from(bg, v => 1 - v), t, 1, w, h, w); box(t, o, w, h, w, 1); for (let i = 0; i < w * h; i++) a[i * 4 + 3] = Math.min(bg[i] ? 0 : 255, 255 * smooth(.42, .72, o[i])); x.putImageData(d, 0, 0);
}

/* ── The shoot in relief: real photo, real depth, lit by the scene ── */
const meta = await fetch(new URL('../assets/shoot/meta.json?v=d46d7ada', import.meta.url)).then(r => r.json());
export async function figure(n, { height = 1.85, relief = .17, boost = 1.5, rough = .62, seg = 170, normal = 1.1, env = .5, wide = false } = {}) {
  // wide: where the photograph cut through the jacket, the shoulder and the sleeve go on (…x- files)
  const s0 = shoot[n - 1], m = meta[s0.n], e = wide && m.wide || { l: 0, r: 0, b: 0 }, x_ = f => wide && m.wide ? f.replace(/-(cut|h|n)\./, 'x-$1.') : f, s = { ...s0, h: x_(s0.h), cut: x_(s0.cut), nor: x_(s0.nor) }, w0 = height * m.aspect, w = w0 * (1 + e.l + e.r), H = height * (1 + e.b);
  manager.itemStart(s.h); const im = new Image(); await loaded(im, s.h); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; manager.itemEnd(s.h);
  const g = new THREE.PlaneGeometry(w, H, Math.max(24, Math.round(seg * w / H)), seg), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const u = clamp(uv.getX(i)) * (c.width - 1), v = (1 - uv.getY(i)) * (c.height - 1), a = u | 0, b = v | 0, a1 = Math.min(a + 1, c.width - 1), b1 = Math.min(b + 1, c.height - 1), fu = u - a, fv = v - b, h = (X, Y) => d[(Y * c.width + X) * 4] / 255; p.setZ(i, mix(mix(h(a, b), h(a1, b), fu), mix(h(a, b1), h(a1, b1), fu), fv) * relief * height); }
  g.translate(w0 * (e.r - e.l) / 2, H / 2 - height * e.b, 0);
  const mt = new THREE.MeshPhysicalMaterial({ map: img(s.cut), normalMap: img(s.nor, false), normalScale: new THREE.Vector2(normal, normal), color: new THREE.Color().setScalar(boost), roughness: rough, envMapIntensity: env, alphaTest: .5, alphaToCoverage: true, side: THREE.FrontSide });
  // 0: whole, 1: gone. He comes apart in flakes, never as a fading picture
  const gone = { value: 0 }; if (wide) mt.onBeforeCompile = q => { q.uniforms.uGone = gone; q.fragmentShader = q.fragmentShader.replace('#include <common>', `#include <common>
  uniform float uGone; float gh(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); } float gn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(gh(i), gh(i + vec2(1, 0)), f.x), mix(gh(i + vec2(0, 1)), gh(i + 1.), f.x), f.y); }`)
    .replace('#include <map_fragment>', `#include <map_fragment>\n  if (uGone > 0.) { float k = gn(vMapUv * 9.) * .5 + gn(vMapUv * 34.) * .3 + gn(vMapUv * 120.) * .2; if (k * .72 + (1. - vMapUv.y) * .0 + abs(vMapUv.x - .5) * -.3 + .15 < uGone * 1.04) discard; }`); };
  const o = new THREE.Mesh(g, mt); o.castShadow = true; o.receiveShadow = false; o.userData.size = { w: w0, h: height }; o.userData.gone = gone; return o;
}
/** Where an image point (0..1 of the original photo) sits on a figure, local coordinates */
export function spot(fig, n, px, py) { const m = meta[shoot[n - 1].n], { w, h } = fig.userData.size; const fw = w / (m.aspect * m.h) * (2774 / 4160), fh = h / m.h; return new THREE.Vector3((px - m.x) * fw, h / 2 - (py - m.y) * fh, 0); }

/* ── The mask, sculpted from the shoot ── */
const EX = .15, EY = .115, RX = .1, RY = .043;
const shellAt = (x, y) => { const yy = clamp(-2 * y, -.999, .999), w = .355 * Math.pow(1 - yy * yy, .5) * (1 - .2 * yy) + .002, dp = .36 * Math.pow(1 - yy * yy, .46) * (1 - .06 * yy); const s = clamp(x / w, -1, 1), th = Math.asin(s); let z = dp * Math.cos(th);
  z += .016 * Math.exp(-Math.pow(x / .07, 2)) * Math.exp(-Math.pow((yy - .02) / .3, 2)) + .04 * Math.exp(-Math.pow((yy - .3) / .32, 2)) * Math.exp(-Math.pow(x / .15, 2)) + .012 * Math.exp(-Math.pow((yy - .74) / .16, 2)) * Math.exp(-Math.pow(x / .12, 2)) + .008 * Math.exp(-Math.pow((yy + .42) / .1, 2)) * Math.exp(-Math.pow(x / .26, 2));
  for (const e of [-1, 1]) z -= .02 * Math.exp(-(Math.pow((x - e * EX) / .13, 2) + Math.pow((y - EY) / .07, 2))); return { z, w, dp }; };
function maskTexture() { const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'); x.fillStyle = '#808080'; x.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 420; i++) { const r = 30 + Math.random() * 90, a = Math.random() * 1024, b = Math.random() * 1024, g = x.createRadialGradient(a, b, 0, a, b, r), l = Math.random() < .5 ? 0 : 255; g.addColorStop(0, `rgb(${l} ${l} ${l}/.05)`); g.addColorStop(1, `rgb(${l} ${l} ${l}/0)`); x.fillStyle = g; x.fillRect(a - r, b - r, 2 * r, 2 * r); }
  for (let i = 0; i < 46; i++) { x.strokeStyle = `rgb(255 255 255/${.05 + Math.random() * .16})`; x.lineWidth = .6 + Math.random(); const a = Math.random() * 1024, b = Math.random() * 1024; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + Math.random() * 90 - 45, b + Math.random() * 90 - 45, a + Math.random() * 200 - 100, b + Math.random() * 160 - 80); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; }
export function maskModel({ head = true, straps = true, bust = false, satin = false } = {}) {
  const refl = { uRefT: { value: null }, uRefM: { value: new THREE.Matrix4() }, uRefI: { value: 0 }, uRefG: { value: 0 } };
  const root = new THREE.Group(), lift = new THREE.Group(); root.add(lift); lift.position.set(0, .3, -.05); const shell = new THREE.Group(); shell.position.set(0, -.3, .05); lift.add(shell);
  const U = 150, V = 190, pos = [], uv = [], idx = [];
  for (let j = 0; j <= V; j++) { const v = j / V, y = .5 * Math.cos(v * Math.PI); for (let i = 0; i <= U; i++) { const th = (i / U * 2 - 1) * 1.27, { w, dp } = shellAt(0, y), x = w * Math.sin(th); let z = Math.abs(th) <= Math.PI / 2 ? shellAt(x, y).z : dp * Math.cos(th); pos.push(x, y, z); uv.push(i / U, 1 - v); } }
  for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const a = j * (U + 1) + i, b = a + 1, c = a + U + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const cut = m => { m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;').replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\nif (vObj.z > 0.) { vec2 e = vec2(abs(vObj.x) - ${EX}, vObj.y - ${EY} + (abs(vObj.x) - ${EX}) * .12) / vec2(${RX}, ${RY}); if (dot(e, e) < 1.) discard; }`); }; return m; };
  const bump = maskTexture();
  const black = cut(new THREE.MeshPhysicalMaterial(satin ? { color: 0x12171b, roughness: .43, metalness: .15, clearcoat: .3, clearcoatRoughness: .3, bumpMap: bump, bumpScale: 1.9 } : { color: 0x11161a, roughness: .34, metalness: .2, clearcoat: .45, clearcoatRoughness: .22, bumpMap: bump, bumpScale: 1.6 }));
  // the shell mirrors one picture (a cover, the chain) placed in the room: a real ray against a real rectangle
  if (satin) { const cb = black.onBeforeCompile; black.onBeforeCompile = s => { cb(s); Object.assign(s.uniforms, refl); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uRefT; uniform mat4 uRefM; uniform float uRefI, uRefG;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    if (uRefI > .001) { vec3 vd = normalize(vViewPosition), rw = inverseTransformDirection(reflect(-vd, normal), viewMatrix), wp = cameraPosition - (vec4(vViewPosition, 0.) * viewMatrix).xyz; vec3 rp = (uRefM * vec4(wp, 1.)).xyz, rd = (uRefM * vec4(rw, 0.)).xyz; float tt = -rp.z / rd.z; vec2 rq = rp.xy + rd.xy * tt;
      float ed = smoothstep(.54, .44, max(abs(rq.x), abs(rq.y))) * step(0., tt); vec3 rc = texture2D(uRefT, clamp(rq + .5, 0., 1.), 1.6).rgb; rc = mix(rc, rc * rc, uRefG); totalEmissiveRadiance += rc * ed * uRefI * (.35 + .65 * pow(1. - clamp(dot(vd, normal), 0., 1.), 1.5)); }`); }; }
  const inner = cut(new THREE.MeshStandardMaterial({ color: 0x050607, roughness: .9, side: THREE.BackSide }));
  const m = new THREE.Mesh(g, black), mi = new THREE.Mesh(g, inner); mi.scale.setScalar(.985); m.castShadow = true; shell.add(m, mi);
  const rubber = new THREE.MeshStandardMaterial({ color: 0x0a0c0e, roughness: .55 }), metal = new THREE.MeshStandardMaterial({ color: 0x8d979e, metalness: .9, roughness: .4, side: THREE.DoubleSide, alphaTest: .5 });
  const hc = document.createElement('canvas'); hc.width = 512; hc.height = 256; const hx = hc.getContext('2d'); hx.fillStyle = '#fff'; hx.fillRect(0, 0, 512, 256); hx.fillStyle = '#000'; for (let r = 0; r < 11; r++) for (let c = 0; c < 15; c++) { hx.beginPath(); hx.ellipse(c * 36 + (r % 2) * 18, r * 25, 14, 9.5, 0, 0, 7); hx.fill(); } metal.alphaMap = new THREE.CanvasTexture(hc);
  const eyes = [];
  for (const e of [-1, 1]) { const pts = []; for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2, x = e * EX + Math.cos(a) * RX * 1.01, y = EY + Math.sin(a) * RY * 1.02 - (Math.abs(x) - EX) * .12; pts.push(new THREE.Vector3(x, y, shellAt(x, y).z + .001)); }
    const rim = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 96, .006, 8, true), rubber); shell.add(rim);
    const mg = new THREE.PlaneGeometry(RX * 2.1, RY * 2.3, 14, 6), mp = mg.attributes.position; for (let i = 0; i < mp.count; i++) { const x = mp.getX(i) + e * EX, y = mp.getY(i) + EY - (Math.abs(x) - EX) * .12; mp.setXYZ(i, x, y, shellAt(clamp(x, -.32, .32), y).z - .017); } mg.computeVertexNormals(); const mm = new THREE.Mesh(mg, metal), bk = new THREE.Mesh(mg, new THREE.MeshBasicMaterial({ color: 0x010102 })); bk.position.z = -.012; shell.add(mm, bk); eyes.push(mm); }
  const ghost = new THREE.Group(); root.add(ghost);
  if (head) {
    const hg = new THREE.SphereGeometry(1, 96, 80), hp = hg.attributes.position; for (let i = 0; i < hp.count; i++) { let x = hp.getX(i), y = hp.getY(i), z = hp.getZ(i); const f = 1 + .012 * Math.sin(y * 9 + x * 3) * Math.sin(z * 5 + y * 2); hp.setXYZ(i, x * .338 * f, y * .455 * f + .015, z * .4 * f - .1); } hg.computeVertexNormals();
    const cloth = new THREE.MeshPhysicalMaterial({ color: 0xb9b7be, roughness: .66, sheen: .6, sheenColor: 0xffffff, sheenRoughness: .4 });
    const hd = new THREE.Mesh(hg, cloth); hd.castShadow = true; ghost.add(hd);
    const ng = new THREE.CylinderGeometry(.215, .265, .56, 140, 90, true), np = ng.attributes.position; for (let i = 0; i < np.count; i++) { const x = np.getX(i), y = np.getY(i), z = np.getZ(i), a = Math.atan2(x, z), w1 = y * 24 + Math.sin(a * 1.0 + .6) * 2.6 + Math.sin(a * 2.3 + y * 5) * .9, w2 = y * 41 - Math.sin(a * 1.6 - .4) * 3.1; const fo = Math.pow(.5 + .5 * Math.sin(w1), 1.7) * .075 + Math.pow(.5 + .5 * Math.sin(w2), 2.4) * .03, f = 1 + fo; np.setXYZ(i, x * f, y - .5, z * f - .1); } ng.computeVertexNormals(); const nk = new THREE.Mesh(ng, cloth); cloth.side = THREE.DoubleSide; nk.castShadow = true; ghost.add(nk);
    if (bust) { const P = [], I = [], A = 150, V = 80; for (let j = 0; j <= V; j++) { const v = j / V; for (let i = 0; i <= A; i++) { const a = i / A * Math.PI * 2, fr = Math.exp(-Math.pow((((a + Math.PI) % (Math.PI * 2)) - Math.PI) / .55, 2)), sh = smooth(.34, 1, v), st = 1 - smooth(0, .34, v); let rx = .3 + .035 * st + .08 * smooth(.1, .4, v) + sh * .74 + .75 * smooth(.86, 1, v), rz = .29 + .03 * st + .07 * smooth(.1, .4, v) + sh * .2; const y = -.6 - .34 * smooth(0, .4, v) * v / .4 * .55 - .06 * v - Math.pow(sh, 1.5) * .62 - 2.4 * smooth(.88, 1, v) - .13 * fr * (1 - v);
        const fo = .016 * Math.sin(a * 5 + v * 9 + Math.sin(a * 3) * 1.4) * (.3 + v) + .012 * Math.sin(v * 38 + Math.sin(a * 2 + 1) * 3) * smooth(.12, .4, v) + .02 * Math.pow(Math.abs(Math.sin(a * 2.5 + v * 3)), 6) * sh; P.push(Math.sin(a) * (rx + fo), y + fo * .6, Math.cos(a) * (rz + fo) - .09); if (i < A && j < V) { const b = j * (A + 1) + i; I.push(b, b + A + 1, b + 1, b + 1, b + A + 1, b + A + 2); } } }
      const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); cg.setIndex(I); cg.computeVertexNormals(); const jk = new THREE.Mesh(cg, new THREE.MeshPhysicalMaterial({ color: 0x0a0b0d, roughness: .86, sheen: .35, sheenColor: 0x8d97a3, sheenRoughness: .6, side: THREE.DoubleSide, envMapIntensity: .6 })); jk.receiveShadow = true; ghost.add(jk); }
  }
  if (straps) {
    const web = new THREE.MeshStandardMaterial({ color: 0x0c0e10, roughness: .85, side: THREE.DoubleSide });
    for (const [y0, y1] of [[.3, .33], [.12, .1], [-.12, -.03]]) { const P = [], I = [], N = 60; for (let i = 0; i <= N; i++) { const k = i / N, a = mix(-.5, Math.PI + .5, k), yy = mix(y0, y1, Math.sin(k * Math.PI)), rr = 1.04 * Math.sqrt(Math.max(.02, 1 - Math.pow((yy - .015) / .455, 2))); const X = Math.cos(a) * .336 * rr, Z = -Math.sin(a) * .412 * rr - .1; P.push(X, yy + .017, Z, X, yy - .017, Z); if (i < N) { const b = i * 2; I.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); } }
      const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); sg.setIndex(I); sg.computeVertexNormals(); (head ? ghost : shell).add(new THREE.Mesh(sg, web));
      for (const e of [-1, 1]) { const w = shellAt(0, y0).w; const b = new THREE.Mesh(new RoundedBoxGeometry(.05, .046, .014, 3, .006), rubber); b.position.set(e * (w * .955 + .008), y0, .105); b.rotation.y = e * 1.3; shell.add(b); const l = new THREE.Mesh(new RoundedBoxGeometry(.026, .03, .02, 2, .004), web); l.position.copy(b.position); l.position.x += e * .004; l.rotation.copy(b.rotation); shell.add(l);
        if (satin) { const { w: W, dp } = shellAt(0, y0), at = th => new THREE.Vector3(e * W * Math.sin(th), y0, dp * Math.cos(th)), c = at(1.2), t = at(1.02).sub(c).normalize(), up = new THREE.Vector3(0, 1, 0), nn = new THREE.Vector3().crossVectors(t, up).multiplyScalar(-e).normalize(); const G = new THREE.Group(); G.position.copy(c).addScaledVector(nn, .009); G.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(t, up, new THREE.Vector3().crossVectors(t, up))); const hard = new THREE.MeshPhysicalMaterial({ color: 0x0b0d0f, roughness: .28, clearcoat: .6 }); const ring = new THREE.Mesh(new THREE.TorusGeometry(.027, .0055, 10, 30, Math.PI), hard); ring.rotation.z = -Math.PI / 2; ring.position.x = .014; const bar = new THREE.Mesh(new RoundedBoxGeometry(.012, .066, .014, 3, .004), hard), b2 = bar.clone(); bar.position.x = .012; b2.position.x = -.014; G.add(ring, bar, b2); shell.add(G); b.visible = l.visible = false; } } }
  }
  /** points on the visible shell, for particles */
  const sample = () => { for (;;) { const y = .5 * Math.cos(Math.acos(1 - 2 * Math.random())), th = (Math.random() * 2 - 1) * 1.6, w = shellAt(0, y).w, x = w * Math.sin(th), z = Math.abs(th) < 1.57 ? shellAt(x, y).z : 0; const ex = (Math.abs(x) - EX) / RX, ey = (y - EY) / RY; if (ex * ex + ey * ey < 1) continue; return [x, y, z]; } };
  return { root, lift, shell, refl, head: ghost, black, eyes, sample, eye: e => new THREE.Vector3(e * EX, EY, shellAt(EX, EY).z) };
}

/* ── Diamond chain ── */
let _dia;
function pave() { if (_dia) return _dia; const S = 512, N = 12, d = new Uint8Array(S * S * 4), r = new Uint8Array(S * S * 4), m = new Uint8Array(S * S * 4), cell = S / N; const rnd = (i, j, k) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const j = Math.floor(y / cell), ox = (j % 2) * .5, i = Math.floor(x / cell - ox), cx = (x / cell - ox - i - .5) * 2, cy = (y / cell - j - .5) * 2, ii = ((i % N) + N) % N, rr = Math.hypot(cx, cy), q4 = (y * S + x) * 4; let nx = 0, ny = 0, ro = 90, al = 26;
    if (rr < .94) { const rot = rnd(ii, j, 1) * 6.28, tx = (rnd(ii, j, 2) - .5) * 1.1, ty = (rnd(ii, j, 3) - .5) * 1.1, a = Math.atan2(cy, cx) + rot, f = Math.floor(a / (Math.PI / 4)) * Math.PI / 4 + Math.PI / 8 - rot; ro = 26; al = 205 + rnd(ii, j, 4) * 50 - (rr > .8 ? 60 : 0); const t = rr < .42 ? 0 : rr < .7 ? .3 : .55; nx = Math.cos(f) * t + tx * .5; ny = Math.sin(f) * t + ty * .5; } else { nx = cx * .4; ny = cy * .4; }
    const l = Math.hypot(nx, ny, 1); d[q4] = (nx / l * .5 + .5) * 255; d[q4 + 1] = (ny / l * .5 + .5) * 255; d[q4 + 2] = (1 / l * .5 + .5) * 255; d[q4 + 3] = 255; r[q4] = r[q4 + 2] = 255; r[q4 + 1] = ro; r[q4 + 3] = 255; m[q4] = m[q4 + 1] = m[q4 + 2] = al; m[q4 + 3] = 255; }
  const T = a => { const t = new THREE.DataTexture(a, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t; }; return (_dia = { n: T(d), r: T(r), m: T(m) }); }
export function diamond({ repeat = [2.4, .8], color = 0xf2f6fa, env = 1.5 } = {}) { const { n, r, m } = pave(), N = n.clone(), R = r.clone(), A = m.clone(); for (const t of [N, R, A]) t.repeat.set(...repeat); return new THREE.MeshStandardMaterial({ color, map: A, metalness: 1, roughness: 1, roughnessMap: R, normalMap: N, normalScale: new THREE.Vector2(1, 1), envMapIntensity: env }); }
export function linkGeometry(seg = 72) { const p = []; for (let i = 0; i < 44; i++) { const a = i / 44 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); p.push(new THREE.Vector3(Math.sign(c) * Math.pow(Math.abs(c), .8) * .56, Math.sign(s) * Math.pow(Math.abs(s), .8) * .33, .16 * Math.sin(2 * a))); } const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, true), seg, .2, 16, true); g.scale(1, 1, .85); return g; }
/** Instanced Cuban links along any curve */
export function chainAlong(curve, { size = .2, count, material = diamond(), up = new THREE.Vector3(0, 0, 1), closed = false } = {}) {
  const len = curve.getLength(), n = count ?? Math.floor(len / (size * .5)), geo = linkGeometry(), m = new THREE.InstancedMesh(geo, material, n); m.castShadow = true; const M = new THREE.Matrix4(), S = new THREE.Vector3().setScalar(size), Q = new THREE.Quaternion(), B = new THREE.Matrix4(), tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, .7, .85));
  const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), P = new THREE.Vector3();
  m.userData.place = (c = curve) => { for (let i = 0; i < n; i++) { const u = closed ? i / n : i / (n - 1); c.getPointAt(u, P); c.getTangentAt(u, X); Y.crossVectors(up, X).normalize(); Z.crossVectors(X, Y); B.makeBasis(X, Y, Z); Q.setFromRotationMatrix(B).multiply(tilt); M.compose(P, Q, S); m.setMatrixAt(i, M); } m.instanceMatrix.needsUpdate = true; };
  m.userData.place(); m.frustumCulled = false; return m;
}
/** Star glints that catch the light as the camera moves */
export function glints(points, { size = .16, color = 0xffffff } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 0, 64, 64, 26); g.addColorStop(0, '#fff'); g.addColorStop(.25, 'rgb(255 255 255/.5)'); g.addColorStop(1, 'rgb(255 255 255/0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); for (let k = 0; k < 2; k++) { x.save(); x.translate(64, 64); x.rotate(k * Math.PI / 2 + .3); const l = x.createLinearGradient(-64, 0, 64, 0); l.addColorStop(0, 'rgb(255 255 255/0)'); l.addColorStop(.5, '#fff'); l.addColorStop(1, 'rgb(255 255 255/0)'); x.fillStyle = l; x.beginPath(); x.moveTo(-64, 0); x.lineTo(0, -2.2); x.lineTo(64, 0); x.lineTo(0, 2.2); x.fill(); x.restore(); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3)); G.setAttribute('seed', new THREE.Float32BufferAttribute(points.map(() => Math.random()), 1));
  const M = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { map: { value: new THREE.CanvasTexture(c) }, uS: { value: size }, uC: { value: new THREE.Color(color) }, uT: { value: 0 }, uH: { value: innerHeight }, uO: { value: 1 } },
    vertexShader: 'attribute float seed; uniform float uS, uT, uH; varying float vA; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vec3 d = normalize(cameraPosition - w.xyz); float k = sin(dot(d, vec3(41., 67., 53.)) * (1.5 + seed) + seed * 90. + uT * (.5 + seed)); vA = pow(max(0., k), 22.); vec4 mv = viewMatrix * w; gl_Position = projectionMatrix * mv; gl_PointSize = uS * (.5 + seed) * uH * projectionMatrix[1][1] / -mv.z * (.4 + vA); }',
    fragmentShader: 'uniform sampler2D map; uniform vec3 uC; uniform float uO; varying float vA; void main(){ gl_FragColor = vec4(uC * texture2D(map, gl_PointCoord).rgb * vA * 1.7 * uO, 1.); }' });
  const o = new THREE.Points(G, M); o.frustumCulled = false; return o;
}

/* ── Wet floor: blurred planar reflection laid over a lit floor ── */
export function wetFloor(w, d, { strength = .55, blur = .012, add = true, y = .004, res = mobile ? 512 : 900, rough = 1, fade = [6, 26], tint = 0xffffff } = {}) {
  const r = new Reflector(new THREE.PlaneGeometry(w, d), { textureWidth: res, textureHeight: res, multisample: 0, color: tint, shader: { name: 'Wet', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uS: { value: strength }, uB: { value: blur }, uR: { value: rough }, uF: { value: new THREE.Vector2(...fade) } },
    vertexShader: 'uniform mat4 textureMatrix; varying vec4 vP; varying vec3 vW; void main(){ vP = textureMatrix * vec4(position, 1.); vW = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 color; uniform sampler2D tDiffuse; uniform float uS, uB, uR; uniform vec2 uF; varying vec4 vP; varying vec3 vW;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
      void main(){ vec2 uv = vP.xy / vP.w; float w = n(vW.xz * 1.3) * .6 + n(vW.xz * 4.1) * .4; float bl = uB * mix(.5, 1.7, w); vec2 j = (vec2(n(vW.xz * 7.), n(vW.xz * 7. + 9.)) - .5) * uB * 1.6 * uR; vec3 c = vec3(0.); float s = 0.;
        for (int i = -4; i <= 4; i++) { float k = exp(-float(i * i) * .12); c += min(texture2D(tDiffuse, uv + j + vec2(float(i) * bl * .22, float(i) * bl)).rgb, vec3(4.)) * k; s += k; } c = c / s * color;
        vec3 V = normalize(cameraPosition - vW); float f = .28 + .72 * pow(1. - abs(V.y), 2.2); float a = uS * f * mix(1., .55 + .6 * w, uR) * (1. - smoothstep(uF.x, uF.y, distance(cameraPosition, vW)));
        gl_FragColor = ${add ? 'vec4(c * a, 1.)' : 'vec4(c, a)'}; }` } });
  r.material.transparent = true; r.material.depthWrite = false; if (add) r.material.blending = THREE.AdditiveBlending; r.rotation.x = -Math.PI / 2; r.position.y = y; r.renderOrder = 1; return r;
}

/* Text as an object in the set, so things can pass in front of it */
export async function sign(text, { font = 'Anton', weight = 400, px = 300, height = 1, color = '#fff', glow = 1, lit = false, spacing = 0 } = {}) {
  await document.fonts.load(`${weight} ${px}px "${font}"`); const c = document.createElement('canvas'), x = c.getContext('2d'), f = `${weight} ${px}px "${font}"`; x.font = f; x.letterSpacing = spacing + 'px'; const w = Math.ceil(x.measureText(text).width) + 40; c.width = w; c.height = Math.ceil(px * 1.3); x.font = f; x.letterSpacing = spacing + 'px'; x.fillStyle = color; x.textBaseline = 'middle'; x.fillText(text, 20, c.height / 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const M = lit ? new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .8 }) : new THREE.MeshBasicMaterial({ map: t, transparent: true, color: new THREE.Color().setScalar(glow), depthWrite: false }); return new THREE.Mesh(new THREE.PlaneGeometry(height * w / c.height, height), M);
}
/** soft volumetric beam (additive cone) */
export function beam(len = 6, r0 = .1, r1 = 1.4, color = 0xffffff, o = .12) { const g = new THREE.CylinderGeometry(r0, r1, len, 48, 1, true); g.translate(0, -len / 2, 0); const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(color) }, o: { value: o } }, vertexShader: 'varying vec2 vU; varying vec3 vN, vV; void main(){ vU = uv; vec4 p = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }', fragmentShader: 'uniform vec3 c; uniform float o; varying vec2 vU; varying vec3 vN, vV; void main(){ float e = pow(abs(dot(vN, vV)) + 1e-5, 2.2); gl_FragColor = vec4(c * o * e * pow(max(vU.y, 0.), 1.6), 1.); }' }); const b = new THREE.Mesh(g, m); b.frustumCulled = false; return b; }
export function dust(n, box, { size = .012, color = 0xffffff, o = .5 } = {}) { const p = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) p[i * 3 + k] = (Math.random() - .5) * box[k]; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), r = x.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, '#fff'); r.addColorStop(1, 'rgb(255 255 255/0)'); x.fillStyle = r; x.fillRect(0, 0, 32, 32); return new THREE.Points(g, new THREE.PointsMaterial({ size, map: new THREE.CanvasTexture(c), color, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending })); }
