import { test } from 'node:test';
import assert from 'node:assert/strict';
import { balanceForecastLabel, chartPoints, elapsedLabel, forecastLabel, number, quotaPresentation, sectionStatus, updatedLabel } from '../src/presentation';
import type { BalanceForecast } from '@brevo-miniapp/contracts';

test('previsió mensual i diària: data, renovació, risc i antiguitat diferenciats', () => {
  const f: BalanceForecast = { status: 'estimated', basis: 'monthly', source: 'smtp-requests', estimatedDate: '2026-10-25', renewalDate: '2026-11-01', averagePerDay: 100, averagePerWeek: 700, startDate: '2026-10-08', endDate: '2026-10-14', updatedAt: '2026-10-15T10:00:00Z' };
  assert.match(balanceForecastLabel(f, true), /25/);
  assert.match(balanceForecastLabel({ ...f, status: 'renews-first' }, true), /renovació arribaria abans/);
  assert.match(balanceForecastLabel({ ...f, basis: 'daily', status: 'daily-risk' }, true), /quota d’avui/);
  assert.match(balanceForecastLabel(f, false), /No disponible/);
});

test('valors desconeguts, zero i format català', () => {
  assert.equal(number(null), '—'); assert.equal(number(undefined), '—'); assert.equal(number(0), '0'); assert.equal(number(8400), '8.400');
});
test('temps transcorregut en segons, minuts, hores i dies, sense valors negatius', () => {
  assert.equal(elapsedLabel(1000, 999), 'Fa 0 s');
  assert.equal(elapsedLabel(1000, 59999), 'Fa 58 s');
  assert.equal(elapsedLabel(1000, 61000), 'Fa 1 min 0 s');
  assert.equal(elapsedLabel(1000, 136000), 'Fa 2 min 15 s');
  assert.equal(elapsedLabel(1000, 3601000), 'Fa 1 h 0 min 0 s');
  assert.equal(elapsedLabel(1000, 90062000), 'Fa 1 d 1 h 1 min 1 s');
});
test('quota Free disponible segons API; prepagament sense barra ni quota inventada', () => {
  const free = quotaPresentation({ regime: 'free', available: 285, dailyLimit: 300 });
  assert.equal(free.available, 285); assert.equal(free.fraction, .95);
  const prepaid = quotaPresentation({ regime: 'prepaid', available: 0, dailyLimit: null });
  assert.equal(prepaid.badge, 'Prepagament'); assert.equal(prepaid.fraction, null); assert.equal(prepaid.available, 0);
  assert.equal(quotaPresentation(null).available, null);
  assert.equal(quotaPresentation({ regime: 'free', available: 301, dailyLimit: 300 }).fraction, null);
});
test('saldo Free independent del dia SMTP i sense hora de reinici no verificada', () => {
  const free = quotaPresentation({ regime: 'free', available: 249, dailyLimit: 300 });
  assert.equal(free.available, 249); assert.equal(free.fraction, 249 / 300);
  assert.equal(free.title, 'Saldo disponible');
  assert.equal(free.source, 'Segons Brevo · quota de 300/dia');
  assert.match(free.note, /hora exacta no està verificada/);
  assert(!JSON.stringify(free).match(/00:00|GMT|Disponibles avui/));
  assert.equal(quotaPresentation({ regime: 'free', available: 300, dailyLimit: 300 }).available, 300);
});
test('mateix resum de saldo: Free amb prepagament destaca crèdits, pla no altera imports', () => {
  const monthly = quotaPresentation({ regime: 'subscription', available: 1200, dailyLimit: null, prepaidAvailable: 400 });
  assert.equal(monthly.available, 1200); assert.equal(monthly.fraction, null);
  assert.equal(monthly.title, 'Saldo disponible'); assert.equal(monthly.badge, 'Pla + prepagament');
  assert.match(monthly.note, /indica-ho a Configuració/); assert.notEqual(monthly.available, 1600);
  const declaredFree = quotaPresentation({ regime: 'subscription', available: 285, dailyLimit: null, prepaidAvailable: 400 }, 'free');
  assert.equal(declaredFree.available, 400); assert.equal(declaredFree.fraction, null);
  assert.equal(declaredFree.badge, 'Free · prepagament'); assert.match(declaredFree.note, /substitueix la quota Free/);
  assert.equal(quotaPresentation({ regime: 'subscription', available: 285, dailyLimit: null, prepaidAvailable: 0 }, 'free').available, 0);
  assert.equal(quotaPresentation({ regime: 'subscription', available: 285, dailyLimit: null, prepaidAvailable: null }, 'free').available, null);
  assert.equal(quotaPresentation({ regime: 'unknown', available: null, dailyLimit: null }, 'free').available, null);
  const unknownReserve = quotaPresentation({ regime: 'subscription', available: 0, dailyLimit: null, prepaidAvailable: null });
  assert.equal(unknownReserve.available, 0);
});
test('previsió: data orientativa només per prepagament fresc, absència i zero explícits', () => {
  const forecast = { status: 'estimated' as const, estimatedAt: '2026-10-23T12:00:00Z', averagePerDay: 100, observationDays: 7, updatedAt: '2026-10-17T12:00:00Z' };
  assert.match(forecastLabel('prepaid', forecast, 'Etc/GMT-2', true), /23/);
  assert.equal(forecastLabel('prepaid', forecast, 'Etc/GMT-2', false), 'No disponible');
  assert.equal(forecastLabel('free', forecast, 'Etc/GMT-2', true), 'No aplicable · quota diària');
  assert.equal(forecastLabel('prepaid', undefined, 'Etc/GMT-2', true), 'Recollint historial · mínim 7 dies');
  assert.equal(forecastLabel('prepaid', { ...forecast, status: 'exhausted', estimatedAt: null }, 'Etc/GMT-2', true), 'Crèdits esgotats');
});
test('gràfic: buits explícits, zeros reals i escala compartida', () => {
  const points = chartPoints([0, null, 20]);
  assert.equal(points[0]!.value, 0); assert.equal(points[1], null); assert.equal(points[2]!.value, 20);
  assert(points[0]!.y > points[2]!.y);
  assert(chartPoints([0, 0]).every((point) => point && Number.isFinite(point.y)));
});
test('dada antiga després d’un error local i fus de la font GMT+2', () => {
  const fresh = { data: 15, status: 'fresh' as const, updatedAt: '2026-10-01T10:00:00Z', error: null };
  assert.equal(sectionStatus(fresh), null); assert.equal(sectionStatus(fresh, true), 'Dada antiga');
  assert.equal(sectionStatus({ ...fresh, status: 'unavailable', data: null }), 'No disponible');
  assert(updatedLabel(fresh.updatedAt, 'Etc/GMT-2').includes('12:00'));
});
