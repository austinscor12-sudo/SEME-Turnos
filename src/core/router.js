// Router por History API (URLs limpias: /perez, /panel/agenda).
// Cada handler puede devolver una función de limpieza (listeners, onSnapshot).

const tabla = [];
let outlet = null;
let noEncontrada = null;
let limpieza = null;
let ticket = 0;

function compilar(patron) {
  const claves = [];
  const rx = patron
    .replace(/\/:([A-Za-z]+)/g, (_, k) => {
      claves.push(k);
      return '/([^/]+)';
    })
    .replace(/\/\*$/, '(?:/.*)?');
  return { rx: new RegExp(`^${rx}/?$`), claves };
}

export function route(patron, handler, guard = null) {
  tabla.push({ ...compilar(patron), handler, guard });
}

export function navigate(ruta, { replace = false } = {}) {
  history[replace ? 'replaceState' : 'pushState'](null, '', ruta);
  return render();
}

export const recargar = () => render();

export async function render() {
  const mio = ++ticket;
  const path = location.pathname.replace(/\/+$/, '') || '/';

  if (limpieza) {
    try { limpieza(); } catch { /* noop */ }
    limpieza = null;
  }

  for (const r of tabla) {
    const m = r.rx.exec(path);
    if (!m) continue;

    const params = {};
    r.claves.forEach((k, i) => { params[k] = decodeURIComponent(m[i + 1]); });

    if (r.guard) {
      const destino = await r.guard({ params, path });
      if (mio !== ticket) return;
      if (destino) { navigate(destino, { replace: true }); return; }
    }

    const resultado = await r.handler({ params, outlet, path });
    if (mio !== ticket) {
      if (typeof resultado === 'function') resultado();
      return;
    }
    limpieza = typeof resultado === 'function' ? resultado : null;
    return;
  }

  noEncontrada?.({ outlet, path });
}

export function startRouter(el, notFound) {
  outlet = el;
  noEncontrada = notFound;

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-link]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    navigate(a.getAttribute('href'));
    window.scrollTo(0, 0);
  });
  window.addEventListener('popstate', render);
  return render();
}
