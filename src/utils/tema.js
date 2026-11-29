import { colorContraste } from './format.js';
import { COLOR_DEFAULT } from '../config/constants.js';

// Aplica el color del negocio a toda la interfaz. Devuelve una función para restaurar.
export function aplicarTema(color = COLOR_DEFAULT, titulo) {
  const root = document.documentElement;
  const tituloAnterior = document.title;
  root.style.setProperty('--accent', color);
  root.style.setProperty('--accent-ink', colorContraste(color));
  if (titulo) document.title = titulo;
  return () => {
    root.style.removeProperty('--accent');
    root.style.removeProperty('--accent-ink');
    document.title = tituloAnterior;
  };
}
