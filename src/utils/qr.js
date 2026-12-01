import QRCode from 'qrcode';
import { APP_NAME, COLOR_DEFAULT } from '../config/constants.js';

function rectRedondeado(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function dibujarTextoAjustado(ctx, texto, x, y, maxWidth, lineHeight) {
  const palabras = texto.split(' ');
  const lineas = [];
  let actual = '';

  for (const p of palabras) {
    const prueba = actual ? `${actual} ${p}` : p;
    if (ctx.measureText(prueba).width > maxWidth && actual) {
      lineas.push(actual);
      actual = p;
    } else {
      actual = prueba;
    }
  }
  if (actual) lineas.push(actual);

  lineas.slice(0, 2).forEach((linea, i) => {
    ctx.fillText(linea, x, y + i * lineHeight);
  });
  return lineas.slice(0, 2).length;
}

export async function descargarQR({ negocio, url }) {
  const color = negocio.colorPrimario || COLOR_DEFAULT;
  const qrCanvas = document.createElement('canvas');
  await QRCode.toCanvas(qrCanvas, url, {
    width: 440,
    margin: 1,
    errorCorrectionLevel: 'M',
    color: { dark: '#0f172a', light: '#ffffff' },
  });

  const W = 720;
  const H = 920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Fondo blanco limpio
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);

  // Franja superior con el color del negocio
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, W, 24);

  // Nombre del negocio
  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'center';
  ctx.font = '700 44px system-ui, -apple-system, Segoe UI, sans-serif';
  const cantLineas = dibujarTextoAjustado(ctx, negocio.nombre, W / 2, 108, W - 96, 52);

  // Subtítulo
  const subY = cantLineas > 1 ? 205 : 162;
  ctx.fillStyle = '#475569';
  ctx.font = '500 26px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText('Escaneá el QR y reservá tu turno online', W / 2, subY);

  // Marco del QR
  const boxSize = 500;
  const boxX = (W - boxSize) / 2;
  const boxY = subY + 46;
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 4;
  rectRedondeado(ctx, boxX, boxY, boxSize, boxSize, 32);
  ctx.stroke();

  ctx.drawImage(qrCanvas, boxX + 30, boxY + 30, 440, 440);

  // Pastilla con el link fijo
  const linkCorto = url.replace(/^https?:\/\//, '');
  const pillY = boxY + boxSize + 36;
  ctx.fillStyle = '#f1f5f9';
  rectRedondeado(ctx, 70, pillY, W - 140, 58, 16);
  ctx.fill();

  ctx.fillStyle = color;
  ctx.font = '700 24px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText(linkCorto, W / 2, pillY + 38);

  // Pie
  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 20px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText(`Turnos 24/7 · ${APP_NAME}`, W / 2, H - 36);

  const dataUrl = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = `qr-${negocio.id}.png`;
  document.body.append(a);
  a.click();
  a.remove();
}