import { html, mount } from '../utils/dom.js';
import { APP_NAME, BRAND_OWNER, LEGAL_CIUDAD, LEGAL_EMAIL } from '../config/constants.js';

export default function privacidad({ outlet }) {
  document.title = `Política de Privacidad · ${APP_NAME}`;
  mount(outlet, html`
    <div class="landing">
      <nav>
        <a class="logo" href="/" data-link style="text-decoration:none;color:inherit;">${APP_NAME}</a>
        <a class="btn btn-secondary btn-sm" href="/" data-link>Volver al inicio</a>
      </nav>

      <article style="max-width:740px;margin:2rem auto;padding:0 1rem;line-height:1.65;">
        <h1>Política de Privacidad</h1>
        <p style="opacity:.75;font-size:.9rem;">Última actualización: noviembre de 2026 · Titular: ${BRAND_OWNER} (${LEGAL_CIUDAD})</p>

        <h3>1. Responsabilidad sobre los datos (Ley 25.326)</h3>
        <p>De conformidad con la Ley N.º 25.326 de Protección de Datos Personales de la República Argentina, se distingue entre dos categorías de información:</p>
        <ul>
          <li><strong>Datos de los Comercios adheridos:</strong> Nombre del local, rubro, dirección, teléfono de contacto, correo electrónico de acceso y configuración de horarios. ${BRAND_OWNER} es responsable del tratamiento de estos datos para operar la cuenta y brindar soporte técnico.</li>
          <li><strong>Datos de los Clientes que reservan turnos:</strong> Nombre y número de teléfono ingresados al solicitar un turno. Cada comercio adherido es el titular y responsable exclusivo de los datos personales de sus propios clientes; ${BRAND_OWNER} actúa únicamente como proveedor tecnológico encargado de su almacenamiento seguro.</li>
        </ul>

        <h3>2. Finalidad del tratamiento</h3>
        <p>Los datos recolectados se utilizan únicamente para: (a) registrar y administrar los turnos solicitados; (b) bloquear disponibilidad horaria sin exponer datos personales al público; (c) permitir al comercio enviar recordatorios de turno por WhatsApp; y (d) gestionar el soporte y estado de suscripción del comercio.</p>

        <h3>3. No comercialización de datos</h3>
        <p>${BRAND_OWNER} <strong>no vende, alquila ni cede</strong> bases de datos personales a terceros bajo ninguna circunstancia ni utiliza los teléfonos cargados para campañas publicitarias propias.</p>

        <h3>4. Almacenamiento y medidas de seguridad</h3>
        <p>La información se aloja en infraestructura segura en la nube (Google Firebase y Cloudflare) con reglas de acceso estricto: los datos de contacto de cada reserva solo pueden ser visualizados por el comercio titular del turno correspondiente.</p>

        <h3>5. Derechos de acceso, rectificación y supresión</h3>
        <p>El titular de los datos personales tiene derecho a solicitar el acceso, rectificación, actualización o eliminación gratuita de su información conforme al art. 14 de la Ley 25.326. Los clientes finales pueden solicitar la baja directamente ante el comercio donde realizaron la reserva o escribiendo a <a href="mailto:${LEGAL_EMAIL}">${LEGAL_EMAIL}</a>.</p>

        <hr style="margin:2rem 0;opacity:.2;" />
        <p style="font-size:.9rem;">Ver también: <a href="/terminos" data-link>Términos y Condiciones</a></p>
      </article>
    </div>`);
}