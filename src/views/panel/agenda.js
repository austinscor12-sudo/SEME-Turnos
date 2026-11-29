import { esc, html, mount, delegar, si } from '../../utils/dom.js';
import { ESTADOS_TURNO } from '../../config/constants.js';
import { cambiarEstadoTurno, cargarOcupados, crearReserva, observarTurnosDia } from '../../services/turnos.js';
import { listarProfesionales, listarServicios } from '../../services/catalogo.js';
import { horariosLibres } from '../../services/disponibilidad.js';
import { fechaLarga, hoyISO, minAHora, sumarDias } from '../../utils/fechas.js';
import { moneda } from '../../utils/format.js';
import { waLink } from '../../utils/whatsapp.js';
import { mensajeError } from '../../utils/errores.js';
import { validarNombre, validarTelefono } from '../../utils/validators.js';
import { openModal, confirmar } from '../../components/modal.js';
import { icono } from '../../components/icons.js';
import { toast } from '../../components/toast.js';

export default async function agenda({ el, negocio }) {
  const nid = negocio.id;
  let servicios = []; let profesionales = [];
  try {
    [servicios, profesionales] = await Promise.all([listarServicios(nid), listarProfesionales(nid)]);
  } catch (err) { toast(mensajeError(err), 'error'); }

  let fecha = hoyISO();
  let filtro = 'todos';
  let turnos = [];
  let unsub = null;

  const recordatorio = (t) =>
    waLink(t.clienteTelefono, `Hola ${t.clienteNombre.split(' ')[0]}! Te recordamos tu turno en ${negocio.nombre}: ${t.servicioNombre}, ${fechaLarga(t.fecha)} a las ${minAHora(t.inicioMin)}. Si no podés venir, avisanos así liberamos el horario.`);

  function pintar() {
    const visibles = turnos.filter((t) => filtro === 'todos' || t.profesionalId === filtro);
    const activos = visibles.filter((t) => t.estado !== 'cancelado');
    mount(el, html`
      <div class="page-head"><div><h1>Agenda</h1><p>${fechaLarga(fecha)}${fecha === hoyISO() ? ' · hoy' : ''}</p></div>
        <button class="btn btn-primary" type="button" data-action="nuevo">${icono('plus')}Nuevo turno</button></div>

      <div class="toolbar">
        <div class="fecha-nav">
          <button class="btn btn-secondary" type="button" data-action="ant" aria-label="Día anterior">${icono('chevronL')}</button>
          <input class="input" type="date" id="fecha" value="${fecha}" aria-label="Fecha" />
          <button class="btn btn-secondary" type="button" data-action="sig" aria-label="Día siguiente">${icono('chevronR')}</button>
        </div>
        <button class="btn btn-ghost" type="button" data-action="hoy">Hoy</button>
        <span class="grow"></span>
        ${profesionales.length > 1 ? html`<select class="select" id="filtro" style="width:auto" aria-label="Filtrar por profesional">
          <option value="todos">Todo el equipo</option>
          ${profesionales.map((p) => html`<option value="${p.id}" ${si(filtro === p.id, 'selected')}>${p.nombre}</option>`)}</select>` : ''}
      </div>

      <p class="muted small" style="margin-bottom:12px">${activos.length} ${activos.length === 1 ? 'turno' : 'turnos'} · ${moneda(activos.filter((t) => t.estado !== 'ausente').reduce((a, t) => a + (t.precio || 0), 0))} estimados</p>

      ${visibles.length ? html`<div class="lista">${visibles.map((t) => {
        const e = ESTADOS_TURNO[t.estado] || ESTADOS_TURNO.confirmado;
        return html`<article class="item ${t.estado === 'cancelado' ? 'cancelado' : ''}">
          <div class="hora-col">${minAHora(t.inicioMin)}<small>${minAHora(t.finMin)}</small></div>
          <div class="cuerpo">
            <strong>${t.clienteNombre}</strong>
            <span class="muted small">${t.servicioNombre} · ${t.profesionalNombre} · ${moneda(t.precio)}</span>
            <span class="muted small">${t.clienteTelefono}${t.origen === 'panel' ? ' · cargado a mano' : ''}</span>
            ${t.estado !== 'cancelado' ? html`<div class="acciones">
              <a class="btn btn-secondary btn-sm" href="${recordatorio(t)}" target="_blank" rel="noopener">${icono('phone', 15)}Recordar</a>
              ${t.estado === 'confirmado' ? html`
                <button class="btn btn-secondary btn-sm" type="button" data-action="estado" data-id="${t.id}" data-estado="completado">${icono('check', 15)}Atendido</button>
                <button class="btn btn-secondary btn-sm" type="button" data-action="estado" data-id="${t.id}" data-estado="ausente">No vino</button>
                <button class="btn btn-ghost btn-sm" type="button" data-action="cancelar" data-id="${t.id}">Cancelar</button>`
              : html`<button class="btn btn-ghost btn-sm" type="button" data-action="estado" data-id="${t.id}" data-estado="confirmado">${icono('undo', 15)}Deshacer</button>`}
            </div>` : ''}
          </div>
          <div class="lado"><span class="badge badge-${e.tone === 'muted' ? 'muted' : e.tone}">${e.label}</span></div>
        </article>`;
      })}</div>`
      : html`<div class="empty"><strong>No hay turnos este día</strong><span>Cuando alguien reserve, aparece acá al instante.</span></div>`}`);
  }

  function suscribir() {
    unsub?.();
    turnos = [];
    unsub = observarTurnosDia(nid, fecha, (t) => { turnos = t; pintar(); }, (e) => toast(mensajeError(e), 'error'));
    pintar();
  }

  async function nuevoTurno() {
    const servs = servicios.filter((s) => s.activo !== false);
    if (!servs.length || !profesionales.length) {
      toast('Primero cargá al menos un servicio y un profesional', 'error');
      return;
    }
    const opt = (v, t, sel = false) => `<option value="${v}" ${sel ? 'selected' : ''}>${esc(t)}</option>`;
    await openModal({
      title: 'Nuevo turno',
      submitLabel: 'Crear turno',
      content: `
        <div class="row">
          <div class="field"><label>Servicio</label><select class="select" name="servicio">${servs.map((s) => opt(s.id, s.nombre)).join('')}</select></div>
          <div class="field"><label>Profesional</label><select class="select" name="profesional"></select></div>
        </div>
        <div class="row">
          <div class="field"><label>Día</label><input class="input" type="date" name="fecha" value="${fecha}" /></div>
          <div class="field"><label>Hora</label><select class="select" name="hora"></select></div>
        </div>
        <div class="field"><label>Nombre del cliente</label><input class="input" name="nombre" maxlength="80" /></div>
        <div class="field"><label>Teléfono</label><input class="input" name="telefono" type="tel" inputmode="tel" maxlength="25" /></div>`,
      onMount: (dlg, form) => {
        const f = form.elements;
        const servicioActual = () => servs.find((s) => s.id === f.servicio.value);
        const profActual = () => profesionales.find((p) => p.id === f.profesional.value);

        async function horas() {
          const s = servicioActual(); const p = profActual();
          if (!s || !p || !f.fecha.value) { f.hora.innerHTML = ''; return; }
          f.hora.innerHTML = opt('', 'Buscando…');
          try {
            const ocup = await cargarOcupados(nid, f.fecha.value);
            const libres = horariosLibres({ negocio, profesional: p, servicio: s, fecha: f.fecha.value, ocupados: ocup.get(p.id) || new Set(), modoPanel: true });
            f.hora.innerHTML = libres.length ? libres.map((m) => opt(m, minAHora(m))).join('') : opt('', 'Sin horarios libres');
          } catch (err) { f.hora.innerHTML = opt('', 'Error al cargar'); }
        }
        function profesionalesDelServicio() {
          const s = servicioActual();
          const lista = profesionales.filter((p) => p.activo !== false && (p.serviciosIds || []).includes(s?.id));
          f.profesional.innerHTML = lista.length ? lista.map((p) => opt(p.id, p.nombre)).join('') : opt('', 'Nadie realiza este servicio');
          horas();
        }
        f.servicio.addEventListener('change', profesionalesDelServicio);
        f.profesional.addEventListener('change', horas);
        f.fecha.addEventListener('change', horas);
        profesionalesDelServicio();
      },
      onSubmit: async (form) => {
        const f = form.elements;
        const servicio = servs.find((s) => s.id === f.servicio.value);
        const profesional = profesionales.find((p) => p.id === f.profesional.value);
        if (!servicio || !profesional || f.hora.value === '') throw new Error('Elegí servicio, profesional y un horario disponible');
        const mal = validarNombre(f.nombre.value) || validarTelefono(f.telefono.value);
        if (mal) throw new Error(mal);
        await crearReserva({
          negocio, servicio, profesional, fecha: f.fecha.value, inicioMin: Number(f.hora.value),
          cliente: { nombre: f.nombre.value, telefono: f.telefono.value }, origen: 'panel',
        });
        if (f.fecha.value !== fecha) { fecha = f.fecha.value; suscribir(); }
        toast('Turno creado');
        return true;
      },
    });
  }

  const off = delegar(el, 'click', async (accion, t) => {
    const turno = turnos.find((x) => x.id === t.dataset.id);
    try {
      switch (accion) {
        case 'ant': fecha = sumarDias(fecha, -1); suscribir(); break;
        case 'sig': fecha = sumarDias(fecha, 1); suscribir(); break;
        case 'hoy': fecha = hoyISO(); suscribir(); break;
        case 'nuevo': await nuevoTurno(); break;
        case 'estado': await cambiarEstadoTurno(nid, turno, t.dataset.estado); break;
        case 'cancelar':
          if (await confirmar({ titulo: 'Cancelar turno', mensaje: `Se cancela el turno de ${turno.clienteNombre} y el horario queda libre. ¿Seguimos?`, accion: 'Cancelar turno', peligro: true })) {
            await cambiarEstadoTurno(nid, turno, 'cancelado');
            toast('Turno cancelado');
          }
          break;
        default:
      }
    } catch (err) { toast(mensajeError(err), 'error'); }
  });
  const onChange = (e) => {
    if (e.target.id === 'fecha' && e.target.value) { fecha = e.target.value; suscribir(); }
    if (e.target.id === 'filtro') { filtro = e.target.value; pintar(); }
  };
  el.addEventListener('change', onChange);

  suscribir();
  return () => { unsub?.(); off(); el.removeEventListener('change', onChange); };
}
