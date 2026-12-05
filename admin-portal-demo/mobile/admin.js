(() => {
  'use strict';

  const strings = window.SAYMA_STRINGS;
  if (strings) {
    Object.assign(strings, {
      'hi,': ['স্বাগতম,', 'Hai,'],
      'manage your workforce and projects.': ['কর্মী ও প্রকল্প পরিচালনা করুন।', 'Urus pekerja dan projek anda.'],
      'workforce and office': ['কর্মী ও অফিস', 'Tenaga kerja dan pejabat'],
      'active projects': ['সক্রিয় প্রকল্প', 'Projek aktif'],
      'permits expiring': ['মেয়াদ শেষের পথে', 'Permit hampir tamat'],
      'bank requests': ['ব্যাংক আবেদন', 'Permohonan bank'],
      'leave requests': ['ছুটির আবেদন', 'Permohonan cuti'],
      'payment confirmations': ['পেমেন্ট নিশ্চিতকরণ', 'Pengesahan bayaran'],
      'project documents': ['প্রকল্পের নথি', 'Dokumen projek'],
      'export data snapshot': ['ডেটার কপি ডাউনলোড', 'Eksport salinan data'],
      'admin profile': ['অ্যাডমিন প্রোফাইল', 'Profil pentadbir'],
      'move up': ['উপরে নিন', 'Alih ke atas'],
      'move down': ['নিচে নিন', 'Alih ke bawah'],
    });
  }

  const byId = id => document.getElementById(id);
  const app = byId('appShell');
  const isMobile = () => document.documentElement.classList.contains('admin-mobile-mode');
  const icons = {
    home: 'm3 10 9-7 9 7v10H4V10m5 10v-6h6v6',
    people: 'M16 20H4v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2m-6-9a4 4 0 1 0 0-8 4 4 0 0 0 0 8m6-8a4 4 0 0 1 0 8m2 3a4 4 0 0 1 3 4v2',
    site: 'M3 21h18M5 21V5h9v16m0-11h5v11M8 8h3m-3 4h3m-3 4h3',
    time: 'M12 8v4l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
    finance: 'M3 21h18M5 17v-5m7 5V7m7 10V3',
    slips: 'M6 3h9l4 4v14H6V3Zm8 0v5h5M9 12h7m-7 4h7',
    bank: 'M3 9l9-5 9 5v2H3V9Zm3 2v6m6-6v6m6-6v6M3 20h18',
    leave: 'M4 5h16v15H4V5Zm4-2v4m8-4v4M4 10h16m-11 5 2 2 4-4',
    files: 'M3 6h7l2 2h9v12H3V6Z',
    more: 'M5 12h.01m7 0h.01m7 0h.01',
    add: 'M12 5v14M5 12h14',
  };
  const icon = name => `<svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[name]}"/></svg>`;
  const shortcuts = [
    ['Workforce and Office', 'workers', 'people', 'blue'],
    ['Projects', 'projects', 'site', 'orange'],
    ['Attendance', 'worker-attendance', 'time', 'purple'],
    ['Payments', 'permit', 'finance', 'mint'],
    ['Payslips', 'worker-salary-slips', 'slips', 'pink'],
    ['Bank Requests', 'bank', 'bank', 'blue'],
    ['Leave Requests', 'leave', 'leave', 'purple'],
    ['Documents', 'documents', 'files', 'orange'],
  ];
  const tabs = [
    ['Home', 'dashboard', 'home', 'purple'],
    ['Workforce and Office', 'workers', 'people', 'blue'],
    ['Sites', 'projects', 'site', 'orange'],
    ['Finance', 'finance', 'finance', 'mint'],
    ['More', 'more', 'more', 'pink'],
  ];
  const documentTypes = [
    ['CLAIM', 'Claim'], ['SALARY_CLAIM', 'Salary Claim'], ['INVOICE', 'Invoice'],
    ['SALARY', 'Salary'], ['CONCARD', 'Concard'],
  ];

  const actionButton = ([label, action, glyph, color]) =>
    `<button type="button" data-admin-phone-action="${action}" data-color="${color}"><span>${icon(glyph)}</span><b>${label}</b></button>`;
  const home = document.createElement('div');
  home.className = 'admin-phone-home';
  home.id = 'adminPhoneHome';
  home.innerHTML = `
    <section class="admin-phone-hero">
      <div><h2>Hi, <span id="adminPhoneName" data-l10n-ignore>Admin</span></h2><p>Manage your workforce and projects.</p></div>
      <button type="button" class="admin-phone-add" data-admin-phone-action="add-worker">${icon('add')}<span>Add Worker</span></button>
    </section>
    <div class="admin-phone-metrics">
      <div data-color="blue"><small>Workers</small><strong id="adminPhoneWorkforce">—</strong></div>
      <div data-color="mint"><small>Active Projects</small><strong id="adminPhoneProjects">—</strong></div>
      <div data-color="orange"><small>Permits Expiring</small><strong id="adminPhoneExpiries">—</strong></div>
    </div>
    <h3>Quick Links</h3>
    <div class="admin-phone-quick">${shortcuts.map(actionButton).join('')}</div>`;
  byId('tab-dashboard').prepend(home);
  const nav = document.createElement('nav');
  nav.className = 'admin-phone-nav';
  nav.setAttribute('aria-label', 'Main navigation');
  nav.innerHTML = tabs.map(actionButton).join('');
  app.append(nav);

  const dialog = document.createElement('dialog');
  dialog.className = 'admin-phone-dialog';
  dialog.setAttribute('aria-labelledby', 'adminPhoneDialogTitle');
  dialog.innerHTML = `
    <header>
      <h2 id="adminPhoneDialogTitle"></h2><button type="button" aria-label="Close" data-admin-phone-action="close-dialog" autofocus>×</button>
    </header>
    <div id="adminPhoneDialogBody"></div>`;
  document.body.append(dialog);
  const body = byId('adminPhoneDialogBody');
  const manageLink = (label, action) => `<button type="button" data-admin-phone-action="${action}">${label}<span aria-hidden="true">›</span></button>`;
  let activeTab = 'dashboard';
  let activeGroup = '';
  let tabIntent = '';
  let documentScope = null;
  let fileRequest = 0;

  function updateHome() {
    byId('adminPhoneName').textContent = window.sb7Name || byId('sb7Me')?.querySelector('b')?.textContent || 'Admin';
    home.querySelector('[data-admin-phone-action="add-worker"]').disabled = !dbReady;
    if (!dbReady || activeTab !== 'dashboard') return;
    const locale = window.SaymaLanguage?.locale || 'en-MY';
    const date = new Date();
    const current = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
    const cutoff = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 60).getTime();
    const expiring = workers.filter(worker => {
      const expiry = new Date(`${worker.permitExpiry || ''}T00:00:00`).getTime();
      return expiry >= current && expiry <= cutoff;
    }).length;
    byId('adminPhoneWorkforce').textContent = workers.length.toLocaleString(locale);
    byId('adminPhoneProjects').textContent = projects.filter(project =>
      /^(?:active|ongoing|in progress)$/i.test(String(project.status || '').trim())
    ).length.toLocaleString(locale);
    byId('adminPhoneExpiries').textContent = expiring.toLocaleString(locale);
  }

  function updateNav() {
    const selected = activeGroup || (['dashboard', 'workers', 'projects'].includes(activeTab) ? activeTab :
      ['tax', 'worker-salary-slips'].includes(activeTab) ? 'finance' : 'more');
    nav.querySelectorAll('button').forEach(button => {
      const current = button.dataset.adminPhoneAction === selected;
      if (current) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
  }

  function go(tab, options = {}) {
    tabIntent = options.group || '';
    const opened = switchTab(tab, options.subsection);
    tabIntent = '';
    if (!opened) return;
    const target = byId(options.target || `tab-${tab}`);
    if (options.target) target?.scrollIntoView({block:'start',behavior:'instant'});
    else window.scrollTo({top:0,left:0,behavior:'instant'});
    const heading = target?.querySelector('h1,h2,h3') || target;
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({preventScroll:true});
    }
  }

  function openDialog(title, content) {
    byId('adminPhoneDialogTitle').textContent = title;
    body.innerHTML = content;
    if (!dialog.open) dialog.showModal();
  }

  function openMenu(action) {
    if (action === 'finance') {
      openDialog('Finance', `<div class="admin-phone-menu">
        ${manageLink('Permit Payments', 'permit')}
        ${manageLink('Project Claims and Payroll', 'projects-finance')}
        ${manageLink('Worker Salary Slips', 'worker-salary-slips')}
        ${manageLink('Tax & Revenue', 'tax')}
      </div>`);
      return;
    }
    openDialog('More', `<div class="admin-phone-menu">
      ${manageLink('Worker Requests', 'worker-requests')}
      ${manageLink('Payment Confirmations', 'payment-requests')}
      ${manageLink('Attendance', 'worker-attendance')}
      ${manageLink('Leave Requests', 'leave')}
      ${manageLink('Bank Requests', 'bank')}
      ${manageLink('Project Attendance', 'attendance')}
      ${manageLink('Company Documents', 'documents')}
      ${manageLink('Letter Generator', 'letters')}
      ${manageLink('Documentation & Tools', 'documentation')}
      ${manageLink('Password Vault', 'vault')}
      ${manageLink('Expiry Reminders', 'reminders')}
      ${manageLink('Admin Profile', 'profile')}
      ${manageLink('Settings & Sync', 'settings')}
    </div>`);
  }

  function openPayments() {
    if (!dbReady) {
      openDialog('Permit Payments', '<p>Wait for the database connection, then try again.</p>');
      return;
    }
    openDialog('Permit Payments', `
      <label class="admin-phone-payment-search">Search name or passport<input id="adminPhonePaymentSearch" type="search" autocomplete="off"></label>
      <div class="admin-phone-menu" id="adminPhonePayWorkers"></div>`);
    const search = byId('adminPhonePaymentSearch');
    const list = byId('adminPhonePayWorkers');
    const render = () => {
      const query = search.value.trim().toLowerCase();
      list.replaceChildren();
      workers.forEach((worker, index) => {
        if (!`${worker.name || ''} ${worker.passport || ''}`.toLowerCase().includes(query)) return;
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.adminPhoneAction = 'worker-payment';
        button.dataset.workerIndex = String(index);
        const name = document.createElement('strong');
        name.textContent = worker.name || 'Worker';
        const passport = document.createElement('small');
        passport.textContent = worker.passport || '';
        button.append(name, passport);
        list.append(button);
      });
      if (!list.childElementCount) list.textContent = 'No workers found.';
    };
    search.addEventListener('input', render);
    render();
  }

  function openSettings() {
    const status = dbReady ? 'Database Online' : 'Database connection unavailable';
    openDialog('Settings & Sync', `<p>${status}</p>
      <div class="admin-phone-menu">${manageLink('Retry connection', 'reload')}
        ${manageLink('Export data snapshot', 'snapshot')}
        ${manageLink('Sound on/off', 'sound')}
        ${manageLink('Sign out', 'sign-out')}
      </div><p id="adminPhoneStatus" role="status"></p>`);
  }

  async function exportSnapshot(button) {
    const status = byId('adminPhoneStatus');
    button.disabled = true;
    try {
      const response = await apiRequest({action:'get_state'});
      if (!response.state) throw new Error('No saved portal data was found.');
      const blob = new Blob([JSON.stringify(response.state, null, 2)], {type:'application/json'});
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `SAYMA-backup-${todayISO()}.json`;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      status.textContent = 'Backup downloaded.';
    } catch (error) {
      status.textContent = error.message;
    } finally {
      button.disabled = false;
    }
  }

  async function loadProjectFiles() {
    const form = byId('adminPhoneFileForm');
    const list = byId('adminPhoneFileList');
    if (!form || !list || !documentScope) return;
    const project = documentScope;
    const month = form.elements.month.value;
    const request = ++fileRequest;
    list.textContent = 'Loading project documents…';
    try {
      const result = await apiRequest({action:'list_project_documents', params:{project,month}});
      if (request !== fileRequest || list !== byId('adminPhoneFileList') || !dialog.open) return;
      list.replaceChildren();
      if (!result.items?.length) {
        list.textContent = 'No files uploaded for this month.';
        return;
      }
      for (const file of result.items) {
        const id = Number(file.id);
        if (!Number.isSafeInteger(id) || id < 1) continue;
        const item = document.createElement('article');
        const title = document.createElement('strong');
        const type = document.createElement('small');
        const view = document.createElement('a');
        const remove = document.createElement('button');
        title.textContent = file.original_name || 'Project document';
        type.textContent = documentTypes.find(([key]) => key === file.document_type)?.[1] || 'Project document';
        view.href = `${DB_API_URL}?action=view_project_document&id=${id}`;
        view.target = '_blank';
        view.rel = 'noopener';
        view.textContent = 'View';
        remove.type = 'button';
        remove.dataset.adminPhoneAction = 'delete-file';
        remove.dataset.fileId = String(id);
        remove.textContent = 'Delete';
        item.append(title, type, view, remove);
        list.append(item);
      }
    } catch (error) {
      if (request === fileRequest) list.textContent = error.message;
    }
  }

  function openProjectFiles() {
    if (!activeDrillDownProject) return;
    documentScope = activeDrillDownProject;
    const months = Array.from({length:12}, (_,index)=>new Date(2000,index,1).toLocaleString('en-US',{month:'long'}));
    openDialog('Project Documents', `
      <p id="adminPhoneFileProject" data-l10n-ignore></p>
      <form id="adminPhoneFileForm" class="admin-phone-file-form">
        <label>Month<select name="month">${months.map(month => `<option>${month}</option>`).join('')}</select></label>
        <label>Document Type<select name="document_type">${documentTypes.map(([value,label]) => `<option value="${value}">${label}</option>`).join('')}</select></label>
        <label>Choose file<input name="file" type="file" accept=".pdf,.xls,.xlsx,.doc,.docx,.jpg,.jpeg,.png,.webp" required></label>
        <button type="submit">Upload Document</button>
      </form>
      <p id="adminPhoneFileStatus" role="status"></p>
      <div class="admin-phone-file-list" id="adminPhoneFileList" aria-live="polite"></div>`);
    byId('adminPhoneFileProject').textContent = documentScope;
    const form = byId('adminPhoneFileForm');
    form.elements.month.value = months.includes(currentSalaryMonth) ? currentSalaryMonth : currentFinancialMonth();
    form.elements.month.addEventListener('change', loadProjectFiles);
    form.addEventListener('submit', uploadProjectFile);
    loadProjectFiles();
  }

  async function uploadProjectFile(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const status = byId('adminPhoneFileStatus');
    const button = form.querySelector('button[type=submit]');
    const data = new FormData(form);
    const file = data.get('file');
    if (!file?.size || file.size > 20 * 1024 * 1024) {
      status.textContent = 'Choose a file of up to 20 MB.';
      return;
    }
    data.set('action', 'upload_project_document');
    data.set('project', documentScope);
    form.elements.month.disabled = true;
    button.disabled = true;
    status.textContent = 'Uploading…';
    try {
      const response = await fetch(DB_API_URL,{method:'POST',body:data,credentials:'same-origin',cache:'no-store'});
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Could not upload file.');
      status.textContent = 'Project document uploaded.';
      form.elements.file.value = '';
      if (form === byId('adminPhoneFileForm')) await loadProjectFiles();
    } catch (error) {
      status.textContent = error.message;
    } finally {
      form.elements.month.disabled = false;
      button.disabled = false;
    }
  }

  async function deleteProjectFile(button) {
    const id = Number(button.dataset.fileId);
    if (!Number.isSafeInteger(id) || id < 1 || !confirm('Delete this project document permanently?')) return;
    const status = byId('adminPhoneFileStatus');
    button.disabled = true;
    try {
      await apiRequest({action:'delete_project_document',method:'POST',body:{id}});
      status.textContent = 'Project document deleted.';
      if (status === byId('adminPhoneFileStatus')) await loadProjectFiles();
    } catch (error) {
      status.textContent = error.message;
      button.disabled = false;
    }
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-admin-phone-action]');
    if (!button || !isMobile()) return;
    const action = button.dataset.adminPhoneAction;
    if (action === 'finance' || action === 'more') return openMenu(action);
    if (action === 'settings') return openSettings();
    if (action === 'permit') return openPayments();
    if (action === 'snapshot') return exportSnapshot(button);
    if (action === 'reload') return location.reload();
    if (action === 'sound') {
      const toggle = byId('sb-snd');
      toggle?.click();
      byId('adminPhoneStatus').textContent = toggle?.textContent === '🔊' ? 'Sound on' : 'Sound off';
      return;
    }
    if (action === 'delete-file') return deleteProjectFile(button);
    if (dialog.open) dialog.close();
    switch (action) {
      case 'close-dialog': return;
      case 'add-worker': return openAddWorkerModal();
      case 'profile': return window.openAdminProfile();
      case 'reminders': return window.openAdminReminders();
      case 'sign-out': return logoutPortal();
      case 'project-files': return openProjectFiles();
      case 'leave': return go('worker-attendance', {subsection:'leave'});
      case 'worker-attendance': return go('worker-attendance', {subsection:'attendance'});
      case 'payment-requests': return go('worker-requests', {target:'paymentRequestsHeading'});
      case 'bank': return go('worker-requests', {target:'bankRequestsHeading'});
      case 'worker-payment': {
        const index = Number(button.dataset.workerIndex);
        if (!Number.isInteger(index) || !workers[index]) return;
        go('workers', {group:'finance'});
        openWorkerPortal(index);
        return openWorkerPaymentModal();
      }
      case 'projects-finance': return go('projects', {group:'finance'});
      default: return go(action);
    }
  });

  window.addEventListener('sayma:admin-tab', event => {
    activeTab = event.detail;
    activeGroup = tabIntent;
    if (activeTab === 'dashboard') updateHome();
    updateNav();
  });
  window.addEventListener('sayma:admin-state', updateHome);
  window.addEventListener('sb7profile', updateHome);
  const taxTable = byId('taxAnalysisTableBody')?.closest('table');
  if (taxTable && !taxTable.parentElement.classList.contains('overflow-x-auto')) {
    const wrapper = document.createElement('div');
    wrapper.className = 'admin-phone-table-scroll';
    taxTable.before(wrapper);
    wrapper.append(taxTable);
  }
  updateHome();
  updateNav();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('./sw.js', {updateViaCache:'none'}).catch(() => {});
  }
})();
