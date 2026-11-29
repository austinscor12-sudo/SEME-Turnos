import { html, mount, delegar, copiar, loader, si } from '../../utils/dom.js';
import { APP_NAME, LINK_PAGO, RUBROS } from '../../config/constants.js';
import { altaNegocio, cambiarEstadoNegocio, enviarResetClave, extenderSuscripcion, fijarVencimiento, listarNegocios } from '../../services/admin.js';
import { estadoSuscripcion } from '../../services/negocios.js';
import { logout } from '../../services/auth.js';
import { refrescarSesion } from '../../core/session.js';
import { navigate } from '../../core/router.js';
import { claveAleatoria, slugify } from '../../utils/format.js';
import { fechaCompleta, toISO } from '../../utils/fechas.js';
import { validarEmail, validarNombre, validarSlug } from '../../utils/validators.js';
import { waLink } from '../../utils/whatsapp.js';
import { mensajeError } from '../../utils/errores.js';
import { openModal, confirmar } from '../../components/modal.js';
import { icono } from '../../components/icons.js';
import { toast } from '../../components/toast.js';

const BADGES = {
  activo: (s) => ['ok', `Activo · ${s.dias} d`],
  'por-vencer': (s) => ['warn', s.dias <= 0 ? 'Vence hoy' : `Vence en ${s.dias} d`],
  vencido: () => ['danger', 'Vencido'],
  pausado: () => ['muted', 'Pausado'],
};

