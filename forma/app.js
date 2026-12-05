(() => {
  'use strict';
  const burger = document.getElementById('burger'), overlay = document.getElementById('overlay');
  const toggle = open => { overlay.hidden = !open; burger.setAttribute('aria-expanded', open); document.body.style.overflow = open ? 'hidden' : ''; document.body.classList.toggle('menu-open', open); };
  burger.addEventListener('click', () => toggle(overlay.hidden));
  overlay.querySelectorAll('a').forEach(a => a.addEventListener('click', () => toggle(false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') toggle(false); });

  // Show which responsive layout is active, so visitors can see the breakpoints change.
  const bp = document.getElementById('bp');
  const label = () => { const w = innerWidth; bp.textContent = (w > 1024 ? 'Desktop' : w > 680 ? 'Tablet' : 'Mobile') + ' layout'; };
  addEventListener('resize', label); label();

  document.querySelectorAll('.filters button').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('.filters button').forEach(x => x.classList.toggle('on', x === b));
    document.querySelectorAll('.card').forEach(c => c.classList.toggle('hide', b.dataset.f !== 'all' && c.dataset.c !== b.dataset.f));
  }));

  const form = document.getElementById('form'), msg = document.getElementById('msg');
  form.addEventListener('submit', e => {
    e.preventDefault();
    let ok = true;
    form.querySelectorAll('[required]').forEach(f => { const bad = !f.value.trim() || (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(f.value)); f.classList.toggle('invalid', bad); if (bad) ok = false; });
    if (!ok) { msg.textContent = 'Please add your name and a valid email.'; return; }
    msg.textContent = 'Thank you! This is a sample website, so nothing was sent.';
    form.reset();
  });
})();
