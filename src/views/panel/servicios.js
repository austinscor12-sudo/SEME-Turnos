import { html, mount, delegar, si } from '../../utils/dom.js';
import { eliminarServicio, guardarServicio, listarServicios } from '../../services/catalogo.js';
import { duracionTexto, moneda } from '../../utils/format.js';
import { mensajeError } from '../../utils/errores.js';
import { openModal, confirmar } from '../../components/modal.js';
import { icono } from '../../components/icons.js';
import { toast } from '../../components/toast.js';
import { seleccionarImagen } from '../../utils/imagenes.js';

export default async function servicios({ el, negocio }) {
  const nid = negocio.id;
  let lista = [];

  function pintar() {
    mount(el, html`
      <div class="page-head"><div><h1>Servicios</h1><p>Lo que tus clientes pueden reservar.</p></div>
        <button class="btn btn-primary" type="button" data-action="nuevo">${icono('plus')}Nuevo servicio</button></div>
      ${lista.length ? html`<div class="lista">${lista.map((s) => html`
        <article class="item fila-centro ${s.activo === false ? 'cancelado' : ''}">
          ${s.fotoUrl ? html`<img src="${s.fotoUrl}" alt="${s.nombre}" style="width:46px;height:46px;border-radius:10px;object-fit:cover;border:1px solid var(--line);flex:none" />` : ''}
          <div class="cuerpo"><strong>${s.nombre}</strong><span class="muted small">${duracionTexto(s.duracionMin)} · ${moneda(s.precio)}</span></div>
          <div class="lado" style="flex-direction:row;align-items:center">
            ${s.activo === false ? html`<span class="badge badge-muted">Oculto</span>` : ''}
            <button class="icon-btn" type="button" data-action="editar" data-id="${s.id}" aria-label="Editar ${s.nombre}">${icono('edit')}</button>
            <button class="icon-btn" type="button" data-action="borrar" data-id="${s.id}" aria-label="Eliminar ${s.nombre}">${icono('trash')}</button>
          </div></article>`)}</div>`
        : html`<div class="empty"><strong>Todavía no cargaste servicios</strong><span>Agregá el primero para que tus clientes puedan reservar.</span></div>`}`);
  }

  async function recargar() {
    lista = await listarServicios(nid);
    pintar();
  }

  const formulario = (s = {}) => {
    let fotoUrl = s.fotoUrl || '';
    return openModal({
      title: s.id ? 'Editar servicio' : 'Nuevo servicio',
      content: String(html`
        <div class="field"><label>Nombre</label><input class="input" name="nombre" maxlength="80" value="${s.nombre || ''}" placeholder="Ej: Uñas semipermanentes / Corte / Sesión" /></div>
        <div class="row">
          <div class="field"><label>Duración (minutos)</label><input class="input" name="duracionMin" type="number" min="5" max="480" step="5" value="${s.duracionMin || 30}" />
            <span class="hint">Se reserva en bloques de ${negocio.config.intervaloMin} min.</span></div>
          <div class="field"><label>Precio ($)</label><input class="input" name="precio" type="number" min="0" step="100" value="${s.precio ?? ''}" /></div>
        </div>
        <div class="field"><span class="label">Foto del servicio (opcional)</span>
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
            <img id="prev-srv" src="${fotoUrl}" alt="" style="width:52px;height:52px;border-radius:10px;object-fit:cover;border:1px solid var(--line);display:${fotoUrl ? 'block' : 'none'}" />
            <button class="btn btn-secondary btn-sm" type="button" id="btn-foto-srv">Elegir de galería</button>
            <button class="btn btn-ghost btn-sm" type="button" id="btn-quitar-srv" style="display:${fotoUrl ? 'inline-flex' : 'none'}">Quitar</button>
          </div>
        </div>
        <label class="check"><input type="checkbox" name="activo" ${si(s.activo !== false, 'checked')} />Visible para los clientes</label>`),
      onMount: (dlg) => {
        const prev = dlg.querySelector('#prev-srv');
        const quitar = dlg.querySelector('#btn-quitar-srv');
        dlg.querySelector('#btn-foto-srv').addEventListener('click', async () => {
          const img = await seleccionarImagen({ maxAncho: 360, maxAlto: 360, calidad: 0.82 });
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
      },
      onSubmit: async (form) => {
        const f = form.elements;
        const nombre = f.nombre.value.trim();
        const duracionMin = Number(f.duracionMin.value);
        const precio = Number(f.precio.value);
        if (nombre.length < 2) throw new Error('Ingresá el nombre del servicio');
        if (!(duracionMin >= 5 && duracionMin <= 480)) throw new Error('La duración tiene que estar entre 5 y 480 minutos');
        if (!(precio >= 0) || f.precio.value === '') throw new Error('Ingresá un precio (puede ser 0)');
        await guardarServicio(nid, { id: s.id, nombre, duracionMin, precio, fotoUrl, activo: f.activo.checked });
        toast(s.id ? 'Servicio actualizado' : 'Servicio creado');
        return true;
      },
    });
  };

  const off = delegar(el, 'click', async (accion, t) => {
    const s = lista.find((x) => x.id === t.dataset.id);
    try {
      if (accion === 'nuevo' && (await formulario())) await recargar();
      if (accion === 'editar' && (await formulario(s))) await recargar();
      if (accion === 'borrar' && (await confirmar({ titulo: 'Eliminar servicio', mensaje: `Se elimina "${s.nombre}". Los turnos ya reservados no se tocan.`, accion: 'Eliminar', peligro: true }))) {
        await eliminarServicio(nid, s.id);
        toast('Servicio eliminado');
        await recargar();
      }
    } catch (err) { toast(mensajeError(err), 'error'); }
  });

  try { await recargar(); } catch (err) { toast(mensajeError(err), 'error'); pintar(); }
  return off;
}