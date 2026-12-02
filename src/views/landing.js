import { html, mount } from '../utils/dom.js';
import { APP_NAME, BRAND_OWNER, ADMIN_WHATSAPP, MODO_NAVIDAD } from '../config/constants.js';
import { waLink } from '../utils/whatsapp.js';

const RUBROS_DESTACADOS = [
  'Estética y uñas', 'Barberías', 'Peluquerías', 'Consultorios', 'Peluquería canina', 'Canchas y turnos por hora',
];

export default function landing({ outlet }) {
  document.title = `${APP_NAME} · Agenda online para tu negocio`;
  mount(outlet, html`
    <div class="landing">
      ${MODO_NAVIDAD ? html`
        <div class="snow-layer" aria-hidden="true">
          <span>❄</span><span>✦</span><span>❄</span><span>✦</span><span>❄</span><span>✦</span><span>❄</span><span>✦</span>
        </div>` : ''}
      <nav>
        <span class="logo">
          ${APP_NAME}
          ${MODO_NAVIDAD ? html`<span class="xmas-tag">🎄 Diciembre</span>` : ''}
        </span>
        <a class="btn btn-secondary btn-sm" href="/login" data-link>Ingresar</a>
      </nav>
      <section class="hero">
        ${MODO_NAVIDAD ? html`<div class="xmas-banner">✨ Especial Fiestas: organizá la agenda de diciembre sin perder turnos por mensaje.</div>` : ''}
        <h1>Tus clientes reservan solos. Vos seguís trabajando.</h1>
        <p>Una agenda online con link propio y QR permanente para estéticas, barberías, peluquerías, consultorios, peluquería canina, canchas o cualquier rubro con turno previo.</p>
        <div class="rubros-pills">
          ${RUBROS_DESTACADOS.map((r) => html`<span class="chip">${r}</span>`)}
        </div>
        ${ADMIN_WHATSAPP
          ? html`<div><a class="btn btn-primary" href="${waLink(ADMIN_WHATSAPP, `Hola! Quiero probar ${APP_NAME} en mi negocio.`)}" target="_blank" rel="noopener">Quiero probarlo</a></div>`
          : ''}
      </section>
      <section class="puntos">
        <div><h3>Link propio + QR permanente</h3><p>Lo ponés en Instagram, WhatsApp o lo pegás impreso en tu local. No vence nunca aunque edites precios u horarios.</p></div>
        <div><h3>Sin turnos pisados</h3><p>Cada horario disponible se bloquea al instante cuando alguien reserva desde su celular sin bajar ninguna app.</p></div>
        <div><h3>Tu negocio en una app</h3><p>Instalás el panel en tu celular o compu para ver turnos, cargar reservas manuales, bloquear feriados y mandar WhatsApp.</p></div>
      </section>
      <footer style="margin-top:2rem;padding:1.5rem 1rem;border-top:1px solid rgba(0,0,0,.08);text-align:center;font-size:.85rem;opacity:.8;">
        <span>${APP_NAME} · Un desarrollo de ${BRAND_OWNER}</span>
        <span style="margin:0 .5rem;">·</span>
        <a href="/terminos" data-link>Términos de Uso</a>
        <span style="margin:0 .5rem;">·</span>
        <a href="/privacidad" data-link>Política de Privacidad</a>
      </footer>
    </div>`);
}