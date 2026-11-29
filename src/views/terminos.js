import { html, mount } from '../utils/dom.js';
import { APP_NAME, BRAND_OWNER, LEGAL_CIUDAD, LEGAL_EMAIL } from '../config/constants.js';

export default function terminos({ outlet }) {
  document.title = `Términos y Condiciones · ${APP_NAME}`;
  mount(outlet, html`
    <div class="landing">
      <nav>
        <a class="logo" href="/" data-link style="text-decoration:none;color:inherit;">${APP_NAME}</a>
        <a class="btn btn-secondary btn-sm" href="/" data-link>Volver al inicio</a>
      </nav>

      <article style="max-width:740px;margin:2rem auto;padding:0 1rem;line-height:1.65;">
        <h1>Términos y Condiciones de Uso</h1>
        <p style="opacity:.75;font-size:.9rem;">Última actualización: noviembre de 2026 · Titular: ${BRAND_OWNER} (${LEGAL_CIUDAD})</p>

        <h3>1. Objeto y rol de la plataforma</h3>
        <p>${APP_NAME}, operado por ${BRAND_OWNER}, es una herramienta tecnológica de gestión de agendas y reservas online. La plataforma actúa exclusivamente como intermediario de software entre los comercios adheridos (barberías, peluquerías, centros de estética y afines) y sus clientes finales. ${BRAND_OWNER} no presta los servicios ofrecidos por cada comercio ni garantiza su calidad, puntualidad o ejecución.</p>

        <h3>2. Suscripción de comercios y suspensión por falta de pago</h3>
        <p>El acceso al panel de administración de cada comercio se rige por un abono mensual prepago acordado con ${BRAND_OWNER}. En caso de vencimiento del período abonado o falta de pago en término, la plataforma suspenderá automáticamente la recepción de nuevas reservas públicas hasta la regularización del saldo, sin que dicha suspensión genere derecho a reclamo o indemnización alguna.</p>

        <h3>3. Pagos, señas y cancelaciones entre cliente y comercio</h3>
        <p>${APP_NAME} no procesa pagos ni retiene dinero dentro de la aplicación. Cualquier seña, transferencia bancaria o enlace de pago externo (como Mercado Pago) solicitado por un comercio para confirmar un turno, así como sus políticas de reprogramación o reembolso, son acordados y gestionados exclusivamente entre el comercio y el cliente final.</p>

        <h3>4. Recordatorios y comunicaciones</h3>
        <p>Las notificaciones o recordatorios enviados mediante enlaces directos a WhatsApp son disparados manualmente por cada comercio bajo su propia línea telefónica y responsabilidad, cumpliendo las políticas de uso de dicha aplicación de mensajería.</p>

        <h3>5. Uso permitido y prohibiciones</h3>
        <p>Queda prohibido utilizar la plataforma para publicar contenido ilícito, suplantar identidad, realizar reservas falsas de forma automatizada (bots/scripts) o intentar vulnerar la seguridad e integridad de los datos alojados.</p>

        <h3>6. Disponibilidad y limitación de responsabilidad</h3>
        <p>El servicio se provee "tal cual está" (<em>as-is</em>). ${BRAND_OWNER} realiza esfuerzos razonables para mantener la continuidad operativa, pero no será responsable por interrupciones derivadas de fallas en proveedores de infraestructura en la nube, cortes de internet, inasistencia de clientes a turnos reservados ni pérdidas indirectas o lucro cesante de los comercios.</p>

        <h3>7. Legislación aplicable y jurisdicción</h3>
        <p>Estos términos se rigen por las leyes de la República Argentina. Ante cualquier controversia, las partes se someten a la jurisdicción de los tribunales ordinarios de la ciudad de ${LEGAL_CIUDAD}. Consultas legales: <a href="mailto:${LEGAL_EMAIL}">${LEGAL_EMAIL}</a>.</p>

        <hr style="margin:2rem 0;opacity:.2;" />
        <p style="font-size:.9rem;">Ver también: <a href="/privacidad" data-link>Política de Privacidad</a></p>
      </article>
    </div>`);
}