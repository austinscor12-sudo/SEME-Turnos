import { html, mount, delegar, si, loader, $ } from '../../utils/dom.js';
import { obtenerNegocio, estadoSuscripcion } from '../../services/negocios.js';
import { listarServicios, listarProfesionales } from '../../services/catalogo.js';
import { cargarOcupados, crearReserva } from '../../services/turnos.js';
import { horariosLibresMulti, profesionalTrabajaEl } from '../../services/disponibilidad.js';
import { fechaLarga, hoyISO, minAHora, partesFecha, sumarDias } from '../../utils/fechas.js';
import { duracionTexto, iniciales, moneda } from '../../utils/format.js';
import { waLink } from '../../utils/whatsapp.js';
import { descargarICS } from '../../utils/ics.js';
import { aplicarTema } from '../../utils/tema.js';
import { mensajeError } from '../../utils/errores.js';
import { validarNombre, validarTelefono } from '../../utils/validators.js';
import { icono } from '../../components/icons.js';
import { toast } from '../../components/toast.js';
import { APP_NAME } from '../../config/constants.js';
import { noEncontrada, pantallaMensaje } from '../mensajes.js';

const PASOS = [
  { id: 'servicio', label: 'Servicio' },
  { id: 'profesional', label: 'Profesional' },
  { id: 'fecha', label: 'Fecha y hora' },
  { id: 'datos', label: 'Tus datos' },
];

const CLAVE_CLIENTE = 'seme_turnos:cliente';
const recordado = () => {
  try { return JSON.parse(localStorage.getItem(CLAVE_CLIENTE)) || { nombre: '', telefono: '' }; } catch { return { nombre: '', telefono: '' }; }
};
const recordar = (c) => { try { localStorage.setItem(CLAVE_CLIENTE, JSON.stringify(c)); } catch { /* modo privado */ } };

const pieLegal = html`
  <p class="pie-pub">
    Agenda online con <a href="/" data-link>${APP_NAME}</a> ·
    <a href="/terminos" data-link>Términos</a> ·
    <a href="/privacidad" data-link>Privacidad</a>
  </p>`;

