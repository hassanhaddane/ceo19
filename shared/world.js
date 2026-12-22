/* CEO1.9 — HKZ WORLD. Shared content for all five mockups.
 * Every URL below points at a real file of the site (public/) or at the
 * official links already used in src/data. Nothing is invented. */
const ROOT = new URL('../pub', import.meta.url).href.replace(/\/$/, '');
const a = p => ROOT + encodeURI(p);

export const CEO = {
  name: 'CEO1.9',
  crew: 'HKZ PROD',
  city: 'Fès',
  email: 'CEO1.9CONTACT@GMAIL.COM',
  bio: "Samadi, alias CEO1.9, est un artiste indépendant marocain basé à Fès. Son univers relie les sonorités du rap contemporain international à des paroles, des références et des images tirées du quotidien marocain. Lancé officiellement fin 2025, le projet développe une identité entre rap contemporain, culture locale, mode et narration visuelle.",
  tz: 'Africa/Casablanca',
  logoWhite: a('/logo/logo-ceo-officiel-blanc.webp'),
  logoBlack: a('/logo/logo-ceo-officiel-noir.webp'),
  hkz: a('/brands/hkz.png'),
  gps: a('/CEO19/WORLD/GPS HKZPROD.png'),
  grain: a('/images/grain.svg'),
  fonts: ROOT + '/fonts/',
};

export const releases = [
  { id: 'bcp-dargent', title: "BCP D'ARGENT", year: 'Dernière sortie', feat: null, cover: a('/releases/bcp-d-argent.webp'), color: '#3573a3', mood: 'Bling / école buissonnière',
    spotify: 'https://open.spotify.com/intl-fr/album/1sS9oT0NO7VIpaAey3AQFu', youtube: 'https://www.youtube.com/watch?v=QprpeYkvZFM', yt: 'QprpeYkvZFM' },
  { id: 'machi-batel', title: 'MACHI BATEL', year: '04.06.2026', feat: 'TFLOW', cover: a('/releases/machi-batel.webp'), color: '#3452f7', mood: 'Split / duo',
    spotify: 'https://open.spotify.com/album/3Yd9iZvIUZi0lfuDUNgpyu', youtube: 'https://www.youtube.com/watch?v=w75ypBVhefs', yt: 'w75ypBVhefs' },
  { id: 'timals', title: 'TIMALS', year: '22.05.2026', feat: null, cover: a('/releases/timals.webp'), color: '#1977bf', mood: 'Crew / quartier',
    spotify: 'https://open.spotify.com/album/2zupVGpwbgI6JqjLNrE0Ub', youtube: 'https://www.youtube.com/watch?v=9LiaS-4-bXo', yt: '9LiaS-4-bXo' },
  { id: 'fantastique', title: 'FANTASTIQUE', year: '24.03.2026', feat: null, cover: a('/releases/fantastique.webp'), color: '#3af1c1', mood: 'Brume / rêve',
    spotify: 'https://open.spotify.com/track/00oXokBv1uYCaVZ0CZnEly', youtube: 'https://www.youtube.com/watch?v=ZC7KdZrPafY', yt: 'ZC7KdZrPafY' },
  { id: 'kritika', title: 'KRITIKA', year: '02.01.2026', feat: null, cover: a('/releases/kritika.webp'), color: '#edddd0', mood: 'Sombre / impact',
    spotify: 'https://open.spotify.com/album/5K6jyORnYTaOEqoqLVkTBR', youtube: 'https://www.youtube.com/watch?v=7SMjf3VtAy8', yt: '7SMjf3VtAy8' },
  { id: 'original', title: 'ORIGINAL', year: '31.10.2025', feat: null, cover: a('/releases/original.webp'), color: '#0d4b6c', mood: 'Énergie / premier signal',
    spotify: 'https://open.spotify.com/album/6fbb8jE375XukMrc1P07Mx', youtube: 'https://www.youtube.com/watch?v=Q6KDTbOIsX8', yt: 'Q6KDTbOIsX8' },
];

