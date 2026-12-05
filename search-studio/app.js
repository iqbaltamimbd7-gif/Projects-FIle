(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // Mobile nav
  const burger = $('burger'), nav = $('nav');
  burger.addEventListener('click', () => { const o = nav.classList.toggle('open'); burger.setAttribute('aria-expanded', o); });
  nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => { nav.classList.remove('open'); burger.setAttribute('aria-expanded', false); }));

  // Typing search box in the hero
  const phrases = ['construction manpower malaysia', 'italian restaurant near me', 'best seo studio'];
  let pi = 0, ci = 0, del = false;
  (function type() {
    const p = phrases[pi]; $('typed').textContent = p.slice(0, ci);
    if (!del && ci < p.length) ci++; else if (!del) { del = true; return setTimeout(type, 1600); }
    else if (ci > 0) ci--; else { del = false; pi = (pi + 1) % phrases.length; }
    setTimeout(type, del ? 35 : 75);
  })();

  // Snippet preview tool. Limits are approximate: about 60 characters for titles, 155 for descriptions.
  const T = { max: 60, warn: 50 }, D = { max: 155, warn: 120 };
  function bar(el, len, lim) {
    el.style.width = Math.min(100, len / lim.max * 100) + '%';
    el.style.background = len === 0 ? '#ccc' : len > lim.max ? '#e5533d' : len >= lim.warn ? '#5f9e3a' : '#f5b54a';
  }
  function bold(text, key) {
    const safe = esc(text); if (!key.trim()) return safe;
    const words = key.trim().split(/\s+/).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
    return safe.replace(new RegExp(`\\b(${words})\\b`, 'gi'), '<mark>$1</mark>');
  }
  function update() {
    const title = $('tTitle').value, desc = $('tDesc').value, key = $('tKey').value;
    let url; try { url = new URL($('tUrl').value.trim() || 'https://example.com'); } catch { url = new URL('https://example.com'); }
    $('pSite').textContent = url.hostname.replace(/^www\./, '');
    $('pCrumb').textContent = url.hostname + (url.pathname !== '/' ? ' › ' + url.pathname.split('/').filter(Boolean).join(' › ') : '');
    const cutT = title.length > T.max ? title.slice(0, T.max - 1).trim() + '…' : title;
    const cutD = desc.length > D.max ? desc.slice(0, D.max - 1).trim() + '…' : desc;
    $('pTitle').innerHTML = bold(cutT || 'Add a page title', key);
    $('pDesc').innerHTML = bold(cutD || 'Add a meta description so searchers know what the page offers.', key);
    $('tLen').textContent = `${title.length} / ${T.max}`; $('dLen').textContent = `${desc.length} / ${D.max}`;
    bar($('tBar'), title.length, T); bar($('dBar'), desc.length, D);
    const k = key.trim().toLowerCase();
    const checks = [
      [title.length >= T.warn && title.length <= T.max, title.length > T.max ? 'Title is too long and will be cut off' : title.length < T.warn ? 'Title could be longer and more descriptive' : 'Title length looks good'],
      [desc.length >= D.warn && desc.length <= D.max, desc.length > D.max ? 'Description will be cut off' : desc.length < D.warn ? 'Description is short: add a benefit or call to action' : 'Description length looks good'],
      [!!k && title.toLowerCase().includes(k), k ? (title.toLowerCase().includes(k) ? 'Focus keyword is in the title' : 'Add the focus keyword to the title') : 'Add a focus keyword'],
      [!!k && desc.toLowerCase().includes(k), k && desc.toLowerCase().includes(k) ? 'Focus keyword is in the description' : 'Use the focus keyword in the description'],
      [url.pathname.split('/').filter(Boolean).length <= 3, url.pathname.split('/').filter(Boolean).length <= 3 ? 'URL is short and readable' : 'URL is deep: try a shorter path']
    ];
    $('checks').innerHTML = checks.map(([ok, t]) => `<li class="${ok ? '' : 'bad'}">${esc(t)}</li>`).join('');
  }
  ['tUrl', 'tTitle', 'tDesc', 'tKey'].forEach(id => $(id).addEventListener('input', update));
  update();
  document.querySelectorAll('.device-tabs button').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('.device-tabs button').forEach(x => x.classList.toggle('on', x === b));
    $('preview').classList.toggle('mobile', b.dataset.d === 'mobile');
  }));

  // Count-up stats when visible
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; io.unobserve(e.target);
    const el = e.target, end = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0), t0 = performance.now();
    (function step(t) { const p = Math.min(1, (t - t0) / 1400), v = end * (1 - Math.pow(1 - p, 3)); el.textContent = v.toFixed(dec); if (p < 1) requestAnimationFrame(step); })(t0);
  }), { threshold: .5 });
  document.querySelectorAll('[data-count]').forEach(el => io.observe(el));

  // Audit form (sample only)
  const f = $('auditForm');
  f.addEventListener('submit', e => {
    e.preventDefault(); let ok = true;
    f.querySelectorAll('[required]').forEach(i => { const bad = !i.value.trim() || (i.type === 'email' && !/^\S+@\S+\.\S+$/.test(i.value)); i.classList.toggle('invalid', bad); if (bad) ok = false; });
    $('auditMsg').style.color = ok ? '' : '#b3261e';
    $('auditMsg').textContent = ok ? 'Thanks! This is a sample website, so no request was sent.' : 'Please add your website and a valid email.';
    if (ok) f.reset();
  });
})();
