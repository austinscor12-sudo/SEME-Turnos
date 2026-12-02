export const APP_NAME = 'SEME Turnos';
export const BRAND_OWNER = 'SEME STUDIO';
export const LEGAL_CIUDAD = 'Corrientes, Argentina';
export const LEGAL_EMAIL = import.meta.env.VITE_LEGAL_EMAIL || 'contacto@semestudio.com';
export const ADMIN_WHATSAPP = import.meta.env.VITE_ADMIN_WHATSAPP || '';
export const LINK_PAGO = import.meta.env.VITE_LINK_PAGO || '';

// Se activa automáticamente en diciembre (mes 11 en JS).
export const MODO_NAVIDAD = new Date().getMonth() === 11;

export const SLUGS_RESERVADOS = [
  'login', 'panel', 'admin', 'terminos', 'privacidad',
  'assets', 'api', 'app', 'www', 'favicon.svg', 'robots.txt', 'sitemap.xml', '404',
];

export const DIAS = [
  { n: 1, corto: 'Lun', largo: 'Lunes' },
  { n: 2, corto: 'Mar', largo: 'Martes' },
  { n: 3, corto: 'Mié', largo: 'Miércoles' },
  { n: 4, corto: 'Jue', largo: 'Jueves' },
  { n: 5, corto: 'Vie', largo: 'Viernes' },
  { n: 6, corto: 'Sáb', largo: 'Sábado' },
  { n: 0, corto: 'Dom', largo: 'Domingo' },
];

export const ESTADOS_TURNO = {
  confirmado: { label: 'Confirmado', tone: 'info' },
  completado: { label: 'Atendido', tone: 'ok' },
  ausente: { label: 'No vino', tone: 'warn' },
  cancelado: { label: 'Cancelado', tone: 'muted' },
};

export const COLOR_DEFAULT = '#136f63';

export const CONFIG_DEFAULT = {
  intervaloMin: 30,
  anticipacionHoras: 2,
  diasMaxAnticipacion: 30,
};

export const HORARIO_DEFAULT = {
  1: [{ desde: '09:00', hasta: '13:00' }, { desde: '16:00', hasta: '20:00' }],
  2: [{ desde: '09:00', hasta: '13:00' }, { desde: '16:00', hasta: '20:00' }],
  3: [{ desde: '09:00', hasta: '13:00' }, { desde: '16:00', hasta: '20:00' }],
  4: [{ desde: '09:00', hasta: '13:00' }, { desde: '16:00', hasta: '20:00' }],
  5: [{ desde: '09:00', hasta: '13:00' }, { desde: '16:00', hasta: '20:00' }],
  6: [{ desde: '09:00', hasta: '13:00' }],
};

export const RUBROS = {
  estetica: {
    label: 'Estética, uñas y pestañas',
    servicios: [
      { nombre: 'Uñas semipermanentes', duracionMin: 60, precio: 15000 },
      { nombre: 'Perfilado y laminado de cejas', duracionMin: 45, precio: 11000 },
      { nombre: 'Lifting / Extensión de pestañas', duracionMin: 90, precio: 22000 },
    ],
  },
  barberia: {
    label: 'Barbería',
    servicios: [
      { nombre: 'Corte', duracionMin: 30, precio: 9000 },
      { nombre: 'Barba', duracionMin: 30, precio: 6000 },
      { nombre: 'Corte y barba', duracionMin: 60, precio: 14000 },
    ],
  },
  peluqueria: {
    label: 'Peluquería',
    servicios: [
      { nombre: 'Corte y lavado', duracionMin: 45, precio: 12000 },
      { nombre: 'Brushing / Nutrición', duracionMin: 60, precio: 14000 },
      { nombre: 'Color / Balayage', duracionMin: 120, precio: 35000 },
    ],
  },
  consultorio: {
    label: 'Consultorio / Bienestar',
    servicios: [
      { nombre: 'Consulta inicial', duracionMin: 45, precio: 18000 },
      { nombre: 'Sesión de seguimiento', duracionMin: 30, precio: 15000 },
      { nombre: 'Masaje descontracturante', duracionMin: 60, precio: 20000 },
    ],
  },
  mascotas: {
    label: 'Peluquería canina / Veterinaria',
    servicios: [
      { nombre: 'Baño y corte (perro chico)', duracionMin: 60, precio: 16000 },
      { nombre: 'Baño y corte (perro mediano/grande)', duracionMin: 90, precio: 22000 },
      { nombre: 'Consulta general', duracionMin: 30, precio: 14000 },
    ],
  },
  canchas: {
    label: 'Canchas / Alquiler por hora',
    servicios: [
      { nombre: 'Turno 1 hora', duracionMin: 60, precio: 20000 },
      { nombre: 'Turno 1 hora y media', duracionMin: 90, precio: 28000 },
    ],
  },
  otro: { label: 'Otro rubro', servicios: [] },
};