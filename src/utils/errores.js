// Traduce errores de Firebase a mensajes claros para el usuario.
const MAPA = {
  'auth/invalid-credential': 'Email o contraseña incorrectos.',
  'auth/wrong-password': 'Email o contraseña incorrectos.',
  'auth/user-not-found': 'Email o contraseña incorrectos.',
  'auth/invalid-email': 'El email no es válido.',
  'auth/too-many-requests': 'Demasiados intentos. Esperá unos minutos y probá de nuevo.',
  'auth/email-already-in-use': 'Ya existe una cuenta con ese email.',
  'auth/weak-password': 'La contraseña tiene que tener al menos 6 caracteres.',
  'auth/network-request-failed': 'Sin conexión. Revisá tu internet e intentá otra vez.',
  'permission-denied': 'No tenés permiso para hacer esto o el horario ya fue tomado.',
  unavailable: 'No pudimos conectar con el servidor. Probá de nuevo.',
  'not-found': 'No encontramos lo que buscabas.',
};

export function mensajeError(err) {
  const code = err?.code?.replace('firestore/', '');
  return MAPA[code] || err?.message || 'Algo salió mal. Probá de nuevo.';
}
