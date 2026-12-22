/* English content for the film worlds. Same verified facts and links as world.js. */
import { CEO as C, releases as R, clips as K, drops as D, socials, reducedMotion } from './world.js';
export { socials, reducedMotion };
const A = new URL('../assets/', import.meta.url).href;
export const CEO = { ...C, city: 'Fez',
  bio: 'Samadi, known as CEO1.9, is an independent Moroccan artist based in Fez. The project joins the sound of international contemporary rap with words, references and images taken from everyday Moroccan life. It launched officially at the end of 2025.' };
const when = { 'bcp-dargent': 'Latest release', 'machi-batel': '4 June 2026', timals: '22 May 2026', fantastique: '24 March 2026', kritika: '2 January 2026', original: '31 October 2025' };
export const releases = R.map(r => ({ ...r, when: when[r.id] }));
const capt = ['The crowd, facing the stage', 'On stage', 'From the back of the stage', 'The crowd at night', 'Side of the stage', 'Front rows'];
export const clips = K.map((c, i) => ({ ...c, cap: capt[i] }));
export const drops = [{ ...D[0], name: 'Oversized hoodie' }, { ...D[1], name: 'Graphic T-shirt' }];
export const shoot = Array.from({ length: 13 }, (_, i) => { const n = String(i + 1).padStart(2, '0'); return { n, src: `${A}shoot/${n}.webp`, small: `${A}shoot/${n}-s.webp`, cut: `${A}shoot/${n}-cut.webp`, nor: `${A}shoot/${n}-n.webp`, h: `${A}shoot/${n}-h.png` }; });
export const chainVideo = `${A}chain/chain.mp4`;
export const chainPoster = `${A}chain/chain.jpg`;
export const track = new URL('../pub/audio/ceo19.mp3', import.meta.url).href;
export const fezTime = () => new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: C.tz }).format(new Date());
export const esc = s => String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m]);
