/* The site itself (music, videos, shoot, drop, contact), one sheet shared by every world. */
import { CEO, releases, clips, drops, shoot, socials } from './content.js';
const tabs = { music: 'Music', videos: 'Live', shoot: 'Portraits', drop: 'Drop', contact: 'Contact' };
const views = {
  music: sel => `<h2>Music</h2><div class="rel">${releases.map(r => `<article id="rel-${r.id}"${sel === r.id ? ' class="sel"' : ''}><img src="${r.cover}" alt="${r.title} cover" loading="lazy"><h3>${r.title}</h3><p>${r.feat ? `with ${r.feat}, ` : ''}${r.when}</p><div class="row"><a class="btn solid" href="${r.spotify}" target="_blank" rel="noopener">Listen on Spotify</a><a class="btn" href="${r.youtube}" target="_blank" rel="noopener">Watch the video</a></div></article>`).join('')}</div>`,
  videos: () => `<h2>Live</h2><div class="vids">${clips.map(c => `<figure><video src="${c.src}" poster="${c.poster}" muted loop playsinline autoplay aria-label="${c.cap}"></video></figure>`).join('')}</div><h3 class="sub">Official videos</h3><div class="watch">${releases.map(r => `<a href="${r.youtube}" target="_blank" rel="noopener"><img src="${r.cover}" alt="" loading="lazy"><strong>${r.title}</strong><span>Watch<span class="sr-only"> ${r.title} on YouTube, opens in a new tab</span></span></a>`).join('')}</div>`,
  shoot: () => `<h2>Portraits</h2><div class="shots">${shoot.map(s => `<button type="button" data-full="${s.src}" aria-label="Open photo ${+s.n}"><img src="${s.small}" alt="CEO1.9 in the black mask and white balaclava, photo ${+s.n}" loading="lazy"></button>`).join('')}</div>`,
  drop: () => `<h2>Drop</h2><div class="drops">${drops.map(d => `<figure><img src="${d.img}" alt="${d.name}, design study"><figcaption>${d.name}</figcaption></figure>`).join('')}</div><p>These are design studies. Nothing is on sale and no date is announced. Leave an email and you hear about it first.</p><form class="row" data-fake><label class="sr-only" for="dropMail">Email</label><input class="field" id="dropMail" type="email" required placeholder="you@email.com"><button class="btn warm">Tell me first</button></form><p class="said" role="status"></p>`,
  contact: () => `<h2>Contact</h2><a class="mail" href="mailto:${CEO.email}">${CEO.email.replace('@', '<wbr>@')}</a><p>${CEO.bio}</p><ul class="links">${socials.map(s => `<li><a href="${s.url}" target="_blank" rel="noopener">${s.label}<span>${s.handle}</span></a></li>`).join('')}</ul>`,
};
const sheet = document.createElement('section'); sheet.className = 'sheet'; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true'); sheet.setAttribute('aria-label', 'CEO1.9'); sheet.inert = true;
sheet.innerHTML = `<div class="sheet-top"><div class="sheet-tabs" role="tablist">${Object.entries(tabs).map(([k, v]) => `<button type="button" role="tab" data-tab="${k}">${v}</button>`).join('')}</div><button type="button" class="sheet-x">Close</button></div><div class="sheet-in"></div>`;
const box = document.createElement('div'); box.className = 'box'; box.innerHTML = '<img alt="">';
document.body.append(sheet, box);
let last = null;
export const isOpen = () => sheet.classList.contains('open');
export const isSide = () => sheet.classList.contains('side');
let onClose = null, onTab = null;
/** A world can answer the tabs itself, to take you there instead of swapping the page */
export const setTabs = fn => { onTab = fn; };
export function openPanel(tab = 'music', sel, { side = isOpen() && isSide(), closed = isOpen() ? onClose : null } = {}) {
  sheet.classList.toggle('side', side); onClose = closed;
  if (!isOpen()) last = document.activeElement;
  sheet.querySelector('.sheet-in').innerHTML = views[tab](sel);
  sheet.querySelectorAll('[role=tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === tab));
  sheet.inert = false; sheet.classList.add('open'); document.body.classList.add('panel'); document.documentElement.style.overflow = 'hidden'; sheet.scrollTop = 0;
  sheet.querySelector('.sheet-x').focus({ preventScroll: true });
  if (sel) requestAnimationFrame(() => sheet.querySelector(`#rel-${sel}`)?.scrollIntoView({ block: 'center' }));
}
export function closePanel() { sheet.classList.remove('open'); document.body.classList.remove('panel'); sheet.inert = true; document.documentElement.style.overflow = ''; sheet.querySelectorAll('video').forEach(v => v.pause()); last?.focus?.({ preventScroll: true }); const c = onClose; onClose = null; c?.(); }
sheet.addEventListener('click', e => {
  const t = e.target.closest('[data-tab]'); if (t) return onTab && isSide() ? onTab(t.dataset.tab) : openPanel(t.dataset.tab);
  if (e.target.closest('.sheet-x')) return closePanel();
  const f = e.target.closest('[data-full]'); if (f) { box.firstChild.src = f.dataset.full; box.classList.add('open'); }
});
box.onclick = () => box.classList.remove('open');
sheet.addEventListener('submit', e => { e.preventDefault(); sheet.querySelector('.said').textContent = 'Noted. This is a mockup, so nothing was sent.'; });
addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (box.classList.contains('open')) box.classList.remove('open'); else if (isOpen()) closePanel(); });
