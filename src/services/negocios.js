import { doc, getDoc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db } from '../config/firebase.js';
import { CONFIG_DEFAULT, COLOR_DEFAULT } from '../config/constants.js';

export function normalizarNegocio(n) {
  return {
    ...n,
    config: { ...CONFIG_DEFAULT, ...(n.config || {}) },
    diasCerrados: n.diasCerrados || [],
    colorPrimario: n.colorPrimario || COLOR_DEFAULT,
    logoUrl: n.logoUrl || '',
    portadaUrl: n.portadaUrl || '',
    acuerdo: n.acuerdo || '',
    montoCobrado: n.montoCobrado ?? '',
    esPrueba: Boolean(n.esPrueba),
  };
}

export async function obtenerNegocio(id) {
  const snap = await getDoc(doc(db, 'negocios', id));
  return snap.exists() ? normalizarNegocio({ id: snap.id, ...snap.data() }) : null;
}

export const actualizarNegocio = (id, datos) => updateDoc(doc(db, 'negocios', id), datos);

// Registra actividad del dueño en su panel (máximo 1 escritura cada 10 min por sesión).
export async function registrarAccesoPanel(id) {
  const key = `seme_ping:${id}`;
  const ultimo = Number(sessionStorage.getItem(key) || 0);
  if (Date.now() - ultimo < 600000) return;
  try {
    await updateDoc(doc(db, 'negocios', id), { ultimoAcceso: serverTimestamp() });
    sessionStorage.setItem(key, String(Date.now()));
  } catch { /* sin impacto si falla */ }
}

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