export default async function adminView({ outlet }) {
  document.title = `Administración · ${APP_NAME}`;
  mount(outlet, loader);

  let negocios = [];
  let busqueda = '';

  async function cargar() {
    negocios = await listarNegocios();
    pintar();
  }

  function pintar() {
    const con = negocios.map((n) => ({ n, s: estadoSuscripcion(n) }));
    const q = busqueda.trim().toLowerCase();
    const filtrados = q ? con.filter(({ n }) => `${n.nombre} ${n.id} ${n.emailDueno}`.toLowerCase().includes(q)) : con;
    const cuenta = (f) => con.filter(({ s }) => f(s)).length;

    mount(outlet, html`
      <div class="main" style="margin:0 auto">
        <div class="page-head"><div><h1>Negocios</h1><p>Panel de administración de ${APP_NAME}</p></div>
          <div class="toolbar" style="margin:0">
            <button class="btn btn-primary" type="button" data-action="alta">${icono('plus')}Nuevo negocio</button>
            <button class="btn btn-ghost" type="button" data-action="salir">${icono('logout')}Salir</button></div></div>

        <div class="kpis">
          <div class="kpi"><span class="v">${con.length}</span><span class="l">Negocios</span></div>
          <div class="kpi"><span class="v">${cuenta((s) => s.operativo)}</span><span class="l">Activos</span></div>
          <div class="kpi"><span class="v">${cuenta((s) => s.estado === 'por-vencer')}</span><span class="l">Vencen en 7 días</span></div>
          <div class="kpi"><span class="v">${cuenta((s) => s.estado === 'vencido' || s.estado === 'pausado')}</span><span class="l">Vencidos o pausados</span></div>
        </div>

        <div class="toolbar"><input class="input" id="buscar" type="search" placeholder="Buscar por nombre, link o email" value="${busqueda}" style="max-width:340px" /></div>

        ${filtrados.length ? html`<div class="tabla-wrap"><table class="tabla">
          <thead><tr><th>Negocio</th><th>Dueño</th><th>Estado</th><th>Vence</th><th>Acciones</th></tr></thead>
          <tbody>${filtrados.map(({ n, s }) => {
            const [tono, texto] = BADGES[s.estado](s);
            const cobro = `Hola! Te escribo por la suscripción de ${n.nombre} en ${APP_NAME}.${LINK_PAGO ? ` Podés pagarla acá: ${LINK_PAGO}` : ''}`;
            return html`<tr>
              <td><strong>${n.nombre}</strong><br /><span class="muted small">/${n.id} · ${RUBROS[n.rubro]?.label || 'Otro'}</span></td>
              <td class="small">${n.emailDueno || '—'}</td>
              <td><span class="badge badge-${tono}">${texto}</span></td>
              <td class="small">${s.vence ? fechaCompleta(s.vence) : '—'}</td>
              <td><div class="acc">
                <button class="btn btn-primary btn-sm" type="button" data-action="mas30" data-id="${n.id}">+30 días</button>
                <button class="btn btn-secondary btn-sm" type="button" data-action="fecha" data-id="${n.id}">Fecha</button>
                <button class="btn btn-secondary btn-sm" type="button" data-action="estado" data-id="${n.id}">${n.estado === 'activo' ? 'Pausar' : 'Reactivar'}</button>
                ${n.whatsapp ? html`<a class="btn btn-ghost btn-sm" href="${waLink(n.whatsapp, cobro)}" target="_blank" rel="noopener">Cobrar</a>` : ''}
                <button class="btn btn-ghost btn-sm" type="button" data-action="link" data-id="${n.id}">Link</button>
                ${n.emailDueno ? html`<button class="btn btn-ghost btn-sm" type="button" data-action="clave" data-id="${n.id}">Clave</button>` : ''}
              </div></td></tr>`;
          })}</tbody></table></div>`
          : html`<div class="empty"><strong>${con.length ? 'Sin resultados' : 'Todavía no hay negocios'}</strong><span>${con.length ? 'Probá con otra búsqueda.' : 'Creá el primero con "Nuevo negocio".'}</span></div>`}
      </div>`);

    const b = document.getElementById('buscar');
    if (busqueda && b) { b.focus(); b.setSelectionRange(busqueda.length, busqueda.length); }
  }

  async function alta() {
    const creado = await openModal({
      title: 'Nuevo negocio',
      submitLabel: 'Crear negocio',
      content: String(html`
        <div class="field"><label>Nombre del negocio</label><input class="input" name="nombre" maxlength="60" /></div>
        <div class="row">
          <div class="field"><label>Link</label><input class="input" name="slug" maxlength="40" placeholder="barberia-perez" /><span class="hint">Queda como ${location.host}/link</span></div>
          <div class="field"><label>Rubro</label><select class="select" name="rubro">${Object.entries(RUBROS).map(([k, r]) => html`<option value="${k}">${r.label}</option>`)}</select></div>
        </div>
        <div class="row">
          <div class="field"><label>WhatsApp del negocio</label><input class="input" name="whatsapp" type="tel" placeholder="3794123456" /></div>
          <div class="field"><label>Días de suscripción</label><input class="input" name="dias" type="number" min="1" max="366" value="30" /></div>
        </div>
        <div class="row">
          <div class="field"><label>Email del dueño</label><input class="input" name="email" type="email" autocomplete="off" /></div>
          <div class="field"><label>Contraseña inicial</label><input class="input" name="clave" value="${claveAleatoria()}" autocomplete="off" /></div>
        </div>
        <label class="check"><input type="checkbox" name="ejemplo" checked />Cargar servicios y horarios de ejemplo</label>`),
      onMount: (dlg, form) => {
        let tocado = false;
        form.elements.slug.addEventListener('input', () => { tocado = true; });
        form.elements.nombre.addEventListener('input', () => { if (!tocado) form.elements.slug.value = slugify(form.elements.nombre.value); });
      },
      onSubmit: async (form) => {
        const f = form.elements;
        const d = {
          nombre: f.nombre.value.trim(), slug: f.slug.value.trim().toLowerCase(), rubro: f.rubro.value,
          whatsapp: f.whatsapp.value.trim(), email: f.email.value.trim(), clave: f.clave.value,
          dias: Number(f.dias.value), ejemplo: f.ejemplo.checked,
        };
        const mal = validarNombre(d.nombre) || validarSlug(d.slug) || validarEmail(d.email);
        if (mal) throw new Error(mal);
        if (d.clave.length < 6) throw new Error('La contraseña tiene que tener al menos 6 caracteres');
        if (!(d.dias >= 1)) throw new Error('Los días de suscripción tienen que ser al menos 1');
        await altaNegocio(d);
        return d;
      },
    });
    if (!creado) return;
    await cargar();
    const url = `${location.origin}/${creado.slug}`;
    const mensaje = `Hola! Ya está lista la agenda de ${creado.nombre}.\n\nTu link para clientes: ${url}\nTu panel: ${location.origin}/login\nEmail: ${creado.email}\nContraseña: ${creado.clave}\n\nCambiala cuando entres.`;
    await openModal({
      title: 'Negocio creado',
      submitLabel: 'Copiar mensaje',
      hideCancel: true,
      content: String(html`<p class="modal-text" style="margin-bottom:12px">Pasale estos datos al dueño. La contraseña no se vuelve a mostrar.</p><pre style="white-space:pre-wrap;background:var(--paper);padding:12px;border-radius:8px;font-size:.85rem;margin:0">${mensaje}</pre>`),
      onSubmit: async () => { toast((await copiar(mensaje)) ? 'Mensaje copiado' : 'No se pudo copiar'); return true; },
    });
  }

  const off = delegar(outlet, 'click', async (accion, t) => {
    const n = negocios.find((x) => x.id === t.dataset.id);
    try {
      switch (accion) {
        case 'alta': await alta(); break;
        case 'salir': await logout(); await refrescarSesion(); navigate('/login', { replace: true }); break;
        case 'mas30': { const nuevo = await extenderSuscripcion(n, 30); toast(`${n.nombre}: activa hasta el ${fechaCompleta(nuevo)}`); await cargar(); break; }
        case 'fecha': {
          const ok = await openModal({
            title: `Vencimiento de ${n.nombre}`,
            content: String(html`<div class="field"><label>Activo hasta</label><input class="input" type="date" name="fecha" value="${toISO(estadoSuscripcion(n).vence || new Date())}" /></div>`),
            onSubmit: async (form) => { if (!form.elements.fecha.value) throw new Error('Elegí una fecha'); await fijarVencimiento(n.id, form.elements.fecha.value); return true; },
          });
          if (ok) await cargar();
          break;
        }
        case 'estado': {
          const pausar = n.estado === 'activo';
          if (await confirmar({ titulo: pausar ? 'Pausar negocio' : 'Reactivar negocio', mensaje: pausar ? `Los clientes de ${n.nombre} no podrán reservar hasta que lo reactives.` : `${n.nombre} vuelve a quedar activo.`, accion: pausar ? 'Pausar' : 'Reactivar', peligro: pausar })) {
            await cambiarEstadoNegocio(n.id, pausar ? 'pausado' : 'activo');
            await cargar();
          }
          break;
        }
        case 'link': toast((await copiar(`${location.origin}/${n.id}`)) ? 'Link copiado' : 'No se pudo copiar'); break;
        case 'clave': await enviarResetClave(n.emailDueno); toast(`Enviamos el email de restablecimiento a ${n.emailDueno}`); break;
        default:
      }
    } catch (err) { toast(mensajeError(err), 'error'); }
  });

  outlet.addEventListener('input', (e) => {
    if (e.target.id === 'buscar') { busqueda = e.target.value; pintar(); }
  });

  try { await cargar(); } catch (err) { mount(outlet, html`<main class="screen-msg"><h1>No pudimos cargar los negocios</h1><p>${mensajeError(err)}</p></main>`); }
  return off;
}
