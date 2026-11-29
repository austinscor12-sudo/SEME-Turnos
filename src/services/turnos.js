import {
  collection, doc, getDocs, onSnapshot, query, serverTimestamp, where, writeBatch,
} from 'firebase/firestore';
import { db } from '../config/firebase.js';

import { idOcupado, slotsDeTurno } from './disponibilidad.js';

export async function crearReserva({ negocio, servicio, profesional, fecha, inicioMin, cliente, origen = 'web' }) {
  const nid = negocio.id;
  const slots = slotsDeTurno(inicioMin, servicio.duracionMin, negocio.config.intervaloMin);
  const ocupadosIds = slots.map((s) => idOcupado(profesional.id, fecha, s));
  const turnoRef = doc(collection(db, 'negocios', nid, 'turnos'));

  const batch = writeBatch(db);
  slots.forEach((slotMin, i) => {
    batch.set(doc(db, 'negocios', nid, 'ocupados', ocupadosIds[i]), {
      profesionalId: profesional.id,
      fecha,
      slotMin,
      turnoId: turnoRef.id,
    });
  });
  batch.set(turnoRef, {
    servicioId: servicio.id,
    servicioNombre: servicio.nombre,
    precio: Number(servicio.precio) || 0,
    duracionMin: Number(servicio.duracionMin),
    profesionalId: profesional.id,
    profesionalNombre: profesional.nombre,
    fecha,
    inicioMin,
    finMin: inicioMin + Number(servicio.duracionMin),
    clienteNombre: cliente.nombre.trim(),
    clienteTelefono: cliente.telefono.trim(),
    estado: 'confirmado',
    origen,
    ocupadosIds,
    creadoEn: serverTimestamp(),
  });
  await batch.commit();
  return turnoRef.id;
}

export function observarTurnosDia(nid, fecha, onData, onError) {
  const q = query(collection(db, 'negocios', nid, 'turnos'), where('fecha', '==', fecha));
  return onSnapshot(
    q,
    (snap) => onData(snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => a.inicioMin - b.inicioMin)),
    onError,
  );
}

// Devuelve Map<profesionalId, Set<slotMin>> con los casilleros ocupados de una fecha.
export async function cargarOcupados(nid, fecha) {
  const snap = await getDocs(query(collection(db, 'negocios', nid, 'ocupados'), where('fecha', '==', fecha)));
  const mapa = new Map();
  snap.forEach((d) => {
    const { profesionalId, slotMin } = d.data();
    if (!mapa.has(profesionalId)) mapa.set(profesionalId, new Set());
    mapa.get(profesionalId).add(slotMin);
  });
  return mapa;
}

// Cancelar libera los casilleros; el resto de los estados no.
export async function cambiarEstadoTurno(nid, turno, estado) {
  const batch = writeBatch(db);
  batch.update(doc(db, 'negocios', nid, 'turnos', turno.id), { estado, actualizadoEn: serverTimestamp() });
  if (estado === 'cancelado') {
    (turno.ocupadosIds || []).forEach((id) => batch.delete(doc(db, 'negocios', nid, 'ocupados', id)));
  }
  await batch.commit();
}
