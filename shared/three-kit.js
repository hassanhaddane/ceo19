/* Shared Three.js kit for the 3D worlds: renderer, neon outline on hover, bloom, procedural materials. */
import * as THREE from 'three';
import { EffectComposer } from '../vendor/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/postprocessing/RenderPass.js';
import { OutlinePass } from '../vendor/postprocessing/OutlinePass.js';
import { UnrealBloomPass } from '../vendor/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../vendor/postprocessing/OutputPass.js';
import { RoomEnvironment } from '../vendor/environments/RoomEnvironment.js';
import { GTAOPass } from '../vendor/postprocessing/GTAOPass.js';
import { BokehPass } from '../vendor/postprocessing/BokehPass.js';
import { GLTFLoader } from '../vendor/loaders/GLTFLoader.js';
import { HDRLoader } from '../vendor/loaders/HDRLoader.js';

export { THREE };

export function createStage(canvas, { fov = 40, bloom = .35, exposure = 1, env = .25, ao = false, dof = null } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = env;
  const camera = new THREE.PerspectiveCamera(fov, 1, .05, 200);
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  let aoPass = null, dofPass = null;
  if (ao) { aoPass = new GTAOPass(scene, camera, 256, 256); aoPass.blendIntensity = ao === true ? .9 : ao; aoPass.updateGtaoMaterial({ radius: .35, distanceExponent: 1.4, thickness: 1, scale: 1 }); composer.addPass(aoPass); }
  const outline = new OutlinePass(new THREE.Vector2(256, 256), scene, camera);
  Object.assign(outline, { edgeStrength: 4.5, edgeGlow: .9, edgeThickness: 1.6, pulsePeriod: 0 });
  outline.visibleEdgeColor.set('#8fdcff'); outline.hiddenEdgeColor.set('#1b6fd1');
  composer.addPass(outline);
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(256, 256), bloom, .6, .82);
  composer.addPass(bloomPass);
  if (dof) { dofPass = new BokehPass(scene, camera, { focus: dof.focus ?? 1, aperture: dof.aperture ?? .002, maxblur: dof.maxblur ?? .006 }); composer.addPass(dofPass); }
  composer.addPass(new OutputPass());
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false); composer.setSize(w, h);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();
  return { renderer, scene, camera, composer, outline, bloomPass, aoPass, dofPass, pmrem, resize };
}

