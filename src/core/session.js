import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../config/firebase.js';
import { cargarPerfil } from '../services/auth.js';

const vacia = () => ({ user: null, negocioId: null, isAdmin: false });
let estado = vacia();
let lista = null;

async function resolver(user) {
  if (!user) {
    estado = vacia();
    return estado;
  }
  try {
    estado = { user, ...(await cargarPerfil(user.uid)) };
  } catch {
    estado = { user, negocioId: null, isAdmin: false };
  }
  return estado;
}

export function initSession() {
  if (!lista) {
    lista = new Promise((resolve) => {
      let primera = true;
      onAuthStateChanged(auth, async (user) => {
        await resolver(user);
        if (primera) {
          primera = false;
          resolve(estado);
        }
      });
    });
  }
  return lista;
}

export const getSession = () => estado;
export const refrescarSesion = () => resolver(auth.currentUser);
