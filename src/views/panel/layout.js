import { html, mount, $, delegar } from '../../utils/dom.js';
import { APP_NAME, ADMIN_WHATSAPP, LINK_PAGO } from '../../config/constants.js';
import { getSession, refrescarSesion } from '../../core/session.js';
import { navigate } from '../../core/router.js';
import { logout } from '../../services/auth.js';
import { obtenerNegocio, estadoSuscripcion } from '../../services/negocios.js';
import { aplicarTema } from '../../utils/tema.js';
import { waLink } from '../../utils/whatsapp.js';
import { mensajeError } from '../../utils/errores.js';
import { icono } from '../../components/icons.js';
import { loader } from '../../utils/dom.js';
import { pantallaMensaje } from '../mensajes.js';

const SECCIONES = [
  { id: 'inicio', label: 'Inicio', icono: 'home', cargar: () => import('./inicio.js') },
  { id: 'agenda', label: 'Agenda', icono: 'calendar', cargar: () => import('./agenda.js') },
  { id: 'servicios', label: 'Servicios', icono: 'scissors', cargar: () => import('./servicios.js') },
  { id: 'equipo', label: 'Equipo', icono: 'users', cargar: () => import('./equipo.js') },
  { id: 'ajustes', label: 'Ajustes', icono: 'settings', cargar: () => import('./ajustes.js') },
];

async function salir() {
  await logout();
  await refrescarSesion();
  navigate('/login', { replace: true });
}

export default async function panelView({ outlet, path }) {
  mount(outlet, loader);

  let negocio;
  try {
    negocio = await obtenerNegocio(getSession().negocioId);
  } catch (err) {
    pantallaMensaje(outlet, { titulo: 'No pudimos cargar tu panel', texto: mensajeError(err) });
    return;
  }
  if (!negocio) {
    pantallaMensaje(outlet, { titulo: 'No encontramos tu negocio', texto: 'Escribinos para revisar tu cuenta.' });
    return;
  }

  const restaurarTema = aplicarTema(negocio.colorPrimario, `${negocio.nombre} · Panel`);
  const sub = estadoSuscripcion(negocio);

  // Suscripción vencida o pausada: el panel se bloquea con instrucciones para regularizar.
  if (!sub.operativo) {
    const msg = `Hola! Quiero regularizar la suscripción de ${negocio.nombre} (${negocio.id}).`;
    pantallaMensaje(outlet, {
      titulo: sub.estado === 'pausado' ? 'Tu cuenta está pausada' : 'Tu suscripción venció',
      texto: 'Mientras tanto tus clientes no pueden reservar online. En cuanto se regularice el pago, todo vuelve a funcionar con tus datos intactos.',
      acciones: html`
        ${ADMIN_WHATSAPP ? html`<a class="btn btn-primary" href="${waLink(ADMIN_WHATSAPP, msg)}" target="_blank" rel="noopener">Escribirnos por WhatsApp</a>` : ''}
        ${LINK_PAGO ? html`<a class="btn btn-secondary" href="${LINK_PAGO}" target="_blank" rel="noopener">Pagar suscripción</a>` : ''}
        <button class="btn btn-ghost" id="salir" type="button">Cerrar sesión</button>`,
    });
    $('#salir').addEventListener('click', salir);
    return restaurarTema;
  }

  const id = path.split('/')[2] || 'inicio';
  const seccion = SECCIONES.find((s) => s.id === id) || SECCIONES[0];

  mount(outlet, html`
    <div class="shell">
      <aside class="side">
        <div class="side-brand"><strong>${negocio.nombre}</strong><span class="muted small">Panel de ${APP_NAME}</span></div>
        <nav style="display:contents" aria-label="Secciones">
          ${SECCIONES.map((s) => html`<a class="nav-item ${s.id === seccion.id ? 'activo' : ''}" href="/panel/${s.id}" data-link ${s.id === seccion.id ? 'aria-current="page"' : ''}>${icono(s.icono, 20)}<span>${s.label}</span></a>`)}
        </nav>
        <div class="side-foot">
          <a class="nav-item" href="/${negocio.id}" target="_blank" rel="noopener">${icono('external', 20)}<span>Ver mi página</span></a>
          <button class="nav-item" type="button" data-action="salir">${icono('logout', 20)}<span>Salir</span></button>
        </div>
      </aside>
      <main class="main" id="panel-content">${loader}</main>
    </div>`);

  const offSalir = delegar(outlet, 'click', (a) => { if (a === 'salir') salir(); });
  const contenido = $('#panel-content');

  let limpiar = null;
  try {
    const mod = await seccion.cargar();
    limpiar = await mod.default({ el: contenido, negocio, sub });
  } catch (err) {
    mount(contenido, html`<div class="empty"><strong>No pudimos cargar esta sección</strong><span>${mensajeError(err)}</span></div>`);
  }

  return () => { if (typeof limpiar === 'function') limpiar(); offSalir(); restaurarTema(); };
}
