import { soloDigitos } from './format.js';

// Celulares de Argentina: 549 + característica + número (sin 0 ni 15).
export function normalizarTelefono(raw) {
  let d = soloDigitos(raw).replace(/^0+/, '');
  if (!d) return '';
  if (d.startsWith('549')) return d;
  if (d.startsWith('54')) return `549${d.slice(2)}`;
  return `549${d}`;
}

export const waLink = (tel, texto = '') => {
  const n = normalizarTelefono(tel);
  return `https://wa.me/${n}${texto ? `?text=${encodeURIComponent(texto)}` : ''}`;
};