/* Hover + click on groups flagged with userData.hot = { id, label } */
export function createPicker({ canvas, camera, scene, outline, onHover, onPick }) {
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(9, 9);
  let hovered = null, down = null;
  const hotRoot = o => { while (o && !o.userData.hot) o = o.parent; return o; };
  const setNdc = e => { const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); };
  const cast = () => { ray.setFromCamera(ndc, camera); const hit = ray.intersectObjects(scene.children, true).find(i => i.object.visible && hotRoot(i.object)); return hit ? hotRoot(hit.object) : null; };
  let enabledNow = true;
  canvas.addEventListener('pointermove', setNdc);
  canvas.addEventListener('pointerleave', () => ndc.set(9, 9));
  canvas.addEventListener('pointerdown', e => { setNdc(e); down = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerup', e => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6 && enabledNow) { setNdc(e); const h = cast(); if (h) onPick?.(h); } down = null; });
  return {
    update(enabled = true) {
      enabledNow = enabled;
      const h = enabled ? cast() : null;
      if (h !== hovered) { hovered = h; outline.selectedObjects = h ? [h] : []; canvas.style.cursor = h ? 'pointer' : ''; onHover?.(h); }
      return hovered;
    },
    set(obj) { hovered = obj; outline.selectedObjects = obj ? [obj] : []; },
  };
}

/* ── Procedural textures ── */
const canvasTex = (w, h, draw, { repeat = [1, 1], color = true } = {}) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 8;
  if (color) t.colorSpace = THREE.SRGBColorSpace; return t;
};
function noise(ctx, w, h, amp, base = 128, scale = 1) {
  const img = ctx.getImageData(0, 0, w, h), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - .5) * amp * scale; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  ctx.putImageData(img, 0, 0);
}
export const tex = {
  leather(hex = '#121316', stitch = true) {
    const map = canvasTex(1024, 1024, (x, w, h) => {
      x.fillStyle = hex; x.fillRect(0, 0, w, h); noise(x, w, h, 26);
      for (let i = 0; i < 2600; i++) { x.fillStyle = `rgb(255 255 255/${Math.random() * .03})`; x.beginPath(); x.arc(Math.random() * w, Math.random() * h, Math.random() * 3, 0, 7); x.fill(); }
      if (stitch) { x.strokeStyle = 'rgb(200 205 210/.55)'; x.lineWidth = 4; x.setLineDash([14, 10]); x.strokeRect(34, 34, w - 68, h - 68); }
    });
    const bump = canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#808080'; x.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const g = 90 + Math.random() * 80; x.fillStyle = `rgb(${g} ${g} ${g})`; x.beginPath(); x.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 2.4, 0, 7); x.fill(); } }, { repeat: [3, 3], color: false });
    return new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 1.4, roughness: .58, metalness: .05 });
  },
  foam(hex = '#1a1c1f') {
    const bump = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#7a7a7a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 7000; i++) { const g = 60 + Math.random() * 120; x.fillStyle = `rgb(${g} ${g} ${g})`; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }, { repeat: [6, 6], color: false });
    return new THREE.MeshStandardMaterial({ color: hex, roughness: 1, bumpMap: bump, bumpScale: 2 });
  },
  wood(hex = '#3a2518', repeat = [2, 1]) {
    const map = canvasTex(1024, 512, (x, w, h) => {
      x.fillStyle = hex; x.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 2) { const k = Math.sin(y * .05 + Math.sin(y * .013) * 4) * .5 + .5; x.fillStyle = `rgb(0 0 0/${k * .22})`; x.fillRect(0, y, w, 1 + Math.random()); }
      noise(x, w, h, 14);
    }, { repeat });
    return new THREE.MeshStandardMaterial({ map, roughness: .45, metalness: 0 });
  },
  tiles(hex = '#8d9195', grout = '#5f6367', n = 6) {
    const map = canvasTex(1024, 1024, (x, w, h) => {
      const s = w / 4; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = Math.random() * 14 - 7; x.fillStyle = hex; x.fillRect(i * s, j * s, s, s); x.fillStyle = `rgb(${v > 0 ? 255 : 0} ${v > 0 ? 255 : 0} ${v > 0 ? 255 : 0}/${Math.abs(v) / 100})`; x.fillRect(i * s, j * s, s, s); }
      noise(x, w, h, 12); x.strokeStyle = grout; x.lineWidth = 5; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * s, 0); x.lineTo(i * s, h); x.stroke(); x.beginPath(); x.moveTo(0, i * s); x.lineTo(w, i * s); x.stroke(); }
    }, { repeat: [n, n] });
    return new THREE.MeshStandardMaterial({ map, roughness: .32, metalness: 0 });
  },
  plaster(hex = '#e4e6e3', repeat = [3, 2]) {
    const map = canvasTex(512, 512, (x, w, h) => { x.fillStyle = hex; x.fillRect(0, 0, w, h); noise(x, w, h, 10); }, { repeat });
    return new THREE.MeshStandardMaterial({ map, roughness: .92 });
  },
  label(w, h, draw) { return canvasTex(w, h, draw); },
};
export const mat = {
  chrome: () => new THREE.MeshStandardMaterial({ color: 0xdfe5ea, metalness: 1, roughness: .16 }),
  brass: () => new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 1, roughness: .28 }),
  alu: () => new THREE.MeshStandardMaterial({ color: 0xb9c0c6, metalness: .9, roughness: .38 }),
  plastic: (c = 0x111111, r = .35) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0 }),
  glow: (c = 0x8fdcff, i = 3) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i }),
};

