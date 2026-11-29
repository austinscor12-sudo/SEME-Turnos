// Fechas como string 'YYYY-MM-DD' (hora local) y horas como minutos desde las 00:00.

const pad = (n) => String(n).padStart(2, '0');
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const parseISO = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d, 12); // mediodía: evita saltos por cambios de hora
};

export const hoyISO = () => toISO(new Date());

export const sumarDias = (iso, n) => {
  const d = parseISO(iso);
  d.setDate(d.getDate() + n);
  return toISO(d);
};

export const diaSemana = (iso) => parseISO(iso).getDay();
export const diferenciaDias = (a, b) => Math.round((parseISO(b) - parseISO(a)) / 86400000);
export const minutosAhora = () => {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
};

export const minAHora = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
export const horaAMin = (s) => {
  const [h, m] = s.split(':').map(Number);
  return h * 60 + m;
};

const F_LARGA = new Intl.DateTimeFormat('es-AR', { weekday: 'long', day: 'numeric', month: 'long' });
const F_DIA = new Intl.DateTimeFormat('es-AR', { weekday: 'short' });
const F_MES = new Intl.DateTimeFormat('es-AR', { month: 'short' });
const F_FECHA = new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'long', year: 'numeric' });

export const fechaLarga = (iso) => cap(F_LARGA.format(parseISO(iso)));
export const fechaCompleta = (date) => F_FECHA.format(date);
export const partesFecha = (iso) => {
  const d = parseISO(iso);
  return { dia: F_DIA.format(d).replace('.', ''), num: d.getDate(), mes: F_MES.format(d).replace('.', '') };
};
