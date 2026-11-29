import { SLUGS_RESERVADOS } from '../config/constants.js';
import { soloDigitos } from './format.js';

export const validarNombre = (v) => {
  const t = String(v || '').trim();
  if (t.length < 2) return 'Ingresá tu nombre';
  if (t.length > 80) return 'El nombre es demasiado largo';
  return '';
};

export const validarTelefono = (v) => {
  const n = soloDigitos(v).length;
  if (n < 8) return 'Ingresá un teléfono válido (con característica)';
  if (n > 15) return 'El teléfono es demasiado largo';
  return '';
};

export const validarEmail = (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || '').trim()) ? '' : 'Email inválido');

export const validarSlug = (v) => {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(v) || v.length < 3 || v.length > 40) {
    return 'El link usa minúsculas, números y guiones (3 a 40 caracteres)';
  }
  if (SLUGS_RESERVADOS.includes(v)) return 'Ese link está reservado por el sistema';
  return '';
};

export const validarColor = (v) => /^#[0-9a-fA-F]{6}$/.test(v || '');
