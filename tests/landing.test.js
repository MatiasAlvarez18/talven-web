import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateScopeSelection } from '../js/components/scopeDiagnostic.js';
import { buildWhatsAppUrl } from '../js/utils/whatsapp.js';
import { formatARS } from '../js/utils/format.js';

test('clasifica la selección del evaluador de alcance', () => {
  const statusOf = (...ids) => evaluateScopeSelection(new Set(ids)).status;
  assert.equal(statusOf(), 'idle');
  assert.equal(statusOf('stock-disperso'), 'fit');
  assert.equal(statusOf('stock-disperso', 'redes-pauta'), 'partial');
  assert.equal(statusOf('redes-pauta'), 'out');
});

test('recomienda cada pilar una sola vez', () => {
  const { matchedPillars } = evaluateScopeSelection(new Set(['stock-disperso', 'reportes-claros']));
  assert.deepEqual(matchedPillars.map((pillar) => pillar.id), ['gestion']);
});

test('arma enlaces de WhatsApp codificados', () => {
  assert.equal(buildWhatsAppUrl('Hola & chau', '+54 9 11'), 'https://wa.me/54911?text=Hola%20%26%20chau');
  assert.match(buildWhatsAppUrl('  '), /^https:\/\/wa\.me\/\d+\?text=Hola/);
});

test('formatea pesos argentinos', () => {
  assert.equal(formatARS(1234567.4), '$ 1.234.567');
  assert.equal(formatARS('no es número'), '$ 0');
});
