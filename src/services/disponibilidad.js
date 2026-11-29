// Lógica pura de disponibilidad (sin Firebase): fácil de testear.
import { diaSemana, diferenciaDias, hoyISO, horaAMin, minutosAhora } from '../utils/fechas.js';

export const rangosDelDia = (profesional, fecha) => profesional.horarios?.[String(diaSemana(fecha))] || [];

export function profesionalTrabajaEl(negocio, profesional, fecha) {
  return !negocio.diasCerrados.includes(fecha) && rangosDelDia(profesional, fecha).length > 0;
}

// Horarios de inicio libres para un profesional y servicio en una fecha.
// `ocupados` es el Set de casilleros (minutos) ya tomados.
export function horariosLibres({ negocio, profesional, servicio, fecha, ocupados = new Set(), modoPanel = false }) {
  const { intervaloMin: iv, anticipacionHoras, diasMaxAnticipacion } = negocio.config;
  if (negocio.diasCerrados.includes(fecha)) return [];

  const dif = diferenciaDias(hoyISO(), fecha);
  if (!modoPanel && (dif < 0 || dif > diasMaxAnticipacion)) return [];

  const minimo = !modoPanel && dif === 0 ? minutosAhora() + anticipacionHoras * 60 : -1;
  const n = Math.ceil(servicio.duracionMin / iv);
  const libres = [];

  for (const r of rangosDelDia(profesional, fecha)) {
    const desde = Math.ceil(horaAMin(r.desde) / iv) * iv; // alineado a la grilla
    const hasta = horaAMin(r.hasta);
    for (let inicio = desde; inicio + n * iv <= hasta; inicio += iv) {
      if (inicio < minimo) continue;
      let libre = true;
      for (let k = 0; k < n; k++) {
        if (ocupados.has(inicio + k * iv)) { libre = false; break; }
      }
      if (libre) libres.push(inicio);
    }
  }
  return libres;
}

// Para "sin preferencia": une los horarios de varios profesionales.
// Devuelve [{ inicioMin, profesionalIds: [...] }] ordenado por hora.
export function horariosLibresMulti({ negocio, profesionales, servicio, fecha, ocupadosMap }) {
  const porHora = new Map();
  for (const p of profesionales) {
    const libres = horariosLibres({ negocio, profesional: p, servicio, fecha, ocupados: ocupadosMap.get(p.id) || new Set() });
    for (const h of libres) {
      if (!porHora.has(h)) porHora.set(h, []);
      porHora.get(h).push(p.id);
    }
  }
  return [...porHora.entries()].sort((a, b) => a[0] - b[0]).map(([inicioMin, profesionalIds]) => ({ inicioMin, profesionalIds }));
}

// Anti doble-reserva: cada "casillero" de la grilla es un documento con ID determinístico
// (profesional_fecha_minuto). Las reglas solo permiten CREAR (nunca pisar), así que si dos
// personas reservan el mismo horario, el batch de la segunda falla de forma atómica.
export const idOcupado = (profId, fecha, slotMin) => `${profId}_${fecha}_${slotMin}`;

export function slotsDeTurno(inicioMin, duracionMin, intervalo) {
  const n = Math.ceil(duracionMin / intervalo);
  return Array.from({ length: n }, (_, k) => inicioMin + k * intervalo);
}
