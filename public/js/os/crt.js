// Faint animated noise on a tiny canvas, scaled up by CSS. Shared by every page.
import { reducedMotion } from './util.js';

export function startNoise(canvas = document.getElementById('crt-noise')) {
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext('2d');
  const width = 160;
  const height = 100;
  canvas.width = width;
  canvas.height = height;
  const image = ctx.createImageData(width, height);
  const paint = () => {
    const data = image.data;
    for (let i = 0; i < data.length; i += 4) {
      const v = (Math.random() * 255) | 0;
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
    ctx.putImageData(image, 0, 0);
  };
  paint();
  if (reducedMotion) return;
  let last = 0;
  const loop = t => {
    if (t - last > 90 && !document.hidden) {
      last = t;
      paint();
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
