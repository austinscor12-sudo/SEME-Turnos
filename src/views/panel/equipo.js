import { html, mount, delegar, si } from '../../utils/dom.js';
import { DIAS, HORARIO_DEFAULT } from '../../config/constants.js';
import { eliminarProfesional, guardarProfesional, listarProfesionales, listarServicios } from '../../services/catalogo.js';
import { horaAMin } from '../../utils/fechas.js';
import { iniciales } from '../../utils/format.js';
import { mensajeError } from '../../utils/errores.js';
import { openModal, confirmar } from '../../components/modal.js';
import { icono } from '../../components/icons.js';
import { toast } from '../../components/toast.js';
import { seleccionarImagen } from '../../utils/imagenes.js';

function resumenHorarios(h = {}) {
  const firma = (n) => (h[n] || []).map((r) => `${r.desde}-${r.hasta}`).join(' y ');
  const grupos = [];
  for (const d of DIAS) {
    const f = firma(d.n);
    if (!f) continue;
    const ult = grupos[grupos.length - 1];
    if (ult && ult.f === f && ult.fin === DIAS[DIAS.indexOf(d) - 1]) { ult.fin = d; } else { grupos.push({ f, ini: d, fin: d }); }
  }
  if (!grupos.length) return 'Sin horarios cargados';
  return grupos.map((g) => `${g.ini === g.fin ? g.ini.corto : `${g.ini.corto} a ${g.fin.corto}`} ${g.f}`).join(' · ');
}

function leerHorarios(fd) {
  const h = {};
  for (const d of DIAS) {
    if (!fd.get(`d${d.n}-on`)) continue;
    const rangos = [];
    for (const k of ['a', 'b']) {
      const desde = fd.get(`d${d.n}-${k}1`);
      const hasta = fd.get(`d${d.n}-${k}2`);
      if (desde && hasta) {
        if (horaAMin(desde) >= horaAMin(hasta)) throw new Error(`${d.largo}: la hora de inicio tiene que ser anterior al cierre`);
        rangos.push({ desde, hasta });
      } else if (desde || hasta) {
        throw new Error(`${d.largo}: completá "desde" y "hasta"`);
      }
    }
    if (!rangos.length) throw new Error(`${d.largo}: cargá un rango o desmarcá el día`);
    if (rangos.length === 2 && horaAMin(rangos[1].desde) < horaAMin(rangos[0].hasta)) throw new Error(`${d.largo}: los dos rangos se pisan`);
    h[d.n] = rangos;
  }
  if (!Object.keys(h).length) throw new Error('Marcá al menos un día de trabajo');
  return h;
}

