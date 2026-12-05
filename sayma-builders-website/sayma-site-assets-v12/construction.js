const construction = document.querySelector('#build');
const sticky = construction.querySelector('.build-sticky');
const pictures = Array.from(construction.querySelectorAll('.build-frame'));
const buttons = Array.from(construction.querySelectorAll('[data-stage]'));
const captions = construction.querySelector('.build-caption');
const track = construction.querySelector('.build-track');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let activeStage = -1;
let frameRequested = false;

const clamp = (value) => Math.min(1, Math.max(0, value));

function render(progress) {
  const position = progress * (pictures.length - 1);
  const lower = Math.floor(position);
  // Hold each shot through most of its stage, then dissolve into the next.
  const fade = clamp((position - lower - .64) / .36);

  pictures.forEach((picture, index) => {
    picture.style.opacity = index === lower ? '1' : index === lower + 1 ? String(fade) : '0';
  });

  track.style.setProperty('--progress', (progress * 100) + '%');
  const stage = Math.min(pictures.length - 1, fade >= .5 ? lower + 1 : lower);
  if (stage === activeStage) return;

  activeStage = stage;
  captions.querySelector('strong').textContent = buttons[stage].textContent;
  captions.querySelector('span').textContent = buttons[stage].dataset.description;
  buttons.forEach((button, index) => button.setAttribute('aria-pressed', String(index === stage)));
}

function getScrollMetrics() {
  const offset = parseFloat(getComputedStyle(sticky).top) || 0;
  const distance = Math.max(1, construction.offsetHeight - sticky.offsetHeight);
  return { offset, distance };
}

function updateFromScroll() {
  frameRequested = false;
  if (reducedMotion.matches) return;
  const { offset, distance } = getScrollMetrics();
  render(clamp((offset - construction.getBoundingClientRect().top) / distance));
}

function scheduleUpdate() {
  if (frameRequested) return;
  frameRequested = true;
  requestAnimationFrame(updateFromScroll);
}

buttons.forEach((button) => {
  button.addEventListener('click', () => {
    const progress = Number(button.dataset.stage) / (pictures.length - 1);
    if (!reducedMotion.matches) {
      const { offset, distance } = getScrollMetrics();
      const top = window.scrollY + construction.getBoundingClientRect().top;
      window.scrollTo({ top: Math.ceil(top - offset + distance * progress), behavior: 'instant' });
    }
    render(progress);
  });
});

render(0);
scheduleUpdate();
addEventListener('scroll', scheduleUpdate, { passive: true });
addEventListener('resize', scheduleUpdate);
reducedMotion.addEventListener('change', scheduleUpdate);
