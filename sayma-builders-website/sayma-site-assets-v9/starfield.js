const starCanvas = document.querySelector('.service-stars');
const starContext = starCanvas?.getContext('2d');

if (starContext) {
  const stars = Array.from({ length: 100 }, () => ({
    x: Math.random() * 2 - 1,
    y: Math.random() * 2 - 1,
    z: Math.random() * 1.75 + .25,
    size: Math.random(),
  }));
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  let width = 0;
  let height = 0;
  let visible = false;
  let frame = null;
  let previousTime = null;

  function draw(delta) {
    const focalLength = Math.max(width, height) * .56;
    starContext.clearRect(0, 0, width, height);
    for (const star of stars) {
      star.z -= delta * (.065 + star.size * .1);
      if (star.z < .24) star.z += 1.76;

      const depth = (2 - star.z) / 1.76;
      const x = width / 2 + star.x * focalLength / star.z;
      const y = height / 2 + star.y * focalLength / star.z;
      const radius = (.9 + star.size * 2.25) * (.45 + depth);
      if (x < -10 || x > width + 10 || y < -10 || y > height + 10) continue;
      const opacity = (.17 + depth * .56) * Math.min(1, (star.z - .24) * 8);
      const color = star.size > .72 ? '224,245,164' : '164,223,213';
      starContext.fillStyle = 'rgba(' + color + ',' + opacity + ')';
      starContext.beginPath();
      if (star.size > .77) {
        starContext.moveTo(x, y - radius * 2.1);
        starContext.quadraticCurveTo(x + radius * .24, y - radius * .24, x + radius * 1.43, y);
        starContext.quadraticCurveTo(x + radius * .24, y + radius * .24, x, y + radius * 2.1);
        starContext.quadraticCurveTo(x - radius * .24, y + radius * .24, x - radius * 1.43, y);
        starContext.quadraticCurveTo(x - radius * .24, y - radius * .24, x, y - radius * 2.1);
      } else {
        starContext.arc(x, y, radius * .58, 0, Math.PI * 2);
      }
      starContext.fill();
    }
  }

  function animate(time) {
    const delta = previousTime === null ? 0 : Math.min((time - previousTime) / 1000, .05);
    previousTime = time;
    draw(delta);
    frame = requestAnimationFrame(animate);
  }

  function updateAnimation() {
    const shouldAnimate = visible && !preference.matches && !document.hidden;
    if (shouldAnimate && frame === null) frame = requestAnimationFrame(animate);
    if (!shouldAnimate && frame !== null) {
      cancelAnimationFrame(frame);
      frame = null;
      previousTime = null;
    }
  }

  new ResizeObserver(([entry]) => {
    ({ width, height } = entry.contentRect);
    const ratio = Math.min(devicePixelRatio || 1, 1.5);
    starCanvas.width = Math.round(width * ratio);
    starCanvas.height = Math.round(height * ratio);
    starContext.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw(0);
  }).observe(starCanvas);

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    updateAnimation();
  }).observe(starCanvas);

  preference.addEventListener('change', updateAnimation);
  document.addEventListener('visibilitychange', updateAnimation);
}
