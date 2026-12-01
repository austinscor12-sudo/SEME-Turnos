import { html, mount, delegar, $, copiar, si } from '../../utils/dom.js';
import { actualizarNegocio } from '../../services/negocios.js';
import { logout } from '../../services/auth.js';
import { refrescarSesion } from '../../core/session.js';
import { navigate, recargar } from '../../core/router.js';
import { fechaLarga, hoyISO } from '../../utils/fechas.js';
import { validarColor } from '../../utils/validators.js';
import { mensajeError } from '../../utils/errores.js';
import { COLOR_DEFAULT } from '../../config/constants.js';
import { icono } from '../../components/icons.js';
import { toast } from '../../components/toast.js';
import { descargarQR } from '../../utils/qr.js';

const COLORES = ['#136f63', '#1d4ed8', '#7c3aed', '#be185d', '#c2410c', '#15803d', '#0f172a', '#a16207'];

export default function ajustes({ el, negocio }) {
  const link = `${location.origin}/${negocio.id}`;
  let cerrados = [...negocio.diasCerrados].sort();

  function pintar() {
    const c = negocio.config;
    const previo = $('#form') ? Object.fromEntries(new FormData($('#form')).entries()) : null;
    mount(el, html`
      <div class="page-head"><div><h1>Ajustes</h1><p>Datos del negocio y reglas de reserva.</p></div></div>
      <form id="form" novalidate>
        <section class="bloque"><h2>Tu negocio</h2>
          <div class="field"><label for="nombre">Nombre</label><input class="input" id="nombre" name="nombre" maxlength="60" value="${negocio.nombre}" /></div>
          <div class="field"><label for="descripcion">Descripción corta</label><textarea class="textarea" id="descripcion" name="descripcion" maxlength="200" placeholder="Cortes, barba y color en el centro de Corrientes.">${negocio.descripcion || ''}</textarea></div>
          <div class="row">
            <div class="field"><label for="whatsapp">WhatsApp del negocio</label><input class="input" id="whatsapp" name="whatsapp" type="tel" inputmode="tel" maxlength="25" value="${negocio.whatsapp || ''}" /><span class="hint">Sin 0 ni 15. Ej: 3794 123456</span></div>
            <div class="field"><label for="direccion">Dirección</label><input class="input" id="direccion" name="direccion" maxlength="120" value="${negocio.direccion || ''}" /></div>
          </div>
          <div class="field"><span class="label">Color de tu página</span>
            <div class="swatches">
              ${COLORES.map((col) => html`<button class="swatch" type="button" data-action="color" data-color="${col}" style="background:${col}" aria-label="Color ${col}"></button>`)}
              <input type="color" id="color" name="colorPrimario" value="${negocio.colorPrimario}" aria-label="Elegir otro color" />
            </div></div>
        </section>

        <section class="bloque"><h2>Reglas de reserva</h2>
          <div class="row row-3">
            <div class="field"><label for="intervaloMin">Bloque de horarios</label>
              <select class="select" id="intervaloMin" name="intervaloMin">${[15, 30, 60].map((m) => html`<option value="${m}" ${si(c.intervaloMin === m, 'selected')}>${m} minutos</option>`)}</select></div>
            <div class="field"><label for="anticipacionHoras">Anticipación mínima</label>
              <select class="select" id="anticipacionHoras" name="anticipacionHoras">${[0, 1, 2, 4, 8, 24].map((h) => html`<option value="${h}" ${si(c.anticipacionHoras === h, 'selected')}>${h === 0 ? 'Sin mínimo' : `${h} ${h === 1 ? 'hora' : 'horas'}`}</option>`)}</select></div>
            <div class="field"><label for="diasMaxAnticipacion">Reservas hasta</label>
              <select class="select" id="diasMaxAnticipacion" name="diasMaxAnticipacion">${[7, 14, 30, 60].map((d) => html`<option value="${d}" ${si(c.diasMaxAnticipacion === d, 'selected')}>${d} días adelante</option>`)}</select></div>
          </div>
          <p class="hint">Si cambiás el bloque de horarios, hacelo cuando no tengas turnos futuros cargados para evitar solapamientos.</p>
        </section>

        <section class="bloque"><h2>Días cerrados</h2>
          <p class="muted" style="margin-bottom:10px">Feriados, vacaciones o cualquier día en que no atendés. Nadie puede reservar esas fechas.</p>
          <div class="toolbar" style="margin-bottom:0"><input class="input" type="date" id="nuevo-cerrado" min="${hoyISO()}" style="width:auto" /><button class="btn btn-secondary" type="button" data-action="cerrar-dia">${icono('plus', 16)}Agregar</button></div>
          <div class="cerrados">${cerrados.length ? cerrados.map((d) => html`<span class="chip">${fechaLarga(d)}<button type="button" data-action="abrir-dia" data-fecha="${d}" aria-label="Quitar ${d}">&times;</button></span>`) : html`<span class="muted small">No hay días cerrados.</span>`}</div>
        </section>

        <p class="form-error" id="error" role="alert" style="padding:0 0 12px"></p>
        <button class="btn btn-primary" type="submit" id="guardar">Guardar cambios</button>
      </form>

      <section class="bloque" style="margin-top:24px"><h2>Tu link de reservas y QR</h2>
        <div class="link-box"><code>${link}</code>
          <button class="btn btn-secondary btn-sm" type="button" data-action="copiar">${icono('copy', 16)}Copiar</button>
          <button class="btn btn-secondary btn-sm" type="button" data-action="qr">Descargar QR</button>
        </div></section>

      <section class="bloque"><h2>Cuenta y página</h2>
        <p class="muted" style="margin-bottom:12px">Abrí tu página pública como la ven tus clientes o cerrá sesión en este dispositivo.</p>
        <div class="link-box">
          <a class="btn btn-secondary" href="/${negocio.id}" target="_blank" rel="noopener">${icono('external', 16)}Ver mi página</a>
          <button class="btn btn-ghost" type="button" data-action="salir">${icono('logout', 16)}Cerrar sesión</button>
        </div></section>`);

    // Repintar reconstruye el formulario: conservamos lo que ya se tipeó.
    if (previo) {
      const f = $('#form');
      Object.entries(previo).forEach(([k, v]) => { if (f.elements[k]) f.elements[k].value = v; });
    }
  }

  pintar();

  const off = delegar(el, 'click', async (accion, t) => {
    if (accion === 'color') { $('#color').value = t.dataset.color; }
    if (accion === 'copiar') toast((await copiar(link)) ? 'Link copiado' : 'No se pudo copiar');
    if (accion === 'qr') {
      try {
        await descargarQR({ negocio, url: link });
        toast('QR descargado listo para imprimir', 'ok');
      } catch (err) {
        toast(mensajeError(err), 'error');
      }
    }
    if (accion === 'cerrar-dia') {
      const v = $('#nuevo-cerrado').value;
      if (v && !cerrados.includes(v)) { cerrados = [...cerrados, v].sort(); pintar(); }
    }
    if (accion === 'abrir-dia') { cerrados = cerrados.filter((d) => d !== t.dataset.fecha); pintar(); }
    if (accion === 'salir') {
      await logout();
      await refrescarSesion();
      navigate('/login', { replace: true });
    }
  });

  const onSubmit = async (e) => {
    if (e.target.id !== 'form') return;
    e.preventDefault();
    const f = e.target.elements;
    const err = $('#error');
    err.textContent = '';
    const nombre = f.nombre.value.trim();
    if (nombre.length < 2) { err.textContent = 'Ingresá el nombre del negocio'; return; }
    if (!validarColor(f.colorPrimario.value)) { err.textContent = 'Color inválido'; return; }
    const btn = $('#guardar');
    btn.disabled = true;
    try {
      await actualizarNegocio(negocio.id, {
        nombre,
        descripcion: f.descripcion.value.trim(),
        whatsapp: f.whatsapp.value.trim(),
        direccion: f.direccion.value.trim(),
        colorPrimario: f.colorPrimario.value || COLOR_DEFAULT,
        config: {
          intervaloMin: Number(f.intervaloMin.value),
          anticipacionHoras: Number(f.anticipacionHoras.value),
          diasMaxAnticipacion: Number(f.diasMaxAnticipacion.value),
        },
        diasCerrados: cerrados,
      });
      toast('Cambios guardados');
      recargar();
    } catch (er) {
      err.textContent = mensajeError(er);
      btn.disabled = false;
    }
  };
  el.addEventListener('submit', onSubmit);

  return () => { off(); el.removeEventListener('submit', onSubmit); };
}