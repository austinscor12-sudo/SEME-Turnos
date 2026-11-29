import assert from 'node:assert/strict';
import { test } from 'node:test';
import { html, esc } from '../src/utils/dom.js';
import { horariosLibres, horariosLibresMulti, slotsDeTurno, idOcupado } from '../src/services/disponibilidad.js';
import { normalizarTelefono } from '../src/utils/whatsapp.js';
import { sumarDias, hoyISO, minAHora, horaAMin, diaSemana } from '../src/utils/fechas.js';
import { slugify, colorContraste } from '../src/utils/format.js';

const negocio = { config: { intervaloMin: 30, anticipacionHoras: 2, diasMaxAnticipacion: 30 }, diasCerrados: [] };
const lunes = (() => { let f = sumarDias(hoyISO(), 7); while (diaSemana(f) !== 1) f = sumarDias(f, 1); return f; })();
const prof = (id, h) => ({ id, horarios: h });
const horario = { 1: [{ desde: '09:00', hasta: '12:00' }, { desde: '16:00', hasta: '18:00' }] };

test('escapa HTML en plantillas', () => {
  const t = html`<b>${'<img onerror=x>'}</b>`;
  assert.equal(String(t), '<b>&lt;img onerror=x&gt;</b>');
  assert.equal(esc(`"'&`), '&quot;&#39;&amp;');
});

test('horarios libres con rangos partidos', () => {
  const l = horariosLibres({ negocio, profesional: prof('a', horario), servicio: { duracionMin: 30 }, fecha: lunes });
  assert.deepEqual(l.map(minAHora), ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '16:00', '16:30', '17:00', '17:30']);
});

test('servicio de 60 min no pisa un casillero ocupado', () => {
  const ocupados = new Set([horaAMin('10:00')]);
  const l = horariosLibres({ negocio, profesional: prof('a', horario), servicio: { duracionMin: 60 }, fecha: lunes, ocupados });
  assert.ok(!l.includes(horaAMin('09:30')), '09:30 + 60 pisa 10:00');
  assert.ok(!l.includes(horaAMin('10:00')));
  assert.ok(l.includes(horaAMin('09:00')));
  assert.ok(l.includes(horaAMin('10:30')));
  assert.ok(!l.includes(horaAMin('11:30')), 'no entra antes del cierre');
});

test('duración 45 min ocupa 2 casilleros y respeta el cierre', () => {
  assert.deepEqual(slotsDeTurno(600, 45, 30), [600, 630]);
  const l = horariosLibres({ negocio, profesional: prof('a', horario), servicio: { duracionMin: 45 }, fecha: lunes });
  assert.ok(!l.includes(horaAMin('11:30')));
  assert.ok(l.includes(horaAMin('11:00')));
});

test('días cerrados y días sin horario', () => {
  const cerrado = { ...negocio, diasCerrados: [lunes] };
  assert.deepEqual(horariosLibres({ negocio: cerrado, profesional: prof('a', horario), servicio: { duracionMin: 30 }, fecha: lunes }), []);
  assert.deepEqual(horariosLibres({ negocio, profesional: prof('a', horario), servicio: { duracionMin: 30 }, fecha: sumarDias(lunes, 1) }), []);
});

test('no permite reservar fuera de la ventana', () => {
  const lejos = sumarDias(hoyISO(), 45);
  const todos = { 0: horario[1], 1: horario[1], 2: horario[1], 3: horario[1], 4: horario[1], 5: horario[1], 6: horario[1] };
  assert.deepEqual(horariosLibres({ negocio, profesional: prof('a', todos), servicio: { duracionMin: 30 }, fecha: lejos }), []);
  assert.deepEqual(horariosLibres({ negocio, profesional: prof('a', todos), servicio: { duracionMin: 30 }, fecha: sumarDias(hoyISO(), -1) }), []);
});

test('sin preferencia: une profesionales', () => {
  const a = prof('a', horario); const b = prof('b', horario);
  const mapa = new Map([['a', new Set([horaAMin('09:00')])]]);
  const r = horariosLibresMulti({ negocio, profesionales: [a, b], servicio: { duracionMin: 30 }, fecha: lunes, ocupadosMap: mapa });
  const nueve = r.find((x) => x.inicioMin === horaAMin('09:00'));
  assert.deepEqual(nueve.profesionalIds, ['b']);
  assert.deepEqual(r.find((x) => x.inicioMin === horaAMin('09:30')).profesionalIds, ['a', 'b']);
});

test('id de casillero coincide con la regla de Firestore', () => {
  assert.equal(idOcupado('abc', '2026-12-01', 600), 'abc_2026-12-01_600');
});

test('teléfonos argentinos', () => {
  assert.equal(normalizarTelefono('3794 12-3456'), '5493794123456');
  assert.equal(normalizarTelefono('03794123456'), '5493794123456');
  assert.equal(normalizarTelefono('+54 9 379 4123456'), '5493794123456');
  assert.equal(normalizarTelefono('543794123456'), '5493794123456');
});

test('utilidades varias', () => {
  assert.equal(slugify('Barbería Pérez & Hijos'), 'barberia-perez-hijos');
  assert.equal(colorContraste('#ffffff'), '#14171c');
  assert.equal(colorContraste('#136f63'), '#ffffff');
});
