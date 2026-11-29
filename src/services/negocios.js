import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '../config/firebase.js';
import { CONFIG_DEFAULT, COLOR_DEFAULT } from '../config/constants.js';

export function normalizarNegocio(n) {
  return {
    ...n,
    config: { ...CONFIG_DEFAULT, ...(n.config || {}) },
    diasCerrados: n.diasCerrados || [],
    colorPrimario: n.colorPrimario || COLOR_DEFAULT,
  };
}

export async function obtenerNegocio(id) {
  const snap = await getDoc(doc(db, 'negocios', id));
  return snap.exists() ? normalizarNegocio({ id: snap.id, ...snap.data() }) : null;
}

export const actualizarNegocio = (id, datos) => updateDoc(doc(db, 'negocios', id), datos);

// Estado efectivo de la suscripción. Las reglas de Firestore aplican la misma lógica
// (estado == 'activo' && vencimiento > ahora), así que esto es solo para mostrarlo.
export function estadoSuscripcion(n) {
  const vence = n.vencimiento?.toDate?.() ?? null;
  const ahora = new Date();
  const dias = vence ? Math.ceil((vence - ahora) / 86400000) : -1;
  const operativo = n.estado === 'activo' && !!vence && vence > ahora;

  let estado = 'activo';
  if (n.estado === 'pausado') estado = 'pausado';
  else if (!operativo) estado = 'vencido';
  else if (dias <= 7) estado = 'por-vencer';

  return { operativo, estado, dias, vence };
}
