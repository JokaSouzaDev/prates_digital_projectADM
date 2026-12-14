import { labels } from './notebook-model.js';

// Keyboard lettering and the monochrome lid inlay share a single texture.
export function markings(emblem) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 2048;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  labels.forEach((name, index) => {
    ctx.font = (name.length === 1 ? '42px' : '29px') + ' Arial, sans-serif';
    ctx.fillText(name, (index % 16) * 128 + 64, Math.floor(index / 16) * 128 + 64);
  });
  ctx.drawImage(emblem, 0, 800, 1200, 1200);
  return canvas;
}
