const heroVisual = document.querySelector('.home-hero .hero-visual');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

// Coordinates are in the original 1672 × 941 photograph.
const skyRegions = [
  { x: 0, width: 924, height: 601, travel: 270, period: 7.5, leftFade: 0, rightFade: 84 },
  { x: 1206, width: 466, height: 352, travel: 196, period: 8.5, leftFade: 76, rightFade: 0 },
];
const road = { left: 1100, top: 770 };
const originalTraffic = [
  { bounds: [1222, 907, 65, 34], sample: [1461, 866] },
  { bounds: [1321, 877, 58, 37], sample: [1457, 868] },
  { bounds: [1362, 862, 58, 27], sample: [1459, 860] },
  { bounds: [1405, 855, 53, 35], sample: [1462, 860] },
  { bounds: [1510, 829, 51, 32], sample: [1564, 833] },
];
const vehicles = [
  { outline: [[1325, 898], [1329, 892], [1338, 885], [1350, 883], [1363, 886], [1375, 893], [1377, 902], [1367, 908], [1351, 912], [1330, 909]], lane: 901, period: 13.8, phase: .48 },
  { outline: [[1410, 869], [1420, 860], [1436, 859], [1448, 865], [1455, 873], [1452, 880], [1442, 885], [1427, 887], [1412, 881]], lane: 883, period: 15, phase: .60 },
  { outline: [[1514, 844], [1518, 837], [1526, 832], [1541, 834], [1551, 838], [1557, 844], [1554, 850], [1544, 857], [1527, 859], [1516, 852]], lane: 883, period: 15, phase: .83 },
];

