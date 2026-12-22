/* If a file is lost on a weak network, the film cannot start and the page would stay black.
   Try once more on its own, then say so and offer a way out. */
(() => {
  let done = false;
  const fail = () => {
    if (done || window.film) return; done = true;
    const u = new URL(location.href);
    if (!u.searchParams.has('retry')) { u.searchParams.set('retry', '1'); setTimeout(() => location.replace(u), 700); return; }
    const show = () => {
      const d = document.createElement('div'); d.className = 'lost'; d.setAttribute('role', 'alert');
      d.innerHTML = '<p>The connection dropped before the page was ready.</p><p><a class="btn solid" href="">Try again</a> <a class="btn" href="./">Change version</a></p>';
      d.querySelector('a').href = u.href; document.body.append(d);
    };
    document.body ? show() : addEventListener('DOMContentLoaded', show);
  };
  addEventListener('error', e => { if (e.target === window || e.target?.tagName === 'SCRIPT') fail(); }, true);
  addEventListener('unhandledrejection', fail);
})();
