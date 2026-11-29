import { html, mount } from '../utils/dom.js';
import { APP_NAME } from '../config/constants.js';

export function noEncontrada({ outlet }) {
  document.title = `No encontrada · ${APP_NAME}`;
  mount(outlet, html`
    <main class="screen-msg">
      <h1>No encontramos esta página</h1>
      <p>Revisá que el link esté bien escrito o pedile uno nuevo al negocio.</p>
      <div class="acciones"><a class="btn btn-secondary" href="/" data-link>Ir al inicio</a></div>
    </main>`);
}

export function pantallaMensaje(outlet, { titulo, texto, acciones = '' }) {
  mount(outlet, html`
    <main class="screen-msg">
      <h1>${titulo}</h1>
      <p>${texto}</p>
      <div class="acciones">${acciones}</div>
    </main>`);
}
