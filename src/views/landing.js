import { html, mount } from '../utils/dom.js';
import { APP_NAME, BRAND_OWNER, ADMIN_WHATSAPP } from '../config/constants.js';
import { waLink } from '../utils/whatsapp.js';

export default function landing({ outlet }) {
  document.title = `${APP_NAME} · Agenda online para tu negocio`;
  mount(outlet, html`
    <div class="landing">
      <nav>
        <span class="logo">${APP_NAME}</span>
        <a class="btn btn-secondary btn-sm" href="/login" data-link>Ingresar</a>
      </nav>
      <section class="hero">
        <h1>Tus clientes reservan solos. Vos seguís cortando.</h1>
        <p>Una agenda online para barberías, peluquerías y centros de estética. Cada cliente elige servicio, profesional y horario desde su celular, sin escribirte por WhatsApp.</p>
        ${ADMIN_WHATSAPP
          ? html`<div><a class="btn btn-primary" href="${waLink(ADMIN_WHATSAPP, `Hola! Quiero probar ${APP_NAME} en mi negocio.`)}" target="_blank" rel="noopener">Quiero probarlo</a></div>`
          : ''}
      </section>
      <section class="puntos">
        <div><h3>Sin turnos pisados</h3><p>Cada horario se reserva una sola vez. Si alguien lo toma antes, el sistema avisa al instante.</p></div>
        <div><h3>Un link para tu negocio</h3><p>Lo ponés en Instagram o en WhatsApp y tus clientes reservan a cualquier hora.</p></div>
        <div><h3>Recordatorios en un toque</h3><p>Desde tu panel abrís WhatsApp con el mensaje armado y reducís los faltazos.</p></div>
      </section>
      <footer style="margin-top:3rem;padding:1.5rem 1rem;border-top:1px solid rgba(0,0,0,.08);text-align:center;font-size:.85rem;opacity:.8;">
        <span>${APP_NAME} · Un desarrollo de ${BRAND_OWNER}</span>
        <span style="margin:0 .5rem;">·</span>
        <a href="/terminos" data-link>Términos de Uso</a>
        <span style="margin:0 .5rem;">·</span>
        <a href="/privacidad" data-link>Política de Privacidad</a>
      </footer>
    </div>`);
}