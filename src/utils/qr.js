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

function cargarImg(src) {
  return new Promise((resolve) => {
    if (!src) { resolve(null); return; }
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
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
  const [qrCanvas, logoImg] = await Promise.all([
    (async () => {
      const c = document.createElement('canvas');
      await QRCode.toCanvas(c, url, {
        width: 420,
        margin: 1,
        errorCorrectionLevel: 'M',
        color: { dark: '#0f172a', light: '#ffffff' },
      });
      return c;
    })(),
    cargarImg(negocio.logoUrl),
  ]);

  const W = 720;
  const H = logoImg ? 980 : 920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = color;
  ctx.fillRect(0, 0, W, 24);

  let cursorY = 96;
  if (logoImg) {
    const logoSize = 96;
    const lx = (W - logoSize) / 2;
    const ly = 48;
    ctx.save();
    rectRedondeado(ctx, lx, ly, logoSize, logoSize, 24);
    ctx.clip();
    ctx.drawImage(logoImg, lx, ly, logoSize, logoSize);
    ctx.restore();
    cursorY = 192;
  }

  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'center';
  ctx.font = '700 42px system-ui, -apple-system, Segoe UI, sans-serif';
  const cantLineas = dibujarTextoAjustado(ctx, negocio.nombre, W / 2, cursorY, W - 96, 50);

  const subY = cursorY + (cantLineas > 1 ? 94 : 48);
  ctx.fillStyle = '#475569';
  ctx.font = '500 25px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText('Escaneá el QR y reservá tu turno online', W / 2, subY);

  const boxSize = 480;
  const boxX = (W - boxSize) / 2;
  const boxY = subY + 42;
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 4;
  rectRedondeado(ctx, boxX, boxY, boxSize, boxSize, 32);
  ctx.stroke();

  ctx.drawImage(qrCanvas, boxX + 30, boxY + 30, 420, 420);

  const linkCorto = url.replace(/^https?:\/\//, '');
  const pillY = boxY + boxSize + 34;
  ctx.fillStyle = '#f1f5f9';
  rectRedondeado(ctx, 70, pillY, W - 140, 56, 16);
  ctx.fill();

  ctx.fillStyle = color;
  ctx.font = '700 23px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText(linkCorto, W / 2, pillY + 36);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 20px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText(`Turnos 24/7 · ${APP_NAME}`, W / 2, H - 32);

  const a = document.createElement('a');
  a.href = canvas.toDataURL('image/png');
  a.download = `qr-${negocio.id}.png`;
  document.body.append(a);
  a.click();
  a.remove();
}