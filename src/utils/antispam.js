const CLAVE_HISTORIAL = 'seme_turnos:rate_limit';
const COOLDOWN_MS = 45 * 1000;
const VENTANA_MS = 60 * 60 * 1000;
const MAX_POR_HORA = 3;

function leerMarcas() {
  try {
    const ahora = Date.now();
    const raw = JSON.parse(localStorage.getItem(CLAVE_HISTORIAL)) || [];
    return Array.isArray(raw) ? raw.filter((t) => typeof t === 'number' && ahora - t < VENTANA_MS) : [];
  } catch {
    return [];
  }
}

export function verificarLimiteReserva() {
  const marcas = leerMarcas();
  if (!marcas.length) return '';

  const ahora = Date.now();
  const ultima = marcas[marcas.length - 1];
  const faltaSeg = Math.ceil((COOLDOWN_MS - (ahora - ultima)) / 1000);
  if (faltaSeg > 0) {
    return `Esperá ${faltaSeg} segundos antes de hacer otra reserva.`;
  }

  if (marcas.length >= MAX_POR_HORA) {
    return 'Alcanzaste el límite de 3 reservas por hora desde este dispositivo. Si necesitás otro turno, escribinos por WhatsApp.';
  }

  return '';
}

export function registrarReservaExitosa() {
  try {
    const marcas = leerMarcas();
    marcas.push(Date.now());
    localStorage.setItem(CLAVE_HISTORIAL, JSON.stringify(marcas));
  } catch { /* modo privado */ }
}