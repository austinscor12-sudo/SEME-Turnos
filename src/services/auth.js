import { signInWithEmailAndPassword, signOut, sendPasswordResetEmail } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../config/firebase.js';

export const login = (email, clave) => signInWithEmailAndPassword(auth, email.trim(), clave);
export const logout = () => signOut(auth);
export const recuperarClave = (email) => sendPasswordResetEmail(auth, email.trim());

// Un usuario es dueño de un negocio (usuarios/{uid}) y/o administrador (admins/{uid}).
export async function cargarPerfil(uid) {
  const [u, a] = await Promise.all([getDoc(doc(db, 'usuarios', uid)), getDoc(doc(db, 'admins', uid))]);
  return { negocioId: u.exists() ? u.data().negocioId : null, isAdmin: a.exists() };
}