export const photos = [
  { src: a('/media/archive/portrait.webp'), cap: 'Portrait — Original', w: 1, h: 1 },
  { src: a('/media/archive/bcp-van.webp'), cap: 'Van — BCP D\'ARGENT', w: 9, h: 16 },
  { src: a('/media/archive/facade.webp'), cap: 'Façade, le quartier', w: 1, h: 1 },
  { src: a('/media/archive/studio.webp'), cap: 'Studio HKZ PROD', w: 1, h: 1 },
  { src: a('/media/archive/timals-duo.webp'), cap: 'TIMALS — le duo', w: 2, h: 3 },
  { src: a('/media/archive/show-7.webp'), cap: 'Live — scène', w: 3, h: 4 },
  { src: a('/media/archive/street.webp'), cap: 'Rue, nuit', w: 1, h: 1 },
  { src: a('/media/archive/yellow-portrait.webp'), cap: 'Portrait jaune', w: 1, h: 1 },
  { src: a('/media/archive/bcp-night.webp'), cap: 'Nuit — BCP', w: 9, h: 16 },
  { src: a('/media/archive/timals-bicycle.webp'), cap: 'TIMALS — vélo', w: 2, h: 3 },
  { src: a('/media/archive/crowd.webp'), cap: 'La foule', w: 1, h: 1 },
  { src: a('/media/archive/show-13.webp'), cap: 'Live — backstage', w: 3, h: 4 },
];

export const clips = [
  { src: a('/media/world/crowd-front.mp4'), poster: a('/media/world/crowd-front.jpg'), cap: 'Foule — face scène' },
  { src: a('/media/world/performance.mp4'), poster: a('/media/world/performance.jpg'), cap: 'Performance' },
  { src: a('/media/world/stage-depth.mp4'), poster: a('/media/world/stage-depth.jpg'), cap: 'Profondeur de scène' },
  { src: a('/media/world/night-audience.mp4'), poster: a('/media/world/night-audience.jpg'), cap: 'Public de nuit' },
  { src: a('/media/world/stage-side.mp4'), poster: a('/media/world/stage-side.jpg'), cap: 'Côté scène' },
  { src: a('/media/world/crowd-close.mp4'), poster: a('/media/world/crowd-close.jpg'), cap: 'Foule — plan serré' },
];

export const drops = [
  { id: 'hoodie', name: 'Hoodie oversize', img: a('/media/drop-lab/hoodie-study.webp') },
  { id: 'tee', name: 'T-shirt graphique', img: a('/media/drop-lab/tshirt-study.webp') },
  { id: 'stickers', name: 'Pack stickers', img: CEO.logoWhite },
  { id: 'keychain', name: 'Porte-clés mallette', img: CEO.logoWhite },
];

export const socials = [
  { id: 'instagram', label: 'Instagram', handle: '@ceo_1.9', url: 'https://www.instagram.com/ceo_1.9/' },
  { id: 'tiktok', label: 'TikTok', handle: '@ceo1.9', url: 'https://www.tiktok.com/@ceo1.9' },
  { id: 'youtube', label: 'YouTube', handle: 'CEO1.9', url: 'https://www.youtube.com/channel/UC-oWazYr0IIBXWhrwRPzulw' },
  { id: 'spotify', label: 'Spotify', handle: 'CEO1.9', url: 'https://open.spotify.com/intl-fr/artist/6pI0ipVy6K41YWoHqZVowd' },
  { id: 'hkz', label: 'HKZ PROD', handle: '@hkzprod', url: 'https://www.instagram.com/hkzprod/' },
];

/* Live Moroccan clock (Fès), shared by every world. */
export function casaTime(withSeconds = false) {
  return new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', ...(withSeconds ? { second: '2-digit' } : {}), timeZone: CEO.tz }).format(new Date());
}

export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Tiny procedural UI sound kit. Silent until the visitor opts in. */
export const sfx = (() => {
  let ctx = null, on = false;
  const ensure = () => (ctx ??= new (window.AudioContext || window.webkitAudioContext)());
  function tone(freq = 440, dur = 0.08, type = 'sine', gain = 0.05, slide = 0) {
    if (!on) return; const c = ensure(); const o = c.createOscillator(); const g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, c.currentTime);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), c.currentTime + dur);
    g.gain.setValueAtTime(gain, c.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + dur + 0.02);
  }
  function noise(dur = 0.12, gain = 0.04, hp = 1200) {
    if (!on) return; const c = ensure(); const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate); const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = c.createBufferSource(); s.buffer = buf; const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp;
    const g = c.createGain(); g.gain.value = gain; s.connect(f).connect(g).connect(c.destination); s.start();
  }
  return {
    get on() { return on; },
    get ctx() { return ctx; },
    toggle() { on = !on; if (on) ensure().resume(); return on; },
    hover: () => tone(880, 0.05, 'sine', 0.025),
    click: () => { tone(220, 0.09, 'triangle', 0.06, -80); noise(0.05, 0.02, 3000); },
    open: () => tone(330, 0.25, 'sine', 0.05, 330),
    close: () => tone(520, 0.2, 'sine', 0.04, -300),
    static: (d = 0.25) => noise(d, 0.05, 600),
    tone, noise,
  };
})();