export default async function reservaView({ params, outlet }) {
  mount(outlet, loader);

  let negocio = null;
  try { negocio = await obtenerNegocio(params.slug); } catch { /* sin red o sin permiso */ }
  if (!negocio) { noEncontrada({ outlet }); return; }

  const restaurarTema = aplicarTema(negocio.colorPrimario, `${negocio.nombre} · Reservá tu turno`);
  const sub = estadoSuscripcion(negocio);
  const cabecera = html`
    <header class="pub-head">
      <h1>${negocio.nombre}</h1>
      ${negocio.descripcion ? html`<p class="desc">${negocio.descripcion}</p>` : ''}
      <div class="meta">
        ${negocio.direccion ? html`<span>${icono('pin', 16)}${negocio.direccion}</span>` : ''}
        ${negocio.whatsapp ? html`<a href="${waLink(negocio.whatsapp)}" target="_blank" rel="noopener">${icono('phone', 16)}Escribinos por WhatsApp</a>` : ''}
      </div>
    </header>`;

  if (!sub.operativo) {
    mount(outlet, html`<div class="pub">${cabecera}<div class="empty"><strong>Por ahora no tomamos turnos online</strong><span>Escribinos por WhatsApp y te agendamos.</span></div>${pieLegal}</div>`);
    return restaurarTema;
  }

  let servicios; let profesionales;
  try {
    [servicios, profesionales] = await Promise.all([listarServicios(negocio.id), listarProfesionales(negocio.id)]);
  } catch (err) {
    restaurarTema();
    pantallaMensaje(outlet, { titulo: 'No pudimos cargar la agenda', texto: mensajeError(err) });
    return;
  }

  const activos = (l) => l.filter((x) => x.activo !== false);
  const eligibles = (s) => activos(profesionales).filter((p) => (p.serviciosIds || []).includes(s.id));
  const serviciosVisibles = activos(servicios).filter((s) => eligibles(s).length);

  const st = {
    paso: 'servicio', servicio: null, profId: null, fecha: null, hora: null, profAsignado: null,
    ocupados: new Map(), cargando: false, enviando: false, error: '', cliente: recordado(), listo: null,
  };
  let ticket = 0;
  const root = document.createElement('div');
  root.className = 'pub';
  mount(outlet, '');
  outlet.append(root);

  const profesionalesDelPaso = () => (st.profId === 'any' ? eligibles(st.servicio) : profesionales.filter((p) => p.id === st.profId));
  const profNombre = (id) => profesionales.find((p) => p.id === id)?.nombre || '';
  const opcionesHora = () => (st.fecha && !st.cargando
    ? horariosLibresMulti({ negocio, profesionales: profesionalesDelPaso(), servicio: st.servicio, fecha: st.fecha, ocupadosMap: st.ocupados })
    : []);

  const hoy = hoyISO();
  const dias = Array.from({ length: negocio.config.diasMaxAnticipacion + 1 }, (_, i) => sumarDias(hoy, i));

  /* ---------- vistas de cada paso ---------- */
  const vistaServicio = () => serviciosVisibles.length
    ? html`<div class="opciones">${serviciosVisibles.map((s) => html`
        <button class="opcion" type="button" data-action="servicio" data-id="${s.id}">
          <span class="grow"><span class="titulo">${s.nombre}</span><span class="sub">${duracionTexto(s.duracionMin)}</span></span>
          <span class="precio">${moneda(s.precio)}</span>
        </button>`)}</div>`
    : html`<div class="empty"><strong>Todavía no hay servicios cargados</strong><span>Volvé a intentar más tarde o escribinos por WhatsApp.</span></div>`;

  const vistaProfesional = () => {
    const lista = eligibles(st.servicio);
    return html`<div class="opciones">
      ${lista.length > 1 ? html`<button class="opcion" type="button" data-action="profesional" data-id="any">
        <span class="avatar">${icono('users', 20)}</span><span class="grow"><span class="titulo">Sin preferencia</span><span class="sub">El primer horario disponible</span></span></button>` : ''}
      ${lista.map((p) => html`<button class="opcion" type="button" data-action="profesional" data-id="${p.id}">
        <span class="avatar">${iniciales(p.nombre)}</span><span class="grow"><span class="titulo">${p.nombre}</span></span></button>`)}
    </div>`;
  };

  const vistaFecha = () => {
    const horas = opcionesHora();
    const grupos = [
      ['Mañana', horas.filter((h) => h.inicioMin < 780)],
      ['Tarde', horas.filter((h) => h.inicioMin >= 780 && h.inicioMin < 1200)],
      ['Noche', horas.filter((h) => h.inicioMin >= 1200)],
    ].filter(([, l]) => l.length);
    return html`
      <div class="dias" role="group" aria-label="Elegí un día">
        ${dias.map((iso, i) => {
          const p = partesFecha(iso);
          const habil = profesionalesDelPaso().some((pr) => profesionalTrabajaEl(negocio, pr, iso));
          return html`<button class="dia" type="button" data-action="fecha" data-fecha="${iso}" aria-pressed="${String(st.fecha === iso)}" ${si(!habil, 'disabled')}>
            <span class="dow">${i === 0 ? 'hoy' : p.dia}</span><span class="num">${p.num}</span><span class="mes">${p.num === 1 || i === 0 ? p.mes : ''}</span></button>`;
        })}
      </div>
      ${!st.fecha ? html`<p class="muted small">Elegí un día para ver los horarios.</p>` : ''}
      ${st.cargando ? loader : ''}
      ${st.fecha && !st.cargando && !horas.length ? html`<div class="empty" style="margin-top:8px"><strong>No quedan horarios este día</strong><span>Probá con otro día.</span></div>` : ''}
      ${grupos.map(([nombre, lista]) => html`
        <p class="franja">${nombre}</p>
        <div class="horas">${lista.map((h) => html`<button class="hora" type="button" data-action="hora" data-min="${h.inicioMin}" aria-pressed="${String(st.hora === h.inicioMin)}">${minAHora(h.inicioMin)}</button>`)}</div>`)}`;
  };

  const vistaDatos = () => html`
    <form id="form-datos" novalidate>
      <div class="field"><label for="nombre">Nombre y apellido</label><input class="input" id="nombre" name="nombre" autocomplete="name" value="${st.cliente.nombre}" maxlength="80" /></div>
      <div class="field"><label for="telefono">Teléfono / WhatsApp</label><input class="input" id="telefono" name="telefono" type="tel" inputmode="tel" autocomplete="tel" placeholder="3794 123456" value="${st.cliente.telefono}" maxlength="25" />
        <span class="hint">Sin 0 ni 15. Lo usamos solo para confirmar tu turno.</span></div>
      <p class="form-error" style="padding:0 0 10px" role="alert">${st.error}</p>
      <p class="muted small" style="margin:0 0 12px;line-height:1.45;">
        Al confirmar aceptás los <a href="/terminos" target="_blank" rel="noopener">Términos de Uso</a> y la <a href="/privacidad" target="_blank" rel="noopener">Política de Privacidad</a>.
      </p>
      <button class="btn btn-primary btn-block" type="submit" ${si(st.enviando, 'disabled')}>${st.enviando ? 'Reservando…' : 'Confirmar turno'}</button>
    </form>`;

  const vistaListo = () => {
    const t = st.listo;
    const msg = `Hola! Reservé turno en ${negocio.nombre}: ${t.servicio.nombre}, ${fechaLarga(t.fecha)} a las ${minAHora(t.inicioMin)}. A nombre de ${t.cliente.nombre}.`;
    return html`<div class="panel-pub ok-card">
      <div class="tilde">${icono('check', 28)}</div>
      <h2>Turno reservado</h2>
      <p class="muted">Te esperamos. Guardá estos datos.</p>
      <dl class="detalle">
        <div><dt>Servicio</dt><dd>${t.servicio.nombre}</dd></div>
        <div><dt>Día</dt><dd>${fechaLarga(t.fecha)}</dd></div>
        <div><dt>Hora</dt><dd>${minAHora(t.inicioMin)} hs</dd></div>
        <div><dt>Con</dt><dd>${profNombre(t.profId)}</dd></div>
        <div><dt>Precio</dt><dd>${moneda(t.servicio.precio)}</dd></div>
      </dl>
      <div class="stack">
        <button class="btn btn-primary" type="button" data-action="ics">${icono('calendar')}Agregar al calendario</button>
        ${negocio.whatsapp ? html`<a class="btn btn-secondary" href="${waLink(negocio.whatsapp, msg)}" target="_blank" rel="noopener">${icono('phone')}Avisar por WhatsApp</a>` : ''}
        <button class="btn btn-ghost" type="button" data-action="otro">Reservar otro turno</button>
      </div>
    </div>
    ${pieLegal}`;
  };

  function render() {
    if (st.listo) { mount(root, html`${cabecera}${vistaListo()}`); return; }
    const idx = PASOS.findIndex((p) => p.id === st.paso);
    const resumen = [];
    if (st.servicio) resumen.push(`${st.servicio.nombre} · ${duracionTexto(st.servicio.duracionMin)} · ${moneda(st.servicio.precio)}`);
    if (st.profId && st.paso !== 'profesional') resumen.push(st.profId === 'any' ? 'Sin preferencia' : profNombre(st.profId));
    if (st.fecha && st.hora !== null && st.paso === 'datos') resumen.push(`${fechaLarga(st.fecha)} · ${minAHora(st.hora)} hs`);

    const titulos = { servicio: '¿Qué te querés hacer?', profesional: '¿Con quién?', fecha: 'Elegí día y horario', datos: 'Últimos datos' };
    const cuerpo = { servicio: vistaServicio, profesional: vistaProfesional, fecha: vistaFecha, datos: vistaDatos }[st.paso]();

    mount(root, html`
      ${cabecera}
      <ol class="pasos" aria-label="Progreso">
        ${PASOS.map((p, i) => html`<li class="${i < idx ? 'hecho' : i === idx ? 'actual' : ''}" ${si(i === idx, 'aria-current="step"')}>${p.label}</li>`)}
      </ol>
      <section class="panel-pub">
        <h2>${titulos[st.paso]}</h2>
        ${resumen.length ? html`<div class="resumen">${resumen.map((r) => html`<span class="chip">${r}</span>`)}</div>` : ''}
        ${cuerpo}
        <div class="acciones-paso">
          ${idx > 0 ? html`<button class="btn btn-ghost" type="button" data-action="atras">${icono('chevronL')}Volver</button>` : '<span></span>'}
          ${st.paso === 'fecha' ? html`<button class="btn btn-primary" type="button" data-action="seguir" ${si(st.hora === null, 'disabled')}>Continuar</button>` : ''}
        </div>
      </section>
      ${pieLegal}`);
  }

  async function cargarDia(fecha) {
    const mio = ++ticket;
    st.fecha = fecha; st.hora = null; st.cargando = true; render();
    try {
      const mapa = await cargarOcupados(negocio.id, fecha);
      if (mio !== ticket) return;
      st.ocupados = mapa;
    } catch (err) {
      if (mio !== ticket) return;
      toast(mensajeError(err), 'error');
      st.ocupados = new Map();
    }
    st.cargando = false;
    render();
  }

  // Con "sin preferencia" se asigna el profesional con menos turnos ese día.
  const asignarProfesional = (inicioMin) => {
    const opcion = opcionesHora().find((h) => h.inicioMin === inicioMin);
    if (!opcion) return null;
    return [...opcion.profesionalIds].sort((a, b) => (st.ocupados.get(a)?.size || 0) - (st.ocupados.get(b)?.size || 0))[0];
  };

  async function confirmarReserva() {
    if (st.enviando) return;
    const errNombre = validarNombre(st.cliente.nombre);
    const errTel = validarTelefono(st.cliente.telefono);
    st.error = errNombre || errTel;
    if (st.error) { render(); return; }

    const profId = st.profId === 'any' ? st.profAsignado : st.profId;
    st.enviando = true; st.error = ''; render();
    try {
      await crearReserva({
        negocio, servicio: st.servicio, profesional: profesionales.find((p) => p.id === profId),
        fecha: st.fecha, inicioMin: st.hora, cliente: st.cliente,
      });
      recordar(st.cliente);
      st.listo = { servicio: st.servicio, fecha: st.fecha, inicioMin: st.hora, profId, cliente: { ...st.cliente } };
      st.enviando = false;
      render();
      window.scrollTo(0, 0);
    } catch (err) {
      st.enviando = false;
      st.paso = 'fecha';
      toast(err.code === 'permission-denied' ? 'Ese horario se acaba de ocupar. Elegí otro.' : mensajeError(err), 'error');
      await cargarDia(st.fecha);
    }
  }

  const off = delegar(root, 'click', (accion, el) => {
    switch (accion) {
      case 'servicio': {
        st.servicio = serviciosVisibles.find((s) => s.id === el.dataset.id);
        st.fecha = null; st.hora = null;
        const lista = eligibles(st.servicio);
        st.profId = lista.length === 1 ? lista[0].id : null;
        st.paso = st.profId ? 'fecha' : 'profesional';
        render(); break;
      }
      case 'profesional':
        st.profId = el.dataset.id; st.fecha = null; st.hora = null; st.paso = 'fecha'; render(); break;
      case 'fecha': cargarDia(el.dataset.fecha); break;
      case 'hora':
        st.hora = Number(el.dataset.min);
        st.profAsignado = st.profId === 'any' ? asignarProfesional(st.hora) : st.profId;
        render(); break;
      case 'seguir': if (st.hora !== null) { st.paso = 'datos'; render(); } break;
      case 'atras': {
        const unico = eligibles(st.servicio || {}).length === 1;
        if (st.paso === 'datos') st.paso = 'fecha';
        else if (st.paso === 'fecha') st.paso = unico ? 'servicio' : 'profesional';
        else st.paso = 'servicio';
        render(); break;
      }
      case 'otro':
        Object.assign(st, { paso: 'servicio', servicio: null, profId: null, fecha: null, hora: null, listo: null });
        render(); break;
      case 'ics': {
        const t = st.listo;
        descargarICS({
          titulo: `${t.servicio.nombre} en ${negocio.nombre}`, fecha: t.fecha, inicioMin: t.inicioMin,
          finMin: t.inicioMin + t.servicio.duracionMin, lugar: negocio.direccion || '',
          descripcion: `Turno con ${profNombre(t.profId)}`,
        });
        break;
      }
      default:
    }
  });

  root.addEventListener('input', (e) => {
    if (e.target.name === 'nombre') st.cliente.nombre = e.target.value;
    if (e.target.name === 'telefono') st.cliente.telefono = e.target.value;
  });
  root.addEventListener('submit', (e) => { e.preventDefault(); confirmarReserva(); });

  render();
  return () => { off(); restaurarTema(); };
}