function buffer(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

const unit = (value) => Math.max(0, Math.min(value, 1));

function makeCloudLayer(photo, region) {
  const { x, width, height, travel, leftFade, rightFade } = region;
  const texture = buffer(width + travel, height);
  const pixels = texture.getContext('2d');
  pixels.drawImage(photo, x, 0, width, height, travel, 0, width, height);
  pixels.save();
  pixels.translate(travel, 0);
  pixels.scale(-1, 1);
  pixels.drawImage(photo, x, 0, travel, height, 0, 0, travel, height);
  pixels.restore();

  const mask = buffer(width, height);
  const maskContext = mask.getContext('2d');
  const alpha = maskContext.createImageData(width, height);
  for (let row = 0; row < height; row += 1) {
    const bottom = unit((height - 1 - row) / 85);
    // The left sky narrows beside the building podium.
    const rightEdge = width - (rightFade ? Math.max(0, row - 410) * .34 : 0);
    for (let column = 0; column < width; column += 1) {
      const left = leftFade ? unit(column / leftFade) : 1;
      const right = rightFade ? unit((rightEdge - 1 - column) / rightFade) : 1;
      alpha.data[(row * width + column) * 4 + 3] = 255 * left * right * bottom;
    }
  }
  maskContext.putImageData(alpha, 0, 0);
  const output = buffer(width, height);
  return { ...region, texture, mask, output, paint: output.getContext('2d') };
}

function paintClouds(context, photo, layer, seconds) {
  const { x, width, height, travel, period, texture, mask, output, paint } = layer;
  const dissolve = 2;
  const elapsed = seconds % period;
  const speed = travel / (period + dissolve);
  const shift = (elapsed + dissolve) * speed;
  const next = elapsed - period + dissolve;

  paint.globalCompositeOperation = 'source-over';
  paint.drawImage(texture, travel - shift, 0, width, height, 0, 0, width, height);
  if (next > 0) {
    paint.globalAlpha = next / dissolve;
    paint.drawImage(texture, travel - next * speed, 0, width, height, 0, 0, width, height);
    paint.globalAlpha = 1;
  }
  paint.globalCompositeOperation = 'destination-in';
  paint.drawImage(mask, 0, 0);
  context.drawImage(photo, x, 0, width, height, x, 0, width, height);
  context.drawImage(output, x, 0);
}

function restoreRoad(photo) {
  const plate = buffer(photo.naturalWidth - road.left, photo.naturalHeight - road.top);
  const context = plate.getContext('2d');
  context.drawImage(photo, -road.left, -road.top);

  for (const { bounds: [x, y, width, height], sample: [sourceX, sourceY] } of originalTraffic) {
    const patch = buffer(width, height);
    const paint = patch.getContext('2d');
    paint.drawImage(photo, sourceX, sourceY, width, height, 0, 0, width, height);
    paint.globalCompositeOperation = 'destination-in';

    // Soften the edges to retain the natural texture of the photographed asphalt.
    const fade = paint.createRadialGradient(0, 0, .72, 0, 0, 1);
    fade.addColorStop(0, 'black');
    fade.addColorStop(1, 'transparent');
    paint.translate(width / 2, height / 2);
    paint.scale(width / Math.SQRT2, height / Math.SQRT2);
    paint.fillStyle = fade;
    paint.fillRect(-1, -1, 2, 2);
    context.drawImage(patch, x - road.left, y - road.top);
  }
  return plate;
}

function makeSprite(photo, outline) {
  const xs = outline.map(([x]) => x);
  const ys = outline.map(([, y]) => y);
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  const sprite = buffer(Math.max(...xs) - left, Math.max(...ys) - top);
  const paint = sprite.getContext('2d');
  paint.beginPath();
  outline.forEach(([x, y], index) => {
    if (index === 0) paint.moveTo(x - left, y - top);
    else paint.lineTo(x - left, y - top);
  });
  paint.closePath();
  paint.clip();
  paint.drawImage(photo, -left, -top);
  return sprite;
}

async function startHeroMotion(container) {
  const photo = new Image();
  photo.src = new URL('assets/home-city.webp', import.meta.url).href;
  await photo.decode();

  const scene = buffer(photo.naturalWidth, photo.naturalHeight);
  const context = scene.getContext('2d');
  const clouds = skyRegions.map((region) => makeCloudLayer(photo, region));
  const plate = restoreRoad(photo);
  const sprites = vehicles.map((car) => ({ ...car, sprite: makeSprite(photo, car.outline) }));
  scene.className = 'hero-photo hero-traffic';
  scene.setAttribute('aria-hidden', 'true');
  context.drawImage(photo, 0, 0);
  container.append(scene);

  let visible = false;
  let frame = null;
  let previous = null;
  let lastPainted = null;
  let seconds = 0;

  function paintFrame() {
    for (const cloud of clouds) paintClouds(context, photo, cloud, seconds);
    context.drawImage(plate, road.left, road.top);
    context.save();
    context.beginPath();
    context.rect(road.left, road.top, plate.width, plate.height);
    context.clip();
    for (const { sprite, lane, period, phase } of sprites) {
      const progress = (seconds / period + phase) % 1;
      const x = 1130 + progress * 594;
      const y = lane - (x - 1400) * .287;
      const scale = 1.18 - progress * .46;
      const width = sprite.width * scale;
      const height = sprite.height * scale;
      context.drawImage(sprite, x - width / 2, y - height * .74, width, height);
    }
    context.restore();
  }

  function animate(time) {
    if (previous !== null) seconds += Math.min((time - previous) / 1000, .05);
    previous = time;
    if (lastPainted === null || time - lastPainted >= 31) {
      paintFrame();
      lastPainted = time;
    }
    frame = requestAnimationFrame(animate);
  }

  function updateMotion() {
    scene.hidden = reducedMotion.matches;
    container.classList.toggle('has-traffic', !scene.hidden);
    if (visible && !scene.hidden && !document.hidden) {
      if (frame === null) frame = requestAnimationFrame(animate);
    } else if (frame !== null) {
      cancelAnimationFrame(frame);
      frame = null;
      previous = null;
      lastPainted = null;
    }
  }

  paintFrame();
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    updateMotion();
  }).observe(container);
  reducedMotion.addEventListener('change', updateMotion);
  document.addEventListener('visibilitychange', updateMotion);
  updateMotion();
}

if (heroVisual && 'IntersectionObserver' in window) {
  if (!reducedMotion.matches) await startHeroMotion(heroVisual);
  else {
    function enableTraffic(event) {
      if (event.matches) return;
      reducedMotion.removeEventListener('change', enableTraffic);
      startHeroMotion(heroVisual).catch(console.warn);
    }
    reducedMotion.addEventListener('change', enableTraffic);
  }
}
