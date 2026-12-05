(() => {
  'use strict';
  const menu = {
    antipasti: [
      ['Bruschetta al pomodoro', 'Grilled sourdough, vine tomatoes, garlic, basil', 18, 'bruschetta.webp'],
      ['Caprese di bufala', 'Buffalo mozzarella, heirloom tomatoes, olive oil', 26, 'caprese.webp', 'Popular'],
      ['Burrata e pomodorini', 'Creamy burrata, roasted cherry tomatoes, rocket', 32, 'burrata.webp'],
      ['Tagliere della casa', 'Bruschetta trio, olives, pecorino, focaccia', 38, 'board.webp']
    ],
    pasta: [
      ['Spaghetti al pomodoro', 'Slow-cooked San Marzano sauce, basil, parmigiano', 28, 'hero.webp', 'Signature'],
      ['Spaghetti al ragù', 'Eight-hour beef ragù, parmigiano reggiano', 34, 'ragu.webp'],
      ['Spaghetti al pesto', 'Genovese basil pesto, pine nuts, green beans', 30, 'pesto.webp', 'Veg'],
      ['Penne ai funghi', 'Wild mushrooms, cream, thyme, truffle oil', 32, 'penne.webp']
    ],
    pizza: [
      ['Margherita', 'Tomato, fior di latte, basil, olive oil', 29, 'pizza.webp', 'Popular'],
      ['Diavola', 'Tomato, mozzarella, spicy salami, chilli honey', 35, 'pizza.webp'],
      ['Quattro formaggi', 'Mozzarella, gorgonzola, fontina, parmigiano', 36, 'pizza.webp', 'Veg'],
      ['Burrata e prosciutto', 'Tomato, burrata, prosciutto, rocket', 42, 'burrata.webp']
    ],
    dolci: [
      ['Tiramisù della casa', 'Espresso-soaked savoiardi, mascarpone, cocoa', 19, 'tiramisu.webp', 'Signature'],
      ['Panna cotta', 'Vanilla bean cream, berry compote', 16, 'tiramisu.webp'],
      ['Cannoli siciliani', 'Crisp shells, ricotta, pistachio, orange', 17, 'tiramisu.webp'],
      ['Affogato', 'Vanilla gelato drowned in hot espresso', 14, 'tiramisu.webp']
    ]
  };
  const grid = document.getElementById('menuGrid');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function show(tab) {
    grid.innerHTML = menu[tab].map(([n, d, p, img, tag], i) =>
      `<article class="dish" style="animation-delay:${i * 60}ms"><img src="img/${img}" alt="" loading="lazy"><div><h3>${esc(n)}${tag ? `<span class="tag">${tag}</span>` : ''}</h3><p>${esc(d)}</p></div><span class="price">RM ${p}</span></article>`).join('');
    document.querySelectorAll('.tabs button').forEach(b => { const on = b.dataset.tab === tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
  }
  document.querySelectorAll('.tabs button').forEach(b => b.addEventListener('click', () => show(b.dataset.tab)));
  show('antipasti');

  const burger = document.getElementById('burger'), nav = document.getElementById('menuNav');
  burger.addEventListener('click', () => { const o = nav.classList.toggle('open'); burger.setAttribute('aria-expanded', o); });
  nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => { nav.classList.remove('open'); burger.setAttribute('aria-expanded', false); }));

  const date = document.getElementById('bDate');
  const today = new Date(); today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  date.min = today.toISOString().slice(0, 10); date.value = date.min;

  const form = document.getElementById('bookForm'), msg = document.getElementById('formMsg');
  form.addEventListener('submit', e => {
    e.preventDefault();
    let ok = true;
    form.querySelectorAll('[required]').forEach(f => { const bad = !f.value.trim(); f.classList.toggle('invalid', bad); if (bad) ok = false; });
    if (!ok) { msg.className = 'form-msg err'; msg.textContent = 'Please fill in your name, phone and date.'; return; }
    const d = new FormData(form);
    msg.className = 'form-msg ok';
    msg.textContent = `Grazie, ${d.get('name')}! A table for ${d.get('guests')} on ${d.get('date')} at ${d.get('time')} is requested. (Sample site: no booking was sent.)`;
    form.reset(); date.value = date.min;
  });
})();
