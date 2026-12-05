const menu = document.querySelector('.menu-toggle');
const navigation = document.querySelector('.site-nav');

function closeMenu() {
  menu.setAttribute('aria-expanded', 'false');
  navigation.classList.remove('is-open');
}

menu.addEventListener('click', () => {
  if (menu.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    return;
  }
  menu.setAttribute('aria-expanded', 'true');
  navigation.classList.add('is-open');
});

navigation.addEventListener('click', (event) => {
  if (event.target.closest('a')) closeMenu();
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    menu.focus();
  }
});

const form = document.querySelector('#brief-form');
const dialog = document.querySelector('#brief-dialog');
const briefText = document.querySelector('#brief-text');
const status = document.querySelector('#brief-status');

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const read = (name) => String(data.get(name) ?? '').trim();
  const name = read('name');
  const location = read('location');
  const details = read('details');
  if (!name || !location || !details) {
    document.querySelector('#form-status').textContent = 'Enter your name, project location and project details.';
    return;
  }
  document.querySelector('#form-status').textContent = '';
  briefText.value = [
    'Project enquiry for Sayma Builders Sdn Bhd',
    '',
    'Name: ' + name,
    'Project location: ' + location,
    'Service: ' + read('type'),
    'Preferred start: ' + (read('start') || 'To be discussed'),
    '',
    'Requirements',
    details,
  ].join('\n');
  status.textContent = '';
  dialog.showModal();
});

document.querySelector('#copy-brief').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(briefText.value);
    status.textContent = 'Brief copied.';
  } catch {
    briefText.focus();
    briefText.select();
    status.textContent = 'Text selected. Use your device’s Copy command.';
  }
});

document.querySelector('#download-brief').addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([briefText.value], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'sayma-builders-project-enquiry.txt';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  status.textContent = 'Brief downloaded.';
});

document.querySelector('#year').textContent = new Date().getFullYear();

const emailBrief = document.querySelector('#email-brief');
form.addEventListener('submit', () => {
  emailBrief.href = 'mailto:saymabuilders@gmail.com?subject='
    + encodeURIComponent('Sayma Builders service enquiry')
    + '&body=' + encodeURIComponent(briefText.value);
});

const filters = Array.from(document.querySelectorAll('[data-filter]'));
const projects = document.querySelectorAll('.project');
const projectDialog = document.querySelector('#project-dialog');

for (const filter of filters) {
  filter.addEventListener('click', () => {
    for (const option of filters) {
      option.setAttribute('aria-pressed', String(option === filter));
    }
    for (const project of projects) {
      project.hidden = filter.dataset.filter !== 'all'
        && filter.dataset.filter !== project.dataset.category;
    }
  });
}

for (const project of projects) {
  project.addEventListener('click', () => {
    const preview = projectDialog.querySelector('img');
    const thumbnail = project.querySelector('img');
    preview.src = thumbnail.src;
    preview.alt = thumbnail.alt;
    projectDialog.querySelector('p').textContent = project.querySelector('span').textContent;
    projectDialog.showModal();
  });
}

const trafficModule = new URL('traffic.js', document.currentScript.src);
import(trafficModule.href).catch((error) => {
  console.warn('The homepage traffic animation could not load.', error);
});
