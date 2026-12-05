(() => {
  'use strict';
  const burger = document.getElementById('burger'), nav = document.getElementById('nav');
  burger.addEventListener('click', () => { const o = nav.classList.toggle('open'); burger.setAttribute('aria-expanded', o); });
  nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => { nav.classList.remove('open'); burger.setAttribute('aria-expanded', false); }));

  // Discs follow the pointer slightly on large screens.
  const discs = document.querySelector('.discs');
  if (matchMedia('(pointer:fine)').matches && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
    addEventListener('pointermove', e => {
      const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
      discs.style.transform = `translate(${x * 24}px, ${y * 18}px)`;
    });
  }

  // Package buttons pre-fill the contact message.
  document.querySelectorAll('.plans a').forEach(a => a.addEventListener('click', () => {
    const plan = a.closest('article').querySelector('h3').textContent;
    document.querySelector('#form textarea').value = `I'm interested in the ${plan} package.`;
  }));

  const form = document.getElementById('form'), msg = document.getElementById('msg');
  form.addEventListener('submit', e => {
    e.preventDefault(); let ok = true;
    form.querySelectorAll('[required]').forEach(i => { const bad = !i.value.trim() || (i.type === 'email' && !/^\S+@\S+\.\S+$/.test(i.value)); i.classList.toggle('invalid', bad); if (bad) ok = false; });
    msg.style.color = ok ? '' : '#fda4af';
    msg.textContent = ok ? 'Thanks! This is a sample website, so no message was sent.' : 'Please add your name and a valid email.';
    if (ok) form.reset();
  });
})();
