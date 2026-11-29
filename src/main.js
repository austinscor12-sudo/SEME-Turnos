import './styles/base.css';
import './styles/components.css';
import './styles/cliente.css';
import './styles/panel.css';

import { initSession, getSession } from './core/session.js';
import { route, startRouter } from './core/router.js';
import { loader, mount } from './utils/dom.js';
import { iniciarPWA } from './utils/pwa.js';

import landing from './views/landing.js';
import loginView from './views/login.js';
import terminosView from './views/terminos.js';
import privacidadView from './views/privacidad.js';
import reservaView from './views/cliente/reserva.js';
import panelView from './views/panel/layout.js';
import adminView from './views/admin/admin.js';
import { noEncontrada } from './views/mensajes.js';

iniciarPWA();

// Guards: devuelven la ruta a la que redirigir, o null si se puede pasar.
const soloDueno = () => {
  const s = getSession();
  if (!s.user) return '/login';
  if (s.negocioId) return null;
  return s.isAdmin ? '/admin' : '/login';
};
const soloAdmin = () => {
  const s = getSession();
  if (!s.user) return '/login';
  return s.isAdmin ? null : '/login';
};

async function arrancar() {
  const outlet = document.getElementById('app');
  mount(outlet, loader);
  await initSession();

  route('/', landing);
  route('/login', loginView);
  route('/terminos', terminosView);
  route('/privacidad', privacidadView);
  route('/panel/*', panelView, soloDueno);
  route('/admin', adminView, soloAdmin);
  route('/:slug', reservaView); // siempre al final: cualquier otro /algo es un negocio

  await startRouter(outlet, noEncontrada);
}

arrancar();