/* Image textures with progress reporting */
export function loaderWith(onProgress, onDone) {
  const m = new THREE.LoadingManager(onDone, (_, l, t) => onProgress?.(l / t));
  const tl = new THREE.TextureLoader(m);
  return url => { const t = tl.load(url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
}

/* Video texture (muted, looping playlist) */
export function videoTexture(sources) {
  const v = document.createElement('video'); Object.assign(v, { muted: true, playsInline: true, crossOrigin: 'anonymous', preload: 'auto' });
  let i = 0; const next = () => { v.src = sources[i++ % sources.length]; v.play().catch(() => {}); };
  v.addEventListener('ended', next); next();
  const t = new THREE.VideoTexture(v); t.colorSpace = THREE.SRGBColorSpace; return { texture: t, video: v };
}

/* Smooth camera moves */
export function tween(obj, to, dur = 1000, ease = t => 1 - Math.pow(1 - t, 3)) {
  const from = {}; for (const k in to) from[k] = obj[k];
  const t0 = performance.now();
  return new Promise(res => { const step = now => { const k = Math.min(1, (now - t0) / dur), e = ease(k); for (const key in to) obj[key] = from[key] + (to[key] - from[key]) * e; k < 1 ? requestAnimationFrame(step) : res(); }; requestAnimationFrame(step); });
}

/* ── Real-world assets (Poly Haven, CC0) ── */
const PH = new URL('../assets/polyhaven/', import.meta.url).href;
export const manager = new THREE.LoadingManager();
const texLoader = new THREE.TextureLoader(manager);
const gltfLoader = new GLTFLoader(manager);
const hdrLoader = new HDRLoader(manager);

/* HDR environment: lights and reflections, optionally the visible background */
export function hdri(stage, name, { background = false, intensity = 1, blur = 0, rotation = 0, clamp = 0 } = {}) {
  hdrLoader.setDataType(clamp ? THREE.FloatType : THREE.HalfFloatType);
  return new Promise(res => hdrLoader.load(`${PH}hdri/${name}_1k.hdr`, t => {
    t.mapping = THREE.EquirectangularReflectionMapping;
    // clamp very hot pixels (street lamps) so a visible background does not blow out
    if (clamp && t.image.data instanceof Float32Array) { const d = t.image.data; for (let i = 0; i < d.length; i++) if (d[i] > clamp) d[i] = clamp; t.needsUpdate = true; }
    stage.scene.environment = stage.pmrem.fromEquirectangular(t).texture;
    stage.scene.environmentIntensity = intensity;
    stage.scene.environmentRotation.y = rotation;
    if (background) { stage.scene.background = t; stage.scene.backgroundBlurriness = blur; stage.scene.backgroundRotation.y = rotation; }
    res(t);
  }));
}

/* Scanned PBR material: colour, normal and roughness maps */
const pbrCache = {};
export function pbr(name, { repeat = [1, 1], color = 0xffffff, roughness = 1, normal = 1, metalness = 0, ...rest } = {}) {
  const load = (f, srgb) => { const t = texLoader.load(`${PH}textures/${name}/${f}`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return new THREE.MeshStandardMaterial({ map: load('diff.jpg', true), normalMap: load('nor.jpg'), roughnessMap: load('rough.jpg'), normalScale: new THREE.Vector2(normal, normal), color, roughness, metalness, ...rest });
}

/* glTF model: shadows on, scaled to a target height (metres) if asked */
export function model(name, { height, castShadow = true } = {}) {
  return new Promise((res, rej) => gltfLoader.load(`${PH}models/${name}/${name}_1k.gltf`, g => {
    const o = g.scene; o.traverse(m => { if (m.isMesh) { m.castShadow = castShadow; m.receiveShadow = true; } });
    if (height) { const b = new THREE.Box3().setFromObject(o), s = height / (b.max.y - b.min.y); o.scale.setScalar(s); }
    const b = new THREE.Box3().setFromObject(o); o.userData.size = b.getSize(new THREE.Vector3());
    res(o);
  }, undefined, rej));
}
