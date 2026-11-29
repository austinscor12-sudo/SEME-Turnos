import { toISO } from './fechas.js';

const pad = (n) => String(n).padStart(2, '0');
const stamp = (iso, min) => `${iso.replaceAll('-', '')}T${pad(Math.floor(min / 60))}${pad(min % 60)}00`;
const esc = (s) => String(s || '').replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n');

// Genera y descarga un .ics (hora local flotante) para agregar el turno al calendario.
export function descargarICS({ titulo, fecha, inicioMin, finMin, lugar = '', descripcion = '' }) {
  const ahora = new Date();
  const dtstamp = `${toISO(ahora).replaceAll('-', '')}T${pad(ahora.getHours())}${pad(ahora.getMinutes())}00`;
  const lineas = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Turnero//ES',
    'BEGIN:VEVENT',
    `UID:${crypto.randomUUID()}@turnero`,
    `DTSTAMP:${dtstamp}`,
    `DTSTART:${stamp(fecha, inicioMin)}`,
    `DTEND:${stamp(fecha, finMin)}`,
    `SUMMARY:${esc(titulo)}`,
    `LOCATION:${esc(lugar)}`,
    `DESCRIPTION:${esc(descripcion)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  const blob = new Blob([lineas.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'turno.ics';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
