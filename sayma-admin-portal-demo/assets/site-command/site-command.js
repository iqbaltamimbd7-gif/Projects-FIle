/* SAYMA BUILDERS · SITE COMMAND (desktop & tablet admin)
   Read-only presentation layer. It reads the data the admin already loaded
   (workers, projects, permitPayments, project financials) and never calls
   api.php or changes saved data. Phones keep the existing mobile admin. */
(function () {
  'use strict';
  window.SC_DASHBOARD = true;

  const $ = id => document.getElementById(id);
  const root = document.documentElement;
  const isPhone = () => root.classList.contains('admin-mobile-mode');
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const get = name => { try { return Function('return typeof ' + name + "!=='undefined'?" + name + ':undefined')(); } catch (e) { return undefined; } };
  const call = (name, ...args) => { const f = get(name); try { return typeof f === 'function' ? f(...args) : undefined; } catch (e) { return undefined; } };
  const num = v => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
  const rm = n => 'RM ' + num(n).toLocaleString('en-MY', {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const rmShort = n => { n = num(n); const a = Math.abs(n); return 'RM ' + (a >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : a >= 1e4 ? (n / 1e3).toFixed(1) + 'k' : Math.round(n).toLocaleString('en-MY')); };
  const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const DAY = 864e5;

  const ICON = {
    plus: '<path d="M12 5v14M5 12h14"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    alert: '<path d="M12 3 2 20h20L12 3ZM12 10v4M12 17v.01"/>',
    doc: '<path d="M6 3h9l4 4v14H6zM14 3v5h5"/>'
  };
  const ic = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`;

  /* ---------------- data (read-only) ---------------- */
  function data() {
    const workers = Array.isArray(get('workers')) ? get('workers') : [];
    const projects = Array.isArray(get('projects')) ? get('projects') : [];
    const ledger = get('permitPayments') || {};
    return {workers, projects, ledger};
  }
  function permitYear(ledger) {
    const y = String(new Date().getFullYear());
    const years = new Set();
    Object.values(ledger).forEach(r => r && Object.keys(r).forEach(k => years.add(k)));
    if (years.has(y)) return y;
    return [...years].sort().pop() || y;
  }
  function permitRecord(ledger, passport, year) {
    const rec = (ledger[passport] || {})[year] || {};
    const items = Array.isArray(rec.costItems) ? rec.costItems : [];
    const target = items.length ? items.reduce((s, x) => s + Math.max(0, num(x.amount)), 0) : num(rec.target);
    return {target, paid: num(rec.paid)};
  }
  function monthFinancials(month) {
    const f = call('getAllProjectsMonthFinancials', month);
    return f ? {claim: num(f.claimTotal), salary: num(f.salaryTotal), net: num(f.netProfit)} : {claim: 0, salary: 0, net: 0};
  }
  function projectFinancials(name, month) {
    const f = call('getProjectMonthFinancials', name, month);
    return f ? {claim: num(f.claimTotal), salary: num(f.salaryTotal), net: num(f.netProfit)} : {claim: 0, salary: 0, net: 0};
  }
  function cidbState(w, now) {
    if (String(w.cidb).toUpperCase() !== 'YES') return 'none';
    const t = Date.parse(w.cidbDate);
    if (isNaN(t)) return 'nodate';
    if (t < now) return 'expired';
    if (t - now <= 60 * DAY) return 'soon';
    return 'valid';
  }
  function countBy(list, key) {
    const m = new Map();
    list.forEach(x => { const k = String(key(x) || 'Unassigned').trim() || 'Unassigned'; m.set(k, (m.get(k) || 0) + 1); });
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }

  /* ---------------- small builders ---------------- */
  const ticks = (pct, accentFrom = null) => {
    const n = 40, f = Math.round(Math.max(0, Math.min(100, pct)) / 100 * n);
    return Array.from({length: n}, (_, i) => `<i class="${i < f ? (accentFrom !== null && i >= accentFrom ? 'a' : 'f') : ''}"></i>`).join('');
  };
  const panel = (title, tag, right, body, cls = '') =>
    `<section class="sc-panel ${cls}"><div class="sc-panel-h"><h3>${title}${tag ? ` <span class="sc-tag">${tag}</span>` : ''}</h3>${right || ''}</div>${body}</section>`;
  const hbars = (rows, total, cls) => rows.map(([label, v, max, c]) =>
    `<div class="sc-hbar"><span class="t" title="${esc(label)}">${esc(label)}</span><div class="sc-bar"><i class="${c || cls || ''}" style="width:${max ? Math.max(2, v / max * 100) : 0}%"></i></div><span class="v">${esc(total ? v + '/' + max : v)}</span></div>`).join('');

  /* Monthly claims received vs salary paid, grouped bars */
  function cashChart(rows) {
    const W = 680, H = 240, L = 56, R = 10, T = 14, B = 28;
    const top = Math.max(1, ...rows.map(r => Math.max(r.claim, r.salary)));
    const step = niceStep(top / 4), max = step * 4;
    const cw = (W - L - R) / rows.length, bw = cw * 0.3;
    const y = v => T + (H - T - B) * (1 - v / max);
    let s = `<svg class="sc-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Monthly claims received and salaries paid">`;
    for (let i = 0; i <= 4; i++) { const v = step * i; s += `<line class="gl" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 8}" y="${y(v) + 3}" text-anchor="end">${axis(v)}</text>`; }
    rows.forEach((r, i) => {
      const cx = L + cw * i + cw / 2, op = r.current ? .55 : 1;
      if (r.claim > 0) s += `<rect x="${cx - bw - 1}" y="${y(r.claim)}" width="${bw}" height="${y(0) - y(r.claim)}" fill="var(--steel)" opacity="${op}" rx="1.5"><title>${r.m}: claims ${rm(r.claim)}</title></rect>`;
      if (r.salary > 0) s += `<rect x="${cx + 1}" y="${y(r.salary)}" width="${bw}" height="${y(0) - y(r.salary)}" fill="var(--accent)" opacity="${op}" rx="1.5"><title>${r.m}: salaries ${rm(r.salary)}</title></rect>`;
      s += `<text x="${cx}" y="${H - 10}" text-anchor="middle">${r.m.slice(0, 3)}</text>`;
    });
    return s + `<line class="base" x1="${L}" x2="${W - R}" y1="${y(0)}" y2="${y(0)}"/></svg>`;
  }
  function niceStep(x) { if (x <= 0) return 1; const p = Math.pow(10, Math.floor(Math.log10(x))), f = x / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p; }
  function axis(v) { return v >= 1e6 ? (v / 1e6).toFixed(v % 1e6 ? 1 : 0) + 'M' : v >= 1e3 ? (v / 1e3).toFixed(v % 1e3 ? 1 : 0) + 'k' : String(Math.round(v)); }

  /* Site elevation: worker headcount stacked as floors; hi-vis floor = this month */
  function elevation(id, workersHere, crewMax, net) {
    const w = 88, h = 150, floors = Math.max(4, Math.min(14, crewMax || 4));
    const filled = crewMax ? Math.round(workersHere / crewMax * floors) : 0;
    const top = 14, bottom = h - 8, fh = (bottom - top) / floors, x = 12, bw = w - 24;
    let s = `<svg class="sc-elev" viewBox="0 0 ${w} ${h}" role="img" aria-label="${workersHere} workers assigned"><defs><pattern id="hz-${id}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="var(--accent)"/><rect width="3" height="6" fill="var(--on-accent)" opacity=".85"/></pattern></defs>`;
    s += `<path d="M${x + bw + 4} ${top - 6}V${bottom}M${x + bw + 4} ${top - 6}H${x + bw - 22}" stroke="var(--steel)" stroke-width="1.6" fill="none"/><path d="M${x + bw - 20} ${top - 6}v6" stroke="var(--steel)" stroke-width="1" fill="none"/>`;
    for (let i = 0; i < floors; i++) {
      const yy = bottom - (i + 1) * fh;
      let fill = 'var(--surface)', stroke = 'var(--line)', dash = '3 2';
      if (i < filled) { fill = 'var(--ink)'; stroke = 'var(--ink)'; dash = '0'; }
      if (i === filled - 1 && net !== 0) { fill = `url(#hz-${id})`; stroke = 'var(--accent)'; dash = '0'; }
      s += `<rect x="${x}" y="${(yy + .6).toFixed(1)}" width="${bw}" height="${Math.max(fh - 1.2, 1).toFixed(1)}" fill="${fill}" stroke="${stroke}" stroke-dasharray="${dash}" stroke-width="1"/>`;
    }
    s += `<path d="M2 ${bottom + .5}H${w - 2}" stroke="var(--ink-3)" stroke-width="1.5"/>`;
    for (let gx = 4; gx < w - 2; gx += 6) s += `<path d="M${gx} ${bottom + 1}l-3 5" stroke="var(--ink-3)" stroke-width=".8"/>`;
    return s + '</svg>';
  }
  function statusPill(status) {
    const t = String(status || 'Active');
    const c = /hold|stop|suspend|delay/i.test(t) ? 'warn' : /complete|done|handover|closed/i.test(t) ? 'steel' : /plan|tender|pre/i.test(t) ? 'mute' : 'ok';
    return `<span class="sc-pill ${c}">${esc(t)}</span>`;
  }

  /* ---------------- dashboard ---------------- */
  let lastSig = '';
  function renderDashboard(force) {
    const host = $('scDash'), head = $('scDashHead');
    if (!host || !head) return;
    const d = data(), now = Date.now();
    const curMonth = call('currentFinancialMonth') || MONTHS[new Date().getMonth()];
    const year = permitYear(d.ledger);
    const sig = JSON.stringify([d.workers.length, d.projects.length, curMonth, year, root.classList.contains('dark'),
      d.workers.map(w => [w.passport, w.site, w.role, w.cidb, w.cidbDate]),
      d.projects.map(p => [p.name, p.status, p.location, p.supervisor]),
      MONTHS.map(m => monthFinancials(m)), Object.keys(d.ledger).length,
      d.workers.map(w => permitRecord(d.ledger, w.passport, year)), $('workerReqBadge')?.textContent, adminName()]);
    if (!force && sig === lastSig) { decorateKpis(d); return; }
    lastSig = sig;

    // page head
    const hour = new Date().getHours();
    const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
    const nm = adminName();
    const reqCount = num($('workerReqBadge')?.classList.contains('hidden') ? 0 : $('workerReqBadge')?.textContent);
    const soon = d.workers.filter(w => ['soon', 'expired'].includes(cidbState(w, now))).length;
    const desc = [`${d.projects.length} project site${d.projects.length === 1 ? '' : 's'}, ${d.workers.length} workers on the roster.`,
      reqCount ? `${reqCount} worker request${reqCount === 1 ? ' is' : 's are'} waiting for you.` : 'No worker requests waiting.',
      soon ? `${soon} CIDB card${soon === 1 ? '' : 's'} need attention.` : ''].filter(Boolean).join(' ');
    head.innerHTML = `<div class="sc-ph"><div><div class="sc-crumb"><i></i>${esc(new Date().toLocaleDateString('en-GB', {weekday: 'long', day: '2-digit', month: 'short', year: 'numeric'}))}</div>
      <h1>${greet}${nm ? ', ' + esc(nm) : ''}</h1><p>${esc(desc)}</p></div>
      <div class="sc-acts"><button type="button" class="sc-btn sb-plain" data-sc-go="worker-requests">${ic('doc')}Worker requests</button><button type="button" class="sc-btn pri sb-plain" data-sc-action="add-worker">${ic('plus')}Add new worker</button></div></div>`;

    // cash flow (claims vs salaries) for the year
    const mi = new Date().getMonth();
    const rows = MONTHS.map((m, i) => Object.assign({m, current: i === mi}, monthFinancials(m)));
    const hasMoney = rows.some(r => r.claim || r.salary);
    const ytd = rows.reduce((a, r) => ({claim: a.claim + r.claim, salary: a.salary + r.salary}), {claim: 0, salary: 0});
    const netY = ytd.claim - ytd.salary;
    const cash = panel('Cash flow', 'Claims vs salaries · RM',
      `<div class="sc-legend"><span><i style="background:var(--steel)"></i>Claims</span><span><i style="background:var(--accent)"></i>Salaries</span></div>`,
      `<div class="sc-panel-b">${hasMoney ? cashChart(rows) : '<div class="sc-empty">No claim or salary sheets saved yet. They appear here once added under Projects &amp; Sites.</div>'}
       ${hasMoney ? `<div class="sc-foot">${esc(MONTHS[mi])} is month-to-date. Year to date: claims <b>${rm(ytd.claim)}</b>, salaries <b>${rm(ytd.salary)}</b>, net <b style="color:var(${netY >= 0 ? '--ok' : '--bad'})">${netY >= 0 ? '+' : '−'}${rm(Math.abs(netY))}</b></div>` : ''}</div>`);

    // headcount by site
    const bySite = countBy(d.workers, w => w.site);
    const maxSite = Math.max(1, ...bySite.map(r => r[1]));
    const sites = panel('Headcount by site', '', `<span class="sc-meta">${d.workers.length} on roster</span>`,
      `<div class="sc-panel-b">${bySite.length ? hbars(bySite.slice(0, 8).map(([k, v]) => [k, v, maxSite, k === 'Unassigned' ? 'warn' : '']), false) : '<div class="sc-empty">No workers yet.</div>'}
       <div class="sc-total"><span>Projects</span><b>${d.projects.length}</b></div></div>`);

    // permit collection per worker
    let T = 0, P = 0; const owing = [];
    d.workers.forEach(w => { const r = permitRecord(d.ledger, w.passport, year); T += r.target; P += r.paid; if (r.target - r.paid > 0.009) owing.push([w, r.target - r.paid, r]); });
    owing.sort((a, b) => b[1] - a[1]);
    const pc = T ? P / T * 100 : 0;
    const permit = panel('Permit collection', year,
      `<button type="button" class="sc-btn sm ghost sb-plain" data-sc-go="workers">Ledger</button>`,
      `<div class="sc-panel-b"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px"><span style="font-family:var(--f-display);font-stretch:72%;font-weight:800;font-size:34px;line-height:1">${Math.round(pc)}%</span><span class="sc-meta">${rmShort(P)} of ${rmShort(T)}</span></div>
       <div class="sc-ticks" style="margin:10px 0 4px">${ticks(pc)}</div></div>
       <div class="sc-list">${owing.slice(0, 4).map(([w, due]) => `<button type="button" class="sc-li ${due > 2000 ? 'hi' : due > 500 ? 'md' : 'lo'} sb-plain" data-sc-worker="${esc(w.passport)}"><div class="bd"><b>${esc(w.name)}</b><p>${esc(w.role || '—')} · ${esc(w.site || 'Unassigned')}</p></div><div class="ra"><span class="num">${rm(due)}</span><small>outstanding</small></div></button>`).join('') || '<div class="sc-empty">Nothing outstanding.</div>'}</div>`);

    // CIDB green cards
    const states = {valid: 0, soon: 0, expired: 0, nodate: 0, none: 0};
    d.workers.forEach(w => states[cidbState(w, now)]++);
    const attention = d.workers.map(w => [w, cidbState(w, now), Date.parse(w.cidbDate)]).filter(x => x[1] === 'soon' || x[1] === 'expired').sort((a, b) => a[2] - b[2]);
    const totalW = Math.max(1, d.workers.length);
    const seg = [['valid', 'var(--ok)', 'Valid'], ['soon', 'var(--warn)', 'Expiring ≤ 60 days'], ['expired', 'var(--bad)', 'Expired'], ['nodate', 'var(--steel)', 'No expiry date'], ['none', 'var(--line)', 'No card']];
    const cidb = panel('CIDB green cards', '', `<span class="sc-meta">${states.valid + states.soon + states.nodate} active of ${d.workers.length}</span>`,
      `<div class="sc-panel-b"><div class="sc-split">${seg.filter(s => states[s[0]]).map(s => `<i style="width:${states[s[0]] / totalW * 100}%;background:${s[1]}" title="${s[2]}: ${states[s[0]]}"></i>`).join('')}</div>
       <div class="sc-legend">${seg.filter(s => states[s[0]]).map(s => `<span><i style="background:${s[1]}"></i>${s[2]} · ${states[s[0]]}</span>`).join('')}</div></div>
       <div class="sc-list">${attention.slice(0, 3).map(([w, st, t]) => `<button type="button" class="sc-li ${st === 'expired' ? 'hi' : 'md'} sb-plain" data-sc-worker="${esc(w.passport)}"><div class="bd"><b>${esc(w.name)}</b><p>${st === 'expired' ? 'Expired' : 'Expires'} ${esc(new Date(t).toLocaleDateString('en-GB', {day: '2-digit', month: 'short', year: 'numeric'}))}</p></div><div class="ra"><span class="sc-pill ${st === 'expired' ? 'bad' : 'warn'}">${st === 'expired' ? 'Expired' : Math.ceil((t - now) / DAY) + ' d'}</span></div></button>`).join('') || '<div class="sc-empty">No cards expiring in the next 60 days.</div>'}</div>`);

    // roles
    const byRole = countBy(d.workers, w => w.role);
    const maxRole = Math.max(1, ...byRole.map(r => r[1]));
    const roles = panel('Workforce by role', '', `<span class="sc-meta">${byRole.length} roles</span>`,
      `<div class="sc-panel-b">${byRole.length ? hbars(byRole.slice(0, 8).map(([k, v]) => [k, v, maxRole, 'acc']), false) : '<div class="sc-empty">No workers yet.</div>'}</div>`);

    // project cards
    const maxCrew = Math.max(1, ...d.projects.map(p => d.workers.filter(w => w.site === p.name).length));
    const cards = d.projects.map((p, i) => {
      const crew = d.workers.filter(w => w.site === p.name).length;
      let month = call('getLatestProjectFinancialMonth', p.name) || curMonth;
      if (typeof month !== 'string') month = curMonth;
      const f = projectFinancials(p.name, month);
      return `<button type="button" class="sc-panel sc-pcard sb-plain" data-sc-project="${esc(p.name)}">${elevation('p' + i, crew, maxCrew, f.claim || f.salary)}
        <div style="min-width:0"><div class="code">SITE ${String(i + 1).padStart(2, '0')}</div><h4>${esc(p.name)}</h4><div class="loc">${esc(p.location || '—')}</div>
        <div class="stage">${statusPill(p.status)}<span>Supervisor <b>${esc(p.supervisor || '—')}</b></span></div>
        <dl><div><dt>Crew</dt><dd>${crew}</dd></div><div><dt>Claims ${esc(String(month).slice(0, 3))}</dt><dd title="${rm(f.claim)}">${rmShort(f.claim)}</dd></div><div><dt>Net</dt><dd style="color:var(${f.net >= 0 ? '--ok' : '--bad'})" title="${rm(f.net)}">${rmShort(f.net)}</dd></div></dl></div></button>`;
    }).join('');

    host.innerHTML = `<div class="sc-dash">
      <div class="sc-grid sc-g21">${cash}${sites}</div>
      <div class="sc-grid sc-g3">${permit}${cidb}${roles}</div>
      <div><div class="sc-ph" style="margin-bottom:14px"><div><div class="sc-crumb"><i></i>Projects &amp; sites</div></div><button type="button" class="sc-btn sm sb-plain" data-sc-go="projects">All projects ${ic('arrow')}</button></div>
      <div class="sc-projects">${cards || '<div class="sc-panel sc-empty">No projects yet.</div>'}</div></div>
    </div>`;
    decorateKpis(d);
  }

  function decorateKpis(d) {
    d = d || data();
    const total = d.workers.length;
    const cidbYes = d.workers.filter(w => String(w.cidb).toUpperCase() === 'YES').length;
    const f = monthFinancials(call('getLatestFinancialMonthWithData')?.month || call('currentFinancialMonth'));
    const margin = f.claim ? Math.max(0, f.net) / f.claim * 100 : 0;
    const tax = call('getLatestTaxRecord') || {};
    const taxPct = num(tax.revenue) ? num(tax.taxAmount) / num(tax.revenue) * 100 * 4 : 0;
    const set = (id, html) => { const el = document.querySelector(`.sc-ticks[data-for="${id}"]`); if (el && el.innerHTML !== html) el.innerHTML = html; };
    set('dashTotalWorkers', ticks(total ? 100 : 0));
    set('dashCidbCount', ticks(total ? cidbYes / total * 100 : 0));
    set('dashThisMonthNetProfit', ticks(margin, 0));
    set('dashTaxAmount', ticks(Math.min(100, taxPct)));
  }

  function adminName() {
    const me = document.querySelector('#sb7Me .sb7-mn b');
    const n = (window.sb7Name || (me && me.textContent) || '').trim();
    return n && !/^admin(istrator)?$/i.test(n) ? n.split(/\s+/)[0] : '';
  }

  /* ---------------- shell: status, rail footer, headings, counts ---------------- */
  function syncShell() {
    if (isPhone()) return;
    const db = $('dbStatus'), pour = $('scPour'), txt = $('scPourText');
    if (db && pour && txt) {
      const on = /online/i.test(db.textContent);
      pour.dataset.on = on ? 'true' : 'false';
      const t = on ? 'Database online' : 'Connecting…';
      if (txt.textContent !== t) txt.textContent = t;
    }
    const clock = $('scClock');
    if (clock) { const t = new Date().toLocaleTimeString('en-GB', {hour: '2-digit', minute: '2-digit'}) + ' · Johor'; if (clock.textContent !== t) clock.textContent = t; }
    const meB = document.querySelector('#sb7Me .sb7-mn b'), meAv = document.querySelector('#sb7Me .sb7-av');
    const nameEl = $('scRailName'), avEl = $('scRailAv');
    if (meB && nameEl && nameEl.textContent !== meB.textContent) nameEl.textContent = meB.textContent;
    if (avEl) {
      const img = meAv && meAv.querySelector('img');
      if (img) { if (!avEl.querySelector('img') || avEl.querySelector('img').src !== img.src) avEl.innerHTML = `<img alt="" src="${esc(img.src)}">`; }
      else { const n = (nameEl && nameEl.textContent) || 'Admin'; const ini = n.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase(); if (avEl.textContent !== ini) avEl.textContent = ini; }
    }
    // workforce count on the rail
    const wb = $('nav-workers');
    if (wb) {
      let c = wb.querySelector('.sc-count');
      if (!c) { c = document.createElement('span'); c.className = 'sc-count sc-only'; wb.appendChild(c); }
      const n = String(data().workers.length);
      if (c.textContent !== n) c.textContent = n;
    }
    // section crumbs ("People · Attendance")
    document.querySelectorAll('#scRail .sc-group').forEach(g => {
      let el = g.nextElementSibling;
      while (el && el.classList.contains('tab-btn')) {
        const id = el.id.replace(/^nav-/, ''), sec = $('tab-' + id), h = sec && sec.querySelector(':scope>div:first-child h2');
        if (h && !h.previousElementSibling?.classList?.contains('sc-crumb')) {
          const c = document.createElement('div'); c.className = 'sc-crumb sc-only'; c.innerHTML = `<i></i>${esc(g.textContent)} · ${esc(el.textContent.trim())}`;
          h.parentNode.insertBefore(c, h);
        }
        el = el.nextElementSibling;
      }
    });
  }

  /* ---------------- interactions ---------------- */
  function closeRail() { const r = $('scRail'), s = $('scScrim'), b = $('scBurger'); if (r) r.classList.remove('sc-open'); if (s) s.hidden = true; if (b) b.setAttribute('aria-expanded', 'false'); }
  function openRail() { const r = $('scRail'), s = $('scScrim'), b = $('scBurger'); if (r) r.classList.add('sc-open'); if (s) s.hidden = false; if (b) b.setAttribute('aria-expanded', 'true'); }

  document.addEventListener('click', e => {
    const t = e.target.closest('[data-sc-go],[data-sc-action],[data-sc-project],[data-sc-worker],#scBurger,#scScrim,#scRail .tab-btn');
    if (!t) return;
    if (t.id === 'scBurger') return void ($('scRail')?.classList.contains('sc-open') ? closeRail() : openRail());
    if (t.id === 'scScrim' || t.classList.contains('tab-btn')) return void closeRail();
    if (t.dataset.scGo) return void call('switchTab', t.dataset.scGo);
    if (t.dataset.scAction === 'add-worker') return void call('openAddWorkerModal');
    if (t.dataset.scProject) {
      call('switchTab', 'projects');
      if (typeof get('openProjectDrillDown') === 'function') call('openProjectDrillDown', t.dataset.scProject);
      return;
    }
    if (t.dataset.scWorker) {
      const ws = data().workers, i = ws.findIndex(w => String(w.passport) === t.dataset.scWorker);
      if (i >= 0 && typeof get('openWorkerPortal') === 'function') call('openWorkerPortal', i);
      else call('switchTab', 'workers');
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeRail();
    if (e.key === '/' && !e.ctrlKey && !e.metaKey && !/^(input|textarea|select)$/i.test(document.activeElement?.tagName || '') && !document.activeElement?.isContentEditable) {
      const inp = document.querySelector('#sb7Search input');
      if (inp && !isPhone()) { e.preventDefault(); inp.focus(); }
    }
  });

  /* ---------------- liquid layer: moving colour pools + pointer spotlight ---------------- */
  function ensureLiquid() {
    if ($('scLiquid')) return;
    const l = document.createElement('div'); l.id = 'scLiquid'; l.setAttribute('aria-hidden', 'true');
    l.innerHTML = '<i></i><i></i><i></i><i></i>';
    document.body.insertBefore(l, document.body.firstChild);
  }
  const GLOW = '.sc-panel,.sc-kpis>div,.sb7-chip,.sb7-stack,.sb7-card,#appShell main .tab-content .rounded-2xl.border,#appShell main .tab-content .rounded-3xl.border';
  let glowEl = null, glowFrame = 0, lastEv = null;
  function moveGlow() {
    glowFrame = 0; const e = lastEv; if (!e) return;
    const el = e.target.closest && e.target.closest(GLOW);
    if (glowEl && glowEl !== el) glowEl.classList.remove('sc-lit');
    glowEl = el; if (!el) return;
    const r = el.getBoundingClientRect();
    el.classList.add('sc-glow', 'sc-lit');
    el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    el.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }
  document.addEventListener('pointermove', e => { lastEv = e; if (!glowFrame) glowFrame = requestAnimationFrame(moveGlow); }, {passive: true});
  document.addEventListener('pointerdown', e => { lastEv = e; moveGlow(); }, {passive: true});
  document.addEventListener('pointerleave', () => { if (glowEl) glowEl.classList.remove('sc-lit'); glowEl = null; });

  /* touch ripple on phones (the older skin only adds it on desktop) */
  document.addEventListener('pointerdown', e => {
    if (!isPhone()) return;
    const el = e.target.closest && e.target.closest('button,.sb-btn,[role=button]');
    if (!el || el.disabled) return;
    const r = el.getBoundingClientRect(), s = Math.max(r.width, r.height);
    const d = document.createElement('span'); d.className = 'sb-ripple';
    d.style.width = d.style.height = s + 'px';
    d.style.left = (e.clientX - r.left - s / 2) + 'px'; d.style.top = (e.clientY - r.top - s / 2) + 'px';
    el.appendChild(d); setTimeout(() => d.remove(), 650);
  }, true);

  /* ---------------- worker portal: photo ID / visiting card ---------------- */
  function workerPhoto(w) {
    const ph = typeof w.photo === 'string' ? w.photo.trim() : '';
    if (/^(data:image|https?:|\.{0,2}\/)/i.test(ph)) return ph;
    const key = String(w.passport || '').toLowerCase();
    const img = key && [...document.querySelectorAll('.sb7-tm[data-q]')].find(c => c.dataset.q.includes(key));
    return img && img.querySelector('img') ? img.querySelector('img').src : '';
  }
  function permitInfo(v) {
    const t = Date.parse(v); if (isNaN(t)) return {t: 'Permit expiry not set', c: 'mute'};
    const d = Math.ceil((t - Date.now()) / DAY);
    return d < 0 ? {t: 'Permit expired ' + (-d) + ' d ago', c: 'bad'} : {t: 'Permit · ' + d + ' days left', c: d <= 60 ? 'warn' : 'ok'};
  }
  function buildWorkerCard() {
    const modal = $('workerPortalModal'); if (!modal || modal.classList.contains('hidden')) return;
    const head = modal.querySelector(':scope>div>div:first-child'); if (!head) return;
    const w = data().workers[get('activeWorkerPortalIndex')]; if (!w) return;
    let card = $('scWorkerCard');
    if (!card) { card = document.createElement('div'); card.id = 'scWorkerCard'; card.className = 'sc-wcard sc-phone-only'; head.insertBefore(card, head.firstChild); }
    const ph = workerPhoto(w), pm = permitInfo(w.permitExpiry), cidbYes = String(w.cidb).toUpperCase() === 'YES';
    const ini = String(w.name || '?').replace(/^(MD|MOHAMMAD|MOHAMMED)\s+/i, '').split(/\s+/).map(x => x[0]).join('').slice(0, 2).toUpperCase();
    const idLabel = w.nric ? 'IC' : 'Passport';
    const html = `<div class="sc-wcard-photo">${ph ? `<img alt="" src="${esc(ph)}">` : `<span>${esc(ini)}</span>`}</div>
      <div class="sc-wcard-info"><div class="sc-wcard-co"><img alt="" src="./assets/launch/sayma-logo.png">SAYMA BUILDERS · STAFF CARD</div>
        <h3>${esc(w.name || 'Worker')}</h3>
        <div class="sc-wcard-tags"><span class="sc-wcard-role">${esc(w.role || '—')}</span><span class="sc-wcard-cidb ${cidbYes ? 'ok' : 'no'}">CIDB ${cidbYes ? 'YES' : 'NO'}</span></div>
        <dl><div><dt>${idLabel}</dt><dd class="mono">${esc(w.nric || w.passport || '—')}</dd></div><div><dt>Site</dt><dd>${esc(w.site || 'Unassigned')}</dd></div></dl>
      </div>
      <div class="sc-wcard-foot">
        ${w.mobile ? `<a href="tel:${esc(String(w.mobile).replace(/[^+\d]/g, ''))}"><i class="fa-solid fa-phone"></i>${esc(w.mobile)}</a>` : '<span class="no"><i class="fa-solid fa-phone"></i>No mobile</span>'}
        ${w.email ? `<a href="mailto:${esc(w.email)}"><i class="fa-solid fa-envelope"></i>${esc(w.email)}</a>` : '<span class="no"><i class="fa-solid fa-envelope"></i>No email</span>'}
        <span class="sc-wcard-permit ${pm.c}"><i class="fa-solid fa-id-card"></i>${esc(pm.t)}</span>
      </div>`;
    if (card.__h !== html) { card.__h = html; card.innerHTML = html; }
    head.classList.add('sc-has-wcard');
  }
  const wpm = $('workerPortalModal');
  if (wpm) new MutationObserver(buildWorkerCard).observe(wpm, {attributes: true, attributeFilter: ['class']});

  /* ---------------- company documents (phone): stats + category chips ---------------- */
  const ACRONYM = /^(SSM|CIDB|LHDN|EPF|KWSP|SOCSO|PERKESO|IC|DD|EP|SST|PDF|ID|HR|PO|DO|MOU|LOA|QR)$/i;
  function catLabel(key) {
    const cats = get('COMPANY_DOCUMENT_CATEGORIES') || [];
    const hit = Array.isArray(cats) && cats.find(c => c && c.key === key);
    if (hit && hit.label && hit.label !== key) return hit.label;
    let parts = String(key || 'Other').split('_').filter(Boolean);
    if (parts[0] && /^CUSTOM$/i.test(parts[0])) { parts = parts.slice(1); if (parts.length > 1 && /^[A-Z0-9]{6,}$/.test(parts[parts.length - 1]) && /\d|^[A-Z]{8}$/.test(parts[parts.length - 1])) parts.pop(); }
    return parts.map(w => ACRONYM.test(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ') || 'Other';
  }
  function catIcon(key) {
    const cats = get('COMPANY_DOCUMENT_CATEGORIES') || [];
    const hit = Array.isArray(cats) && cats.find(c => c && c.key === key);
    return hit && hit.icon ? hit.icon : 'fa-folder';
  }
  function renderDocStrip() {
    if (!isPhone() || get('activeAdminTab') !== 'documents') return;
    const sec = $('tab-documents'); if (!sec) return;
    const all = Array.isArray(get('companyDocuments')) ? get('companyDocuments') : [];
    const folder = get('documentFolder') || 'company';
    const docs = typeof get('documentsInFolder') === 'function' ? call('documentsInFolder', all, folder) || [] : all;
    const now = Date.now();
    let expired = 0, soon = 0;
    docs.forEach(x => { const t = Date.parse(x.expiry_date || x.expiryDate); if (isNaN(t)) return; if (t < now) expired++; else if (t - now <= 60 * DAY) soon++; });
    const byCat = countBy(docs, x => x.category || x.category_name || 'OTHER');
    const active = ($('documentCategoryFilter') || {}).value || 'ALL';
    let el = $('scDocStrip');
    if (!el) {
      el = document.createElement('div'); el.id = 'scDocStrip'; el.className = 'sc-docstrip sc-phone-only';
      const head = sec.querySelector(':scope>div:first-child');
      (head || sec.firstChild).insertAdjacentElement('afterend', el);
    }
    const html = `<div class="sc-docstats">
        <div><b>${docs.length}</b><span>${folder === 'whatsapp' ? 'WhatsApp docs' : 'Documents'}</span></div>
        <div class="${expired ? 'bad' : ''}"><b>${expired}</b><span>Expired</span></div>
        <div class="${soon ? 'warn' : ''}"><b>${soon}</b><span>Due ≤ 60 days</span></div>
      </div>
      <div class="sc-doccats" role="group" aria-label="Filter by category">
        <button type="button" class="sb-plain ${active === 'ALL' ? 'on' : ''}" data-sc-cat="ALL"><i class="fa-solid fa-layer-group"></i>All<em>${docs.length}</em></button>
        ${byCat.map(([k, n]) => `<button type="button" class="sb-plain ${active === k ? 'on' : ''}" data-sc-cat="${esc(k)}" title="${esc(k)}"><i class="fa-solid ${esc(catIcon(k))}"></i>${esc(catLabel(k))}<em>${n}</em></button>`).join('')}
      </div>`;
    if (el.__h !== html) { el.__h = html; el.innerHTML = html; }
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-sc-cat]'); if (!b) return;
    const f = $('documentCategoryFilter'), k = b.dataset.scCat;
    if (f && ![...f.options].some(o => o.value === k)) { const o = document.createElement('option'); o.value = k; o.textContent = catLabel(k); f.appendChild(o); }
    if (typeof get('filterDocumentCategory') === 'function') call('filterDocumentCategory', k);
    else { const f = $('documentCategoryFilter'); if (f) { f.value = b.dataset.scCat; call('renderCompanyDocuments'); } }
    renderDocStrip();
  });
  document.addEventListener('change', e => { if (e.target && /^document(CategoryFilter|StatusFilter)$/.test(e.target.id)) renderDocStrip(); });
  window.addEventListener('sayma:admin-tabdata', () => renderDocStrip());
  window.addEventListener('sayma:admin-tab', e => { if (e.detail === 'documents') setTimeout(renderDocStrip, 50); });

  /* ---------------- tap anywhere on a worker / project card ---------------- */
  document.addEventListener('click', e => {
    if (e.defaultPrevented) return;
    if (e.target.closest('button,a,input,select,textarea,label,[data-sc-cat]')) return;
    const tm = e.target.closest('.sb7-tm');
    if (tm) {
      const portal = [...tm.querySelectorAll('button')].find(b => /portal/i.test(b.textContent));
      if (portal) { portal.click(); return; }
    }
    const pc = e.target.closest('#projectsCardContainer>div');
    if (pc) { const hub = pc.querySelector('.mt-5 button'); if (hub) hub.click(); }
  });

  /* ---------------- phones: Finance overview page (replaces the Finance menu) ---------------- */
  function ensureFinanceTab() {
    let sec = $('tab-sc-finance');
    if (sec) return sec;
    const main = document.querySelector('#adminWorkspace>main'); if (!main) return null;
    sec = document.createElement('section'); sec.id = 'tab-sc-finance'; sec.className = 'tab-content hidden sc-fin';
    main.appendChild(sec); return sec;
  }
  function lineChart(vals, labels, color) {
    const W = 340, H = 120, L = 34, R = 8, T = 10, B = 20, n = vals.length;
    const top = Math.max(1, ...vals), step = niceStep(top / 3), max = step * 3;
    const x = i => L + (W - L - R) * (n > 1 ? i / (n - 1) : .5), y = v => T + (H - T - B) * (1 - v / max);
    let s = `<svg class="sc-chart" viewBox="0 0 ${W} ${H}" role="img">`;
    for (let i = 0; i <= 3; i++) s += `<line class="gl" x1="${L}" x2="${W - R}" y1="${y(step * i)}" y2="${y(step * i)}"/><text x="${L - 5}" y="${y(step * i) + 3}" text-anchor="end">${axis(step * i)}</text>`;
    const pts = vals.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`);
    s += `<path d="M${pts.join('L')}L${x(n - 1)},${y(0)}L${x(0)},${y(0)}Z" fill="${color}" opacity=".16"/><path d="M${pts.join('L')}" fill="none" stroke="${color}" stroke-width="2.2"/>`;
    vals.forEach((v, i) => { if (v) s += `<circle cx="${x(i)}" cy="${y(v)}" r="2.6" fill="${color}"/>`; });
    labels.forEach((l, i) => { if (n <= 6 || i % 2 === 0) s += `<text x="${x(i)}" y="${H - 6}" text-anchor="middle">${esc(l)}</text>`; });
    return s + '</svg>';
  }
  function pairBars(rows, c1, c2, l1, l2) {
    const W = 340, H = 130, L = 34, R = 8, T = 10, B = 20;
    const top = Math.max(1, ...rows.map(r => Math.max(r.a, r.b))), step = niceStep(top / 3), max = step * 3;
    const cw = (W - L - R) / Math.max(1, rows.length), bw = Math.min(16, cw * .32), y = v => T + (H - T - B) * (1 - v / max);
    let s = `<svg class="sc-chart" viewBox="0 0 ${W} ${H}" role="img">`;
    for (let i = 0; i <= 3; i++) s += `<line class="gl" x1="${L}" x2="${W - R}" y1="${y(step * i)}" y2="${y(step * i)}"/><text x="${L - 5}" y="${y(step * i) + 3}" text-anchor="end">${axis(step * i)}</text>`;
    rows.forEach((r, i) => { const cx = L + cw * i + cw / 2;
      if (r.a) s += `<rect x="${cx - bw - 1}" y="${y(r.a)}" width="${bw}" height="${y(0) - y(r.a)}" rx="2" fill="${c1}"><title>${esc(r.l)} ${l1}: ${rm(r.a)}</title></rect>`;
      if (r.b) s += `<rect x="${cx + 1}" y="${y(r.b)}" width="${bw}" height="${y(0) - y(r.b)}" rx="2" fill="${c2}"><title>${esc(r.l)} ${l2}: ${rm(r.b)}</title></rect>`;
      s += `<text x="${cx}" y="${H - 6}" text-anchor="middle">${esc(r.l)}</text>`; });
    return s + `<line class="base" x1="${L}" x2="${W - R}" y1="${y(0)}" y2="${y(0)}"/></svg>`;
  }
  function donut(parts) {
    const tot = parts.reduce((a, p) => a + p.v, 0) || 1, r = 38, c = 2 * Math.PI * r; let off = 0;
    let s = `<svg viewBox="0 0 100 100" class="sc-donut" role="img"><circle cx="50" cy="50" r="${r}" fill="none" stroke="var(--line)" stroke-width="13"/>`;
    parts.forEach(p => { const len = p.v / tot * c; if (len > 0) s += `<circle cx="50" cy="50" r="${r}" fill="none" stroke="${p.c}" stroke-width="13" stroke-dasharray="${len} ${c - len}" stroke-dashoffset="${-off}" transform="rotate(-90 50 50)"/>`; off += len; });
    return s + `<text x="50" y="47" text-anchor="middle" class="big">${Math.round((parts[0].v / tot) * 100)}%</text><text x="50" y="62" text-anchor="middle">collected</text></svg>`;
  }
  const kv = (label, value, cls = '') => `<div class="${cls}"><span>${label}</span><b>${value}</b></div>`;
  const finCard = (icon, title, tag, stats, chart, action, actLabel, legend = '') =>
    `<section class="sc-fcard"><header><i class="fa-solid ${icon}"></i><div><h3>${title}</h3><small>${tag}</small></div>
      <button type="button" class="sc-fopen" data-admin-phone-action="${action}">${actLabel} <i class="fa-solid fa-chevron-right"></i></button></header>
      <div class="sc-fstats">${stats}</div>${legend}<div class="sc-fchart">${chart}</div></section>`;
  function renderFinance() {
    const sec = ensureFinanceTab(); if (!sec || sec.classList.contains('hidden')) return;
    const d = data(), year = permitYear(d.ledger), mi = new Date().getMonth();
    // 1 permit payments
    let T = 0, P = 0; const owing = [];
    d.workers.forEach(w => { const r = permitRecord(d.ledger, w.passport, year); T += r.target; P += r.paid; if (r.target - r.paid > .009) owing.push([w, r.target - r.paid]); });
    owing.sort((a, b) => b[1] - a[1]); const due = Math.max(0, T - P);
    const topOw = owing.slice(0, 5), mx = Math.max(1, ...topOw.map(o => o[1]));
    const permitChart = `<div class="sc-frow">${donut([{v: Math.min(P, T || P), c: 'var(--ok)'}, {v: due, c: 'var(--warn)'}])}
      <div class="sc-fbars">${topOw.length ? topOw.map(([w, v]) => `<div><span>${esc(String(w.name).split(' ').slice(0, 2).join(' '))}</span><i style="width:${Math.max(6, v / mx * 100)}%"></i><b>${rmShort(v)}</b></div>`).join('') : '<p class="sc-fnone">Nothing outstanding</p>'}</div></div>`;
    // 2 claims & payroll (12 months)
    const rows = MONTHS.map((m, i) => Object.assign({l: m.slice(0, 1)}, monthFinancials(m))).map(r => ({l: r.l, a: r.claim, b: r.salary}));
    const ytd = MONTHS.slice(0, mi + 1).reduce((a, m) => { const f = monthFinancials(m); a.c += f.claim; a.s += f.salary; return a; }, {c: 0, s: 0});
    const cm = monthFinancials(MONTHS[mi]);
    // 3 salaries (payroll by month from salary sheets)
    const pay = MONTHS.map(m => monthFinancials(m).salary), last = pay[mi], prev = pay[(mi + 11) % 12];
    const paidMonths = pay.filter(v => v > 0), avg = paidMonths.length ? paidMonths.reduce((a, b) => a + b, 0) / paidMonths.length : 0;
    // 4 tax
    const tax = (Array.isArray(get('taxRecords')) ? get('taxRecords') : []).slice().sort((a, b) => String(a.year).localeCompare(String(b.year)));
    const lt = tax[tax.length - 1] || {}, rate = num(lt.revenue) ? num(lt.taxAmount) / num(lt.revenue) * 100 : 0;
    const taxRows = tax.slice(-5).map(t => ({l: String(t.year || '—'), a: num(t.revenue), b: num(t.taxAmount)}));
    const lg = (a, b, ca, cb) => `<div class="sc-flegend"><span><i style="background:${ca}"></i>${a}</span><span><i style="background:${cb}"></i>${b}</span></div>`;
    const html = `<div class="sc-fhead"><div class="sc-crumb"><i></i>${esc(MONTHS[mi])} ${new Date().getFullYear()}</div><h2>Finance</h2></div>
      ${finCard('fa-wallet', 'Permit Payments', year + ' · permit & fees',
        kv('Collected', rmShort(P), 'ok') + kv('Outstanding', rmShort(due), due ? 'warn' : '') + kv('Target', rmShort(T)),
        permitChart, 'permit', 'Manage')}
      ${finCard('fa-city', 'Project Claims & Payroll', 'all sites · ' + new Date().getFullYear(),
        kv('Claims YTD', rmShort(ytd.c)) + kv('Salaries YTD', rmShort(ytd.s)) + kv('Net YTD', (ytd.c - ytd.s >= 0 ? '' : '−') + rmShort(Math.abs(ytd.c - ytd.s)), ytd.c - ytd.s >= 0 ? 'ok' : 'bad'),
        pairBars(rows, 'var(--steel)', 'var(--accent)', 'claims', 'salaries'), 'projects-finance', 'Projects', lg('Claims', 'Salaries', 'var(--steel)', 'var(--accent)'))}
      ${finCard('fa-file-invoice-dollar', 'Worker Salary Slips', 'payroll from salary sheets',
        kv(esc(MONTHS[mi].slice(0, 3)) + ' payroll', rmShort(last)) + kv(esc(MONTHS[(mi + 11) % 12].slice(0, 3)) + ' payroll', rmShort(prev)) + kv('Monthly avg', rmShort(avg)),
        lineChart(pay, MONTHS.map(m => m.slice(0, 1)), 'var(--accent)'), 'worker-salary-slips', 'Slips')}
      ${finCard('fa-scale-balanced', 'Tax & Revenue', lt.year ? 'latest: ' + esc(lt.year) : 'LHDN records',
        kv('Revenue', rmShort(lt.revenue)) + kv('Tax', rmShort(lt.taxAmount), 'warn') + kv('Tax rate', rate ? rate.toFixed(1) + '%' : '—'),
        taxRows.length ? pairBars(taxRows, 'var(--steel)', 'var(--bad)', 'revenue', 'tax') : '<p class="sc-fnone">No tax records yet</p>', 'tax', 'Tax', taxRows.length ? lg('Revenue', 'Tax', 'var(--steel)', 'var(--bad)') : '')}`;
    if (sec.__h !== html) { sec.__h = html; sec.innerHTML = html; }
  }
  function markFinanceNav() {
    document.querySelectorAll('.admin-phone-nav button').forEach(b => {
      if (b.dataset.adminPhoneAction === 'finance') b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('.admin-phone-nav [data-admin-phone-action="finance"]');
    if (!b || !isPhone() || !ensureFinanceTab()) return;
    e.stopImmediatePropagation(); e.preventDefault();
    call('switchTab', 'sc-finance');
    window.scrollTo({top: 0, left: 0, behavior: 'instant'});
    renderFinance(); setTimeout(markFinanceNav, 0);
  }, true);
  window.addEventListener('sayma:admin-tab', e => { if (e.detail === 'sc-finance') { renderFinance(); setTimeout(markFinanceNav, 0); } });

  /* ---------------- lifecycle ---------------- */
  function tick(force) {
    const shell = $('appShell');
    if (!shell || shell.classList.contains('hidden') || document.hidden) return;
    ensureLiquid();
    renderDocStrip();
    if (get('activeAdminTab') === 'sc-finance') renderFinance();
    syncShell();
    if (get('activeAdminTab') === 'dashboard') renderDashboard(force);
  }
  window.addEventListener('sayma:admin-state', () => tick(false));
  window.addEventListener('sayma:admin-tab', e => { if (e.detail === 'dashboard') tick(true); else syncShell(); });
  window.addEventListener('sb7profile', () => tick(true));
  new MutationObserver(() => tick(true)).observe(root, {attributes: true, attributeFilter: ['class']});
  setInterval(() => tick(false), 4000);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => tick(true)); else tick(true);
})();
