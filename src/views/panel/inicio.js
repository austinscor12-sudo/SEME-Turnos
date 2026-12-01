import { html, mount, delegar, copiar } from '../../utils/dom.js';
import { observarTurnosDia } from '../../services/turnos.js';
import { fechaCompleta, fechaLarga, hoyISO, minAHora, minutosAhora } from '../../utils/fechas.js';
import { moneda } from '../../utils/format.js';
import { waLink } from '../../utils/whatsapp.js';
import { ADMIN_WHATSAPP, LINK_PAGO } from '../../config/constants.js';
import { icono } from '../../components/icons.js';
import { toast } from '../../components/toast.js';
import { mensajeError } from '../../utils/errores.js';
import { esAppInstalada, instalarApp, onCambioPWA } from '../../utils/pwa.js';
import { descargarQR } from '../../utils/qr.js';

export default function inicio({ el, negocio, sub }) {
  const hoy = hoyISO();
  const link = `${location.origin}/${negocio.id}`;
  let turnos = [];

  function pintar() {
    const vigentes = turnos.filter((t) => t.estado !== 'cancelado');
    const ahora = minutosAhora();
    const proximos = vigentes.filter((t) => t.estado === 'confirmado' && t.finMin > ahora).slice(0, 5);
    const facturacion = vigentes.filter((t) => t.estado !== 'ausente').reduce((a, t) => a + (t.precio || 0), 0);
    const ausentes = turnos.filter((t) => t.estado === 'ausente').length;

    mount(el, html`
      <div class="page-head">
        <div><h1>Hoy</h1><p>${fechaLarga(hoy)}</p></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          ${!esAppInstalada() ? html`<button class="btn btn-secondary" type="button" data-action="instalar">Instalar app</button>` : ''}
          <a class="btn btn-primary" href="/panel/agenda" data-link>${icono('calendar')}Ir a la agenda</a>
        </div>
      </div>

      ${sub.estado === 'por-vencer' ? html`<div class="bloque bloque-aviso">
        <h2>Tu suscripción vence ${sub.dias <= 0 ? 'hoy' : `en ${sub.dias} ${sub.dias === 1 ? 'día' : 'días'}`}</h2>
        <p style="margin-bottom:12px">Vence el ${fechaCompleta(sub.vence)}. Renovala para que tus clientes sigan reservando sin cortes.</p>
        <div class="link-box">
          ${LINK_PAGO ? html`<a class="btn btn-primary btn-sm" href="${LINK_PAGO}" target="_blank" rel="noopener">Pagar suscripción</a>` : ''}
          ${ADMIN_WHATSAPP ? html`<a class="btn btn-secondary btn-sm" href="${waLink(ADMIN_WHATSAPP, `Hola! Quiero renovar la suscripción de ${negocio.nombre}.`)}" target="_blank" rel="noopener">Avisar el pago</a>` : ''}
        </div></div>` : ''}

      <div class="kpis">
        <div class="kpi"><span class="v">${vigentes.length}</span><span class="l">Turnos de hoy</span></div>
        <div class="kpi"><span class="v">${proximos.length}</span><span class="l">Por atender</span></div>
        <div class="kpi"><span class="v">${moneda(facturacion)}</span><span class="l">Facturación estimada</span></div>
        <div class="kpi"><span class="v">${ausentes}</span><span class="l">No vinieron</span></div>
      </div>

      <section class="bloque"><h2>Próximos turnos</h2>
        ${proximos.length
          ? html`<div class="lista">${proximos.map((t) => html`<div class="item fila-centro">
              <div class="hora-col">${minAHora(t.inicioMin)}<small>${minAHora(t.finMin)}</small></div>
              <div class="cuerpo"><strong>${t.clienteNombre}</strong><span class="muted small">${t.servicioNombre} · ${t.profesionalNombre}</span></div></div>`)}</div>`
          : html`<p class="muted">No quedan turnos por atender hoy.</p>`}
      </section>

      <section class="bloque"><h2>Tu link de reservas y QR</h2>
        <p class="muted" style="margin-bottom:12px">Ponelo en tu bio de Instagram, en el estado de WhatsApp o descargá el QR permanente para imprimir en el local.</p>
        <div class="link-box"><code>${link}</code>
          <button class="btn btn-secondary btn-sm" type="button" data-action="copiar">${icono('copy', 16)}Copiar</button>
          <a class="btn btn-secondary btn-sm" href="https://wa.me/?text=${encodeURIComponent(`Reservá tu turno en ${negocio.nombre}: ${link}`)}" target="_blank" rel="noopener">${icono('phone', 16)}Compartir</a>
          <button class="btn btn-secondary btn-sm" type="button" data-action="qr">Descargar QR</button>
        </div></section>

      <p class="muted small">Suscripción activa hasta el ${fechaCompleta(sub.vence)}.</p>`);
  }

  pintar();
  const unsub = observarTurnosDia(negocio.id, hoy, (t) => { turnos = t; pintar(); }, (e) => toast(mensajeError(e), 'error'));
  const offPwa = onCambioPWA(pintar);
  const off = delegar(el, 'click', async (a) => {
    if (a === 'copiar') toast((await copiar(link)) ? 'Link copiado' : 'No se pudo copiar', 'ok');
    if (a === 'qr') {
      try {
        await descargarQR({ negocio, url: link });
        toast('QR descargado listo para imprimir', 'ok');
      } catch (err) {
        toast(mensajeError(err), 'error');
      }
    }
    if (a === 'instalar') {
      const res = await instalarApp();
      if (res === 'aceptada') toast('App instalada en tu pantalla de inicio', 'ok');
      else if (res === 'ios') toast('En iPhone: tocá Compartir (↑) y elegí "Agregar a inicio"', 'ok');
      else if (res === 'manual') toast('Abrí el menú del navegador (⋮) y tocá "Instalar aplicación"', 'ok');
    }
  });
  return () => { unsub(); off(); offPwa(); };
}