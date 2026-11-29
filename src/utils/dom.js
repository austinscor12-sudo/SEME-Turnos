// Mini motor de plantillas: todo lo interpolado se escapa salvo que sea `raw()`.
// Evita XSS con nombres de clientes, servicios, etc.

const MAPA = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => MAPA[c]);

class Seguro {
  constructor(s) { this.s = s; }
  toString() { return this.s; }
}

export const raw = (s) => new Seguro(String(s));
export const si = (cond, texto) => (cond ? raw(texto) : '');

function valor(v) {
  if (v instanceof Seguro) return v.s;
  if (Array.isArray(v)) return v.map(valor).join('');
  if (v === false || v === null || v === undefined) return '';
  return esc(v);
}

export function html(strings, ...values) {
  let out = '';
  for (let i = 0; i < strings.length; i++) {
    out += strings[i];
    if (i < values.length) out += valor(values[i]);
  }
  return new Seguro(out);
}

export const mount = (el, tpl) => { el.innerHTML = String(tpl); };
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

// Delegación de eventos por [data-action]. Devuelve la función para desuscribir.
export function delegar(root, tipo, handler) {
  const fn = (e) => {
    const t = e.target.closest('[data-action]');
    if (!t || !root.contains(t)) return;
    handler(t.dataset.action, t, e);
  };
  root.addEventListener(tipo, fn);
  return () => root.removeEventListener(tipo, fn);
}

export const loader = html`<div class="loader" role="status" aria-label="Cargando"><span></span></div>`;

export async function copiar(texto) {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = texto;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.append(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}
