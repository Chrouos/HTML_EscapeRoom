// Noise on a small canvas, scaled up by CSS. Shared by every page.
// <body data-screen> says how far things have slipped (statusbar.js sets it):
//   calm (or unset)  an old TV: fine grain that does not move
//   slipping         now and then the picture breaks up for a moment
//   lost             it no longer settles
import { reducedMotion } from './util.js';

const CALM_SIZE = [640, 400];
const LIVE_SIZE = [160, 100]; // coarse blocks
const FRAME_MS = 90;
const BURST_MS = 1100;
const BURST_EVERY_MS = 14000;

export function screenLevel(view, { powerLow = false } = {}) {
  if (!view || (view.phase !== 'playing' && view.phase !== 'final')) return 'calm';
  const chapter = view.phase === 'final' ? 6 : (view.chapter && view.chapter.number) || 1;
  if (powerLow || chapter >= 6) return 'lost';
  return chapter >= 5 ? 'slipping' : 'calm';
}

export function startNoise(canvas = document.getElementById('crt-noise')) {
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext('2d');
  let image = null;
  const resize = ([width, height]) => {
    canvas.width = width;
    canvas.height = height;
    image = ctx.createImageData(width, height);
  };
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
  resize(CALM_SIZE);
  paint();
  if (reducedMotion) return;

  let live = false;
  let last = 0;
  const loop = t => {
    if (t - last > FRAME_MS && !document.hidden) {
      last = t;
      const level = document.body.dataset.screen;
      const next = level === 'lost' || (level === 'slipping' && t % BURST_EVERY_MS < BURST_MS);
      if (next !== live) {
        live = next;
        document.body.classList.toggle('crt-live', live);
        resize(live ? LIVE_SIZE : CALM_SIZE);
        paint();
      } else if (live) paint();
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
