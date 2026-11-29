import { deleteApp, initializeApp } from 'firebase/app';
import { createUserWithEmailAndPassword, getAuth, sendPasswordResetEmail, signOut } from 'firebase/auth';
import {
  collection, doc, getDoc, getDocs, serverTimestamp, Timestamp, updateDoc, writeBatch,
} from 'firebase/firestore';
import { auth, db, firebaseConfig } from '../config/firebase.js';
import {
  COLOR_DEFAULT, CONFIG_DEFAULT, HORARIO_DEFAULT, RUBROS, SLUGS_RESERVADOS,
} from '../config/constants.js';
import { normalizarNegocio } from './negocios.js';

// Crear un usuario con la app principal te desloguearía a vos (admin).
// Por eso se usa una instancia secundaria de Firebase solo para el alta.
async function crearUsuarioAuth(email, clave) {
  const sec = initializeApp(firebaseConfig, `alta-${Date.now()}`);
  try {
    const a = getAuth(sec);
    const cred = await createUserWithEmailAndPassword(a, email, clave);
    await signOut(a);
    return cred.user.uid;
  } finally {
    await deleteApp(sec);
  }
}

export async function listarNegocios() {
  const [negocios, usuarios] = await Promise.all([
    getDocs(collection(db, 'negocios')),
    getDocs(collection(db, 'usuarios')),
  ]);
  const emails = new Map();
  usuarios.forEach((u) => emails.set(u.data().negocioId, u.data().email));
  return negocios.docs
    .map((d) => ({ ...normalizarNegocio({ id: d.id, ...d.data() }), emailDueno: emails.get(d.id) || '' }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}

export async function altaNegocio({ slug, nombre, rubro, whatsapp, email, clave, dias, ejemplo }) {
  if (SLUGS_RESERVADOS.includes(slug)) throw new Error('Ese link está reservado por el sistema');
  if ((await getDoc(doc(db, 'negocios', slug))).exists()) throw new Error('Ya existe un negocio con ese link');

  const uid = await crearUsuarioAuth(email, clave);
  const batch = writeBatch(db);

  batch.set(doc(db, 'negocios', slug), {
    nombre,
    rubro,
    whatsapp,
    direccion: '',
    descripcion: '',
    colorPrimario: COLOR_DEFAULT,
    config: CONFIG_DEFAULT,
    diasCerrados: [],
    ownerUid: uid,
    estado: 'activo',
    vencimiento: Timestamp.fromDate(new Date(Date.now() + dias * 86400000)),
    creadoEn: serverTimestamp(),
  });
  batch.set(doc(db, 'usuarios', uid), { negocioId: slug, email, rol: 'owner', creadoEn: serverTimestamp() });

  if (ejemplo) {
    const ids = [];
    for (const s of RUBROS[rubro]?.servicios || []) {
      const ref = doc(collection(db, 'negocios', slug, 'servicios'));
      ids.push(ref.id);
      batch.set(ref, { ...s, activo: true, creadoEn: serverTimestamp() });
    }
    batch.set(doc(collection(db, 'negocios', slug, 'profesionales')), {
      nombre: 'Profesional 1',
      activo: true,
      serviciosIds: ids,
      horarios: HORARIO_DEFAULT,
      creadoEn: serverTimestamp(),
    });
  }

  await batch.commit();
  return { uid, slug };
}

export const cambiarEstadoNegocio = (id, estado) => updateDoc(doc(db, 'negocios', id), { estado });

// Suma días desde hoy o desde el vencimiento actual (lo que sea mayor) y reactiva.
export async function extenderSuscripcion(negocio, dias) {
  const actual = negocio.vencimiento?.toDate?.() ?? new Date(0);
  const base = actual > new Date() ? actual : new Date();
  const nuevo = new Date(base.getTime() + dias * 86400000);
  await updateDoc(doc(db, 'negocios', negocio.id), { vencimiento: Timestamp.fromDate(nuevo), estado: 'activo' });
  return nuevo;
}

export const fijarVencimiento = (id, fechaISO) =>
  updateDoc(doc(db, 'negocios', id), {
    vencimiento: Timestamp.fromDate(new Date(`${fechaISO}T23:59:59`)),
    estado: 'activo',
  });

export const enviarResetClave = (email) => sendPasswordResetEmail(auth, email);
