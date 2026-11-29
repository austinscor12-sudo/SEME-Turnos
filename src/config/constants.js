// Todo lo que sea "configuración del producto" vive acá.

export const APP_NAME = 'SEME Turnos';
export const BRAND_OWNER = 'SEME STUDIO';
export const LEGAL_CIUDAD = 'Corrientes, Argentina';
export const LEGAL_EMAIL = import.meta.env.VITE_LEGAL_EMAIL || 'contacto@semestudio.com';
export const ADMIN_WHATSAPP = import.meta.env.VITE_ADMIN_WHATSAPP || '';
export const LINK_PAGO = import.meta.env.VITE_LINK_PAGO || '';

// Rutas del sistema: no se pueden usar como link de un negocio.
export const SLUGS_RESERVADOS = [
  'login', 'panel', 'admin', 'terminos', 'privacidad',
  'assets', 'api', 'app', 'www', 'favicon.svg', 'robots.txt', 'sitemap.xml', '404',
];

// Orden de visualización: lunes a domingo. `n` coincide con Date.getDay().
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
  intervaloMin: 30, // grilla de horarios
  anticipacionHoras: 2, // mínimo de anticipación para reservar
  diasMaxAnticipacion: 30, // hasta cuántos días adelante se puede reservar
};

export const HORARIO_DEFAULT = {
  1: [{ desde: '09:00', hasta: '13:00' }, { desde: '16:00', hasta: '20:00' }],
  2: [{ desde: '09:00', hasta: '13:00' }, { desde: '16:00', hasta: '20:00' }],
  3: [{ desde: '09:00', hasta: '13:00' }, { desde: '16:00', hasta: '20:00' }],
  4: [{ desde: '09:00', hasta: '13:00' }, { desde: '16:00', hasta: '20:00' }],
  5: [{ desde: '09:00', hasta: '13:00' }, { desde: '16:00', hasta: '20:00' }],
  6: [{ desde: '09:00', hasta: '13:00' }],
};

// Rubros: el producto es el mismo, cambian los servicios de ejemplo.
export const RUBROS = {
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
      { nombre: 'Corte', duracionMin: 30, precio: 10000 },
      { nombre: 'Brushing', duracionMin: 60, precio: 9000 },
      { nombre: 'Color', duracionMin: 90, precio: 28000 },
    ],
  },
  estetica: {
    label: 'Estética',
    servicios: [
      { nombre: 'Perfilado de cejas', duracionMin: 30, precio: 7000 },
      { nombre: 'Uñas semipermanentes', duracionMin: 60, precio: 15000 },
      { nombre: 'Pestañas', duracionMin: 90, precio: 22000 },
    ],
  },
  otro: { label: 'Otro rubro', servicios: [] },
};