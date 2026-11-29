import { esc, html } from '../utils/dom.js';

// Modal con <dialog> nativo. `onSubmit(form)` puede lanzar un Error (se muestra en el modal)
// o devolver false para dejarlo abierto. El promise resuelve con el resultado o null si se cancela.
export function openModal({ title, content, submitLabel = 'Guardar', danger = false, hideCancel = false, wide = false, onSubmit, onMount }) {
  return new Promise((resolve) => {
    const dlg = document.createElement('dialog');
    dlg.className = `modal${wide ? ' modal-wide' : ''}`;
    dlg.innerHTML = `
      <form class="modal-form" novalidate>
        <header class="modal-head">
          <h2>${esc(title)}</h2>
          <button type="button" class="icon-btn" data-close aria-label="Cerrar">&times;</button>
        </header>
        <div class="modal-body">${content}</div>
        <p class="form-error" data-error role="alert"></p>
        <footer class="modal-foot">
          ${hideCancel ? '' : '<button type="button" class="btn btn-ghost" data-close>Cancelar</button>'}
          <button type="submit" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-submit>${esc(submitLabel)}</button>
        </footer>
      </form>`;
    document.body.append(dlg);
    dlg.showModal();

    const form = dlg.querySelector('form');
    const errBox = dlg.querySelector('[data-error]');
    const btn = dlg.querySelector('[data-submit]');
    const cerrar = (v) => { dlg.close(); dlg.remove(); resolve(v); };

    dlg.addEventListener('cancel', (e) => { e.preventDefault(); cerrar(null); });
    dlg.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => cerrar(null)));
    dlg.addEventListener('click', (e) => { if (e.target === dlg) cerrar(null); });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      errBox.textContent = '';
      btn.disabled = true;
      try {
        const res = onSubmit ? await onSubmit(form) : true;
        if (res !== false) cerrar(res ?? true);
      } catch (err) {
        errBox.textContent = err.message || 'Algo salió mal. Probá de nuevo.';
      } finally {
        btn.disabled = false;
      }
    });

    onMount?.(dlg, form);
    form.querySelector('input:not([type=hidden]), select, textarea')?.focus();
  });
}

export async function confirmar({ titulo, mensaje, accion = 'Confirmar', peligro = false }) {
  const r = await openModal({
    title: titulo,
    content: html`<p class="modal-text">${mensaje}</p>`,
    submitLabel: accion,
    danger: peligro,
    onSubmit: () => true,
  });
  return r === true;
}
