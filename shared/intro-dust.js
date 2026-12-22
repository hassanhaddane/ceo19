/* Face to face intro. The chain is made of dust. It gathers while the page loads, breaks where
   you touch it, leans to the side you look at, and flies apart to become the mask. */
import * as THREE from 'three';
import { manager } from './three-kit.js';
import { chainVideo, chainPoster, reducedMotion } from './content.js';
import { score, pointer, clamp, mix, smooth, mobile, shoot3d, q } from './cine.js';

const NOISE = `float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float grain(vec2 uv){ vec2 c = floor(uv * vec2(400., 225.)); return h1(c) * .72 + .28 * h1(floor(uv * vec2(60., 34.))); }
  uniform float uD, uTouch; uniform vec2 uP; uniform float uA; uniform vec2 uE;
  float side(float x){ return smoothstep(uE.x, uE.y, x) * smoothstep(1. - uE.x, 1. - uE.y, x); }
  float broken(vec2 uv){ float d = distance(uv * vec2(uA, 1.), uP * vec2(uA, 1.)); return max(uD * 1.02, uTouch * smoothstep(.17, .02, d)); }`;

export function dustIntro(set, { line, view = [0, .1, 7.5, 0, 0, 0, 30] }) {
  const { scene, camera, composer } = set, pass = composer.passes[0], pre = new THREE.Scene(), I = new THREE.Group(); pre.background = new THREE.Color(0x000000); pre.add(I);
  const skip = q.has('skip');
  const v = document.createElement('video'); Object.assign(v, { src: chainVideo, muted: true, loop: true, playsInline: true, preload: 'auto' }); v.setAttribute('playsinline', ''); v.play().catch(() => {});
  const vt = new THREE.VideoTexture(v); vt.minFilter = THREE.LinearFilter; vt.generateMipmaps = false;
  const poster = new THREE.TextureLoader().load(chainPoster);
  const U = { uV: { value: poster }, uD: { value: 1 }, uTouch: { value: 0 }, uP: { value: new THREE.Vector2(.5, .5) }, uA: { value: 16 / 9 }, uL: { value: new THREE.Vector2(.5, .5) }, uG: { value: 0 }, uT: { value: 0 }, uX: { value: 0 }, uH: { value: innerHeight }, uI: { value: 1 }, uE: { value: new THREE.Vector2(0, .2) } };
  const W = 3.95, H = W * 9 / 16;
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D uV; uniform vec2 uL; uniform float uG, uI; varying vec2 vU; ${NOISE}
      void main(){ vec3 c = pow(texture2D(uV, vU).rgb, vec3(2.2)); float e = side(vU.x) * smoothstep(.06, .3, vU.y) * smoothstep(1., .93, vU.y);
        float l = .4 + .95 * exp(-pow(distance(vU * vec2(uA, 1.), uL * vec2(uA, 1.)) / .46, 2.)); vec3 warm = mix(vec3(.93, .97, 1.06), vec3(1.16, .96, .76), smoothstep(-.2, 1., uG));
        float a = step(broken(vU), grain(vU)); gl_FragColor = vec4(c * e * l * warm * .74 * uI * a, 1.); }`, blending: THREE.AdditiveBlending })); I.add(plane);
  // one grain per texel block: same place, same colour as the picture it leaves
  const gx = mobile ? 200 : 330, gy = Math.round(gx * 9 / 16), n = gx * gy, uv = new Float32Array(n * 2), sd = new Float32Array(n), to = new Float32Array(n * 3); for (let i = 0; i < n; i++) { uv[i * 2] = ((i % gx) + .5 + (Math.random() - .5) * .8) / gx; uv[i * 2 + 1] = (Math.floor(i / gx) + .5 + (Math.random() - .5) * .8) / gy; sd[i] = Math.random(); const a = Math.random() * 6.283, r = .5 + Math.pow(Math.random(), .6) * 3.4; to[i * 3] = Math.cos(a) * r; to[i * 3 + 1] = (Math.random() - .5) * 3.6; to[i * 3 + 2] = Math.sin(a) * r * .8 - 3.4; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(to, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('s', new THREE.BufferAttribute(sd, 1));
  const pts = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: U,
    vertexShader: `attribute float s; uniform sampler2D uV; uniform float uT, uX, uH, uG, uI; uniform vec2 uL; varying vec3 vC; ${NOISE}
      vec3 fl(vec3 p){ return vec3(sin(p.y * 2.1 + uT * .5) + cos(p.z * 2.7 + uT * .3), sin(p.z * 2.3 + uT * .4) + cos(p.x * 2.5), sin(p.x * 2. + uT * .45) + cos(p.y * 3.1)); }
      void main(){ vec3 c = pow(texture2D(uV, uv).rgb, vec3(2.2)); float lum = dot(c, vec3(.33)); float b = broken(uv), on = step(grain(uv), b); vec3 p = vec3((uv - .5) * vec2(${W.toFixed(3)}, ${H.toFixed(3)}), 0.);
        float loose = uD * uD; vec2 away = (uv - uP) * vec2(uA, 1.); float near = uTouch * smoothstep(.2, .0, length(away)); p.xy += normalize(away + 1e-4) * near * (.05 + s * .16); p.z += near * s * .4; p += fl(p * 1.6 + s * 6.) * (near * .035 + loose * (.12 + s * .55)); p.xy *= 1. + loose * s * .7;
        float k = smoothstep(s * .35, s * .35 + .65, uX); k = k * k * (3. - 2. * k); vec3 q = position; q.xz = mat2(cos(uT * .1), -sin(uT * .1), sin(uT * .1), cos(uT * .1)) * q.xz; p = mix(p, q, k) + fl(p + s * 4.) * k * (1. - k) * 1.1; p.z += k * (1. - k) * 5. * s;
        vec4 m = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * m; float l = .4 + 1.2 * exp(-pow(distance(uv * vec2(uA, 1.), uL * vec2(uA, 1.)) / .5, 2.)); vC = mix(c * l * side(uv.x) * smoothstep(.06, .3, uv.y), vec3(.62, .7, .8) * (.3 + s), k * .8) * (1. - smoothstep(.72, 1., uX)) * uI + vec3(1.1, .5, .18) * near * lum * 2.;
        gl_PointSize = on * step(.035, lum) * (.0075 + .005 * s) * uH * projectionMatrix[1][1] / -m.z * .5; if (gl_PointSize < .01) gl_Position = vec4(2., 2., 2., 1.); }`,
    fragmentShader: 'varying vec3 vC; void main(){ float r = length(gl_PointCoord - .5); gl_FragColor = vec4(vC * smoothstep(.5, .12, r), 1.); }' })); pts.frustumCulled = false; I.add(pts);

  const el = document.createElement('div'); el.className = 'gi'; el.innerHTML = `<h1>${line}</h1><button type="button" class="gi-l" disabled><b>Silence</b><span>Enter without sound</span></button><button type="button" class="gi-r" disabled><b>Sound</b><span>Enter with sound</span></button>`;
  if (!skip) { document.body.append(el); document.documentElement.style.overflow = 'hidden'; scrollTo(0, 0); }
  const [bl, br] = el.querySelectorAll('button'), touch = matchMedia('(pointer: coarse)').matches;
  let joined = false, gone = false, k = 0, b0 = set.bloomPass.strength, ready = false, exit = 0, gaze = 0, look = 0, D = 1, T0 = 0, lastX = 9, lastY = 9, touchA = 0, hear;
  manager.onProgress = (_, l, m) => { k = Math.max(k, l / m); }; const loaded = new Promise(r => { manager.onLoad = () => setTimeout(r, 100); setTimeout(r, 15000); });
  for (const [b, s] of [[bl, -1], [br, 1]]) { b.onpointerenter = b.onfocus = () => { look = s; }; b.onpointerleave = b.onblur = () => { look = 0; }; }
  function tick(t, dt) { if (gone) return; if (!joined || !exit) set.bloomPass.strength = b0 * .35; T0 += dt; const nar = innerWidth < innerHeight; if (v.readyState > 1 && U.uV.value !== vt) U.uV.value = vt;
    I.position.set(0, nar ? .62 : .2, view[2] - 3.9); I.scale.setScalar(nar ? .72 : .78 * Math.min(1, innerWidth / innerHeight / 1.78)); U.uE.value.set(...(nar ? [0, .2] : [.2, .36])); // the close-up of the film never reaches the two words
    gaze += ((exit ? gaze : touch ? look : clamp(pointer.tx * 1.5, -1, 1) * .6 + look * .4) - gaze) * (1 - Math.exp(-dt * 4)); U.uG.value = gaze; I.rotation.y = gaze * .3; I.rotation.x = -pointer.y * .08; el.style.setProperty('--g', gaze.toFixed(3)); el.classList.toggle('to-l', gaze < -.25); el.classList.toggle('to-r', gaze > .25);
    // pointer on the picture plane
    const hh = Math.tan(camera.fov * Math.PI / 360) * 3.9, hw = hh * innerWidth / innerHeight, s = I.scale.x, tx = (pointer.tx * hw) / (W * s) + .5, ty = (pointer.ty * hh - I.position.y + view[1]) / (H * s) + .5; const sp = Math.hypot(pointer.tx - lastX, pointer.ty - lastY); lastX = pointer.tx; lastY = pointer.ty;
    touchA += ((sp > .0005 && sp < 4 && ready && !exit ? 1 : 0) - touchA) * (1 - Math.exp(-dt * (sp > .0005 ? 9 : .9))); U.uTouch.value = touchA; U.uP.value.lerp(new THREE.Vector2(tx, ty), .3); const id = pointer.tx || pointer.ty; U.uL.value.lerp(new THREE.Vector2(id ? tx : .5 + Math.sin(T0 * .6) * .22, id ? ty : .42), .08);
    const want = exit ? 1 : (ready ? 0 : 1 - .82 * Math.min(k, T0 / 1.4)); D += (want - D) * (1 - Math.exp(-dt * (exit ? 3.4 : 2.6))); U.uD.value = clamp(D); U.uT.value = t; U.uI.value = smooth(0, .8, T0);
    if (exit) { exit += dt; U.uX.value = clamp((exit - .15) / (reducedMotion ? .5 : 2.7)); if (U.uX.value >= 1) { gone = true; I.removeFromParent(); g.dispose(); el.remove(); } } }
  let raf, last = performance.now(), t = 0; const loop = now => { const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt; pointer.x += (pointer.tx - pointer.x) * .06; pointer.y += (pointer.ty - pointer.y) * .06; shoot3d(camera, view, t, { par: .32, hand: .005 }); tick(t, dt); composer.render(dt); raf = requestAnimationFrame(loop); };
  if (!skip) { pass.scene = pre; raf = requestAnimationFrame(loop); }
  return { video: v, texture: vt,
    /** hand the dust over to the real scene once it is built */
    join() { if (joined) return; joined = true; cancelAnimationFrame(raf); pass.scene = scene; if (!skip) scene.add(I); }, tick,
    async choose() { if (skip) { gone = true; document.body.classList.add('live'); setTimeout(() => scrollTo(0, +(q.get('at') ?? 0) * (document.documentElement.scrollHeight - innerHeight)), 60); return { sound: false }; }
      await loaded; ready = true; el.classList.add('ready'); bl.disabled = br.disabled = false;
      return new Promise(res => { const go = s => { if (exit) return; gaze = s ? 1 : -1; score.set(s); score.cutoff(900, .01); score.hit('chain'); el.classList.add('going'); el.inert = true; exit = .001; setTimeout(() => { document.documentElement.style.overflow = ''; document.body.classList.add('live'); res({ sound: s }); }, reducedMotion ? 0 : 1100); }; bl.onclick = () => go(false); br.onclick = () => go(true); }); } };
}
