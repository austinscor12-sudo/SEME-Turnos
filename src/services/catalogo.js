import {
  addDoc, collection, deleteDoc, doc, getDocs, serverTimestamp, updateDoc,
} from 'firebase/firestore';
import { db } from '../config/firebase.js';

const col = (nid, sub) => collection(db, 'negocios', nid, sub);
const porNombre = (a, b) => a.nombre.localeCompare(b.nombre, 'es');

async function listar(nid, sub) {
  const snap = await getDocs(col(nid, sub));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort(porNombre);
}

async function guardar(nid, sub, { id, ...datos }) {
  const data = { ...datos, actualizadoEn: serverTimestamp() };
  if (id) {
    await updateDoc(doc(db, 'negocios', nid, sub, id), data);
    return id;
  }
  const ref = await addDoc(col(nid, sub), { ...data, creadoEn: serverTimestamp() });
  return ref.id;
}

export const listarServicios = (nid) => listar(nid, 'servicios');
export const guardarServicio = (nid, s) => guardar(nid, 'servicios', s);
export const eliminarServicio = (nid, id) => deleteDoc(doc(db, 'negocios', nid, 'servicios', id));

export const listarProfesionales = (nid) => listar(nid, 'profesionales');
export const guardarProfesional = (nid, p) => guardar(nid, 'profesionales', p);
export const eliminarProfesional = (nid, id) => deleteDoc(doc(db, 'negocios', nid, 'profesionales', id));