export default async function equipo({ el, negocio }) {
  const nid = negocio.id;
  let servicios = []; let lista = [];

  function pintar() {
    const nombreServ = (id) => servicios.find((s) => s.id === id)?.nombre;
    mount(el, html`
      <div class="page-head"><div><h1>Equipo</h1><p>Quiénes atienden (o espacios disponibles) y en qué horarios.</p></div>
        <button class="btn btn-primary" type="button" data-action="nuevo">${icono('plus')}Nuevo profesional</button></div>
      ${lista.length ? html`<div class="lista">${lista.map((p) => html`
        <article class="item ${p.activo === false ? 'cancelado' : ''}">
          ${p.fotoUrl
            ? html`<img src="${p.fotoUrl}" alt="${p.nombre}" style="width:42px;height:42px;border-radius:50%;object-fit:cover;border:1px solid var(--line);flex:none" />`
            : html`<span class="avatar" style="background:var(--accent-soft);color:var(--accent);width:40px;height:40px;border-radius:50%;display:grid;place-items:center;font-weight:700;flex:none">${iniciales(p.nombre)}</span>`}
          <div class="cuerpo">
            <strong>${p.nombre}</strong>
            <span class="muted small">${resumenHorarios(p.horarios)}</span>
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">
              ${(p.serviciosIds || []).map(nombreServ).filter(Boolean).map((n) => html`<span class="chip">${n}</span>`)}
              ${!(p.serviciosIds || []).some(nombreServ) ? html`<span class="muted small">Sin servicios asignados</span>` : ''}
            </div></div>
          <div class="lado" style="flex-direction:row;align-items:center">
            ${p.activo === false ? html`<span class="badge badge-muted">Oculto</span>` : ''}
            <button class="icon-btn" type="button" data-action="editar" data-id="${p.id}" aria-label="Editar ${p.nombre}">${icono('edit')}</button>
            <button class="icon-btn" type="button" data-action="borrar" data-id="${p.id}" aria-label="Eliminar ${p.nombre}">${icono('trash')}</button>
          </div></article>`)}</div>`
        : html`<div class="empty"><strong>Todavía no cargaste profesionales</strong><span>Agregá a quien atiende para habilitar las reservas.</span></div>`}`);
  }

  async function recargar() {
    [servicios, lista] = await Promise.all([listarServicios(nid), listarProfesionales(nid)]);
    pintar();
  }

  const formulario = (p = {}) => {
    const h = p.id ? p.horarios || {} : HORARIO_DEFAULT;
    let fotoUrl = p.fotoUrl || '';
    return openModal({
      title: p.id ? 'Editar profesional' : 'Nuevo profesional',
      wide: true,
      content: String(html`
        <div class="row">
          <div class="field"><label>Nombre</label><input class="input" name="nombre" maxlength="80" value="${p.nombre || ''}" placeholder="Ej: Camila / Lucas / Box 1" /></div>
          <div class="field"><span class="label">Foto (opcional)</span>
            <div style="display:flex;align-items:center;gap:10px">
              <img id="prev-prof" src="${fotoUrl}" alt="" style="width:44px;height:44px;border-radius:50%;object-fit:cover;border:1px solid var(--line);display:${fotoUrl ? 'block' : 'none'}" />
              <button class="btn btn-secondary btn-sm" type="button" id="btn-foto-prof">Elegir de galería</button>
              <button class="btn btn-ghost btn-sm" type="button" id="btn-quitar-prof" style="display:${fotoUrl ? 'inline-flex' : 'none'}">Quitar</button>
            </div>
          </div>
        </div>
        <div class="field"><span class="label">Servicios que realiza</span>
          ${servicios.length ? html`<div class="checks-grid">${servicios.map((s) => html`<label class="check"><input type="checkbox" name="servicios" value="${s.id}" ${si((p.serviciosIds || []).includes(s.id), 'checked')} />${s.nombre}</label>`)}</div>`
            : html`<p class="hint">Primero cargá servicios en la sección Servicios.</p>`}</div>
        <div class="field"><span class="label">Días y horarios de atención</span>
          <p class="hint">Podés cargar un segundo rango por día (por ejemplo, mañana y tarde).</p>
          <div>${DIAS.map((d) => {
            const r = h[d.n] || [];
            return html`<div class="dia-row">
              <label class="check"><input type="checkbox" name="d${d.n}-on" ${si(r.length > 0, 'checked')} data-dia="${d.n}" />${d.largo}</label>
              <div class="rangos" data-rangos="${d.n}" data-off="${r.length === 0}">
                <input class="input" type="time" name="d${d.n}-a1" value="${r[0]?.desde || ''}" aria-label="${d.largo} desde" />–
                <input class="input" type="time" name="d${d.n}-a2" value="${r[0]?.hasta || ''}" aria-label="${d.largo} hasta" />y
                <input class="input" type="time" name="d${d.n}-b1" value="${r[1]?.desde || ''}" aria-label="${d.largo} segundo rango desde" />–
                <input class="input" type="time" name="d${d.n}-b2" value="${r[1]?.hasta || ''}" aria-label="${d.largo} segundo rango hasta" />
              </div></div>`;
          })}</div></div>
        <label class="check"><input type="checkbox" name="activo" ${si(p.activo !== false, 'checked')} />Aparece en la página de reservas</label>`),
      onMount: (dlg) => {
        const prev = dlg.querySelector('#prev-prof');
        const quitar = dlg.querySelector('#btn-quitar-prof');
        dlg.querySelector('#btn-foto-prof').addEventListener('click', async () => {
          const img = await seleccionarImagen({ maxAncho: 300, maxAlto: 300, calidad: 0.82 });
          if (img) {
            fotoUrl = img;
            prev.src = img;
            prev.style.display = 'block';
            quitar.style.display = 'inline-flex';
          }
        });
        quitar.addEventListener('click', () => {
          fotoUrl = '';
          prev.style.display = 'none';
          quitar.style.display = 'none';
        });

        dlg.querySelectorAll('[data-dia]').forEach((c) => c.addEventListener('change', () => {
          const caja = dlg.querySelector(`[data-rangos="${c.dataset.dia}"]`);
          caja.dataset.off = String(!c.checked);
          if (c.checked) {
            const a1 = caja.querySelector('[name$="-a1"]'); const a2 = caja.querySelector('[name$="-a2"]');
            if (!a1.value && !a2.value) { a1.value = '09:00'; a2.value = '13:00'; }
          }
        }));
      },
      onSubmit: async (form) => {
        const fd = new FormData(form);
        const nombre = String(fd.get('nombre') || '').trim();
        if (nombre.length < 2) throw new Error('Ingresá el nombre del profesional');
        const horarios = leerHorarios(fd);
        await guardarProfesional(nid, { id: p.id, nombre, fotoUrl, serviciosIds: fd.getAll('servicios'), horarios, activo: !!fd.get('activo') });
        toast(p.id ? 'Profesional actualizado' : 'Profesional creado');
        return true;
      },
    });
  };

  const off = delegar(el, 'click', async (accion, t) => {
    const p = lista.find((x) => x.id === t.dataset.id);
    try {
      if (accion === 'nuevo' && (await formulario())) await recargar();
      if (accion === 'editar' && (await formulario(p))) await recargar();
      if (accion === 'borrar' && (await confirmar({ titulo: 'Eliminar profesional', mensaje: `Se elimina a ${p.nombre}. Los turnos ya reservados no se tocan, pero conviene cancelarlos o reasignarlos antes.`, accion: 'Eliminar', peligro: true }))) {
        await eliminarProfesional(nid, p.id);
        toast('Profesional eliminado');
        await recargar();
      }
    } catch (err) { toast(mensajeError(err), 'error'); }
  });

  try { await recargar(); } catch (err) { toast(mensajeError(err), 'error'); pintar(); }
  return off;
}