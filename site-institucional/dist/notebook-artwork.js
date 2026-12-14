import { labels } from './notebook-model.js';

function drawing(width, height, opaque = false) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext('2d', { alpha: !opaque });
}

function rectangle(ctx, color, x, y, w, h, radius) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = color;
  ctx.fill();
}

function wordmark(ctx, image, x, y, width) {
  // Coordinates of the opaque lettering in the studio's transparent master.
  ctx.drawImage(image, 80, 158, 2024, 428, x, y, width, (width * 428) / 2024);
}

export function markings(logo) {
  // Shared atlas: key glyphs, lid engraving, startup and desktop graphics.
  const ctx = drawing(2048, 2048);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  labels.forEach((name, index) => {
    ctx.font = (name.length === 1 ? '42px' : '29px') + ' Arial, sans-serif';
    ctx.fillText(name, (index % 16) * 128 + 64, Math.floor(index / 16) * 128 + 64);
  });
  wordmark(ctx, logo, 0, 768, 2048);
  ctx.font = '500 142px Arial,sans-serif';
  ctx.fillText('Windows', 1024, 1350);
  ctx.font = '40px Arial,sans-serif';
  ctx.fillText('Iniciando…', 1024, 1490);
  // A custom desktop for the scroll sequence.
  rectangle(ctx, '#171816', 16, 1572, 120, 120, 26);
  ctx.drawImage(logo, 79, 162, 404, 411, 36, 1592, 80, 81);
  ctx.fillStyle = 'white';
  ctx.font = '22px Arial,sans-serif';
  ctx.fillText('Prates Digital', 76, 1718);
  rectangle(ctx, 'rgba(5,18,39,.73)', 0, 1800, 1030, 144, 45);
  ctx.fillStyle = '#f1f5ff';
  ctx.font = '500 32px Arial,sans-serif';
  ctx.fillText('Windows', 120, 1872);
  ctx.fillStyle = '#c5def4';
  ctx.font = '30px Arial,sans-serif';
  ctx.fillText('Área de trabalho', 720, 1872);
  rectangle(ctx, '#90c9fc55', 227, 1835, 2, 74, 1);
  rectangle(ctx, '#edb146', 278, 1843, 70, 52, 8);
  rectangle(ctx, '#ffe089', 278, 1837, 33, 11, 5);
  rectangle(ctx, '#ffcd68', 278, 1851, 70, 43, 8);
  rectangle(ctx, '#7daae5', 391, 1836, 68, 68, 19);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(421, 1865, 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(431, 1876);
  ctx.lineTo(444, 1889);
  ctx.stroke();
  rectangle(ctx, '#131414', 503, 1836, 68, 68, 16);
  ctx.drawImage(logo, 79, 162, 404, 411, 514, 1847, 46, 46);
  for (let i = 0; i < 4; i++) rectangle(ctx, '#f8fbff', 896 + i * 12, 1883 - i * 7, 7, 10 + i * 7, 3);
  ctx.strokeStyle = '#fff';
  ctx.beginPath();
  ctx.roundRect(960, 1861, 40, 26, 5);
  ctx.stroke();
  rectangle(ctx, 'white', 964, 1865, 29, 18, 2);
  return ctx.canvas;
}

export function website(logo, photo, width) {
  // One static texture, sampled as the display comes towards the camera.
  const ctx = drawing(width, (width * 9) / 16, true);
  ctx.scale(width / 1920, width / 1920);
  ctx.fillStyle = '#111110';
  ctx.fillRect(0, 0, 1920, 1080);
  wordmark(ctx, logo, 100, 77, 207);
  ctx.font = '500 23px Arial,sans-serif';
  ctx.fillStyle = '#e9e6e2';
  ctx.fillText('Serviços         Planos         Sobre         Projetos', 1020, 108);
  rectangle(ctx, '#ff693a', 1560, 65, 250, 68, 1);
  ctx.fillStyle = '#111110';
  ctx.font = 'bold 21px Arial,sans-serif';
  ctx.fillText('Pedir orçamento   ↗', 1584, 106);
  ctx.fillStyle = '#353533';
  ctx.fillRect(100, 180, 1710, 1);
  ctx.fillStyle = '#ff693a';
  ctx.fillRect(100, 393, 35, 3);
  ctx.fillStyle = '#fff3df';
  ctx.font = 'bold 18px Arial,sans-serif';
  ctx.fillText('ESTÚDIO DIGITAL EM GUARULHOS', 155, 401);
  ctx.font = '600 116px Arial,sans-serif';
  ctx.letterSpacing = '-8px';
  ctx.fillText('Sites, marcas', 96, 565);
  ctx.fillText('e', 96, 687);
  ctx.fillStyle = '#ff693a';
  ctx.font = 'italic 134px Georgia,serif';
  ctx.fillText('automação.', 185, 687);
  ctx.letterSpacing = '0px';
  ctx.fillStyle = '#d7d2cc';
  ctx.font = '28px Arial,sans-serif';
  ctx.fillText('Criação de sites, identidade visual e atendimento', 102, 790);
  ctx.fillText('digital para sua empresa.', 102, 833);
  const side = Math.min(photo.naturalWidth, photo.naturalHeight);
  ctx.drawImage(
    photo,
    (photo.naturalWidth - side) / 2,
    (photo.naturalHeight - side) / 2,
    side,
    side,
    1040,
    232,
    770,
    770,
  );
  return ctx.canvas;
}
