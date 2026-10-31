import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { DataSection, DailyReport, Quota } from '@brevo-miniapp/contracts';
import { balanceForecast, forecastPeriod } from '../src/balance-forecast.js';
import { normalizeSmtpMetrics } from '../src/normalize.js';
import { AccountsService } from '../src/brevo.js';
const now = new Date('2026-10-15T10:00:00Z'), timezone = 'Etc/GMT-2';
const fresh = <T>(data: T): DataSection<T> => ({ data, status: 'fresh', updatedAt: now.toISOString(), error: null });
const monthly = (available = 1000): Quota => ({ regime: 'subscription', available, dailyLimit: null, prepaidAvailable: 20, renewalDate: '2026-11-01' });
const report = (requests = 100): DataSection<DailyReport> => fresh({ days: Array.from({ length: 7 }, (_, n) => ({
  date: `2026-10-${String(n + 8).padStart(2, '0')}`, currentDay: false, metrics: normalizeSmtpMetrics({ requests }), zeroFilled: [] })) });
const today = fresh(normalizeSmtpMetrics({ requests: 25 }));
test('previsió mensual: saldo API, set dies complets, reserva no sumada', () => {
  const f = balanceForecast(fresh(monthly()), report(), today, now, timezone)!;
  assert.equal(f.averagePerWeek, 700); assert.equal(f.averagePerDay, 100);
  assert.equal(f.status, 'estimated'); assert.equal(f.estimatedDate, '2026-10-25');
  assert.equal(f.source, 'smtp-requests'); assert.equal(f.renewalDate, '2026-11-01');
});
test('previsió mensual: renovació anterior i saldo zero explícit', () => {
  assert.equal(balanceForecast(fresh(monthly(5000)), report(), today, now, timezone)!.status, 'renews-first');
  assert.equal(balanceForecast(fresh(monthly(0)), report(), today, now, timezone)!.status, 'exhausted');
  assert.equal(balanceForecast(fresh({ ...monthly(), renewalDate: '2026-10-01' }), report(), today, now, timezone)!.status, 'unavailable');
});
test('previsió diària: risc només avui, sense restar els enviaments del saldo API', () => {
  const q: Quota = { regime: 'free', available: 50, dailyLimit: 300 };
  const f = balanceForecast(fresh(q), report(), today, now, timezone)!;
  assert.equal(f.status, 'daily-risk'); assert.equal(f.estimatedDate, null);
  assert.equal(balanceForecast(fresh({ ...q, available: 300 }), report(), today, now, timezone)!.status, 'daily-sufficient');
  assert.equal(balanceForecast(fresh({ ...q, available: 0 }), report(), today, now, timezone)!.status, 'exhausted');
});
test('previsió: buits, futur, dades antigues i dies parcials no inventen un ritme', () => {
  for (const invalid of [{ ...report(), status: 'stale' as const }, { ...report(), updatedAt: 'invalid' },
    { ...report(), updatedAt: '2026-10-16T10:00:00Z' }, fresh({ days: report().data!.days.slice(1) }),
    fresh({ days: report().data!.days.map((day, n) => n ? day : { ...day, currentDay: true }) }),
    fresh({ days: report().data!.days.map((day, n) => n ? day : { ...day, metrics: normalizeSmtpMetrics(null) }) })]) {
    assert.equal(balanceForecast(fresh(monthly()), invalid, today, now, timezone)!.status, 'unavailable');
  }
  assert.equal(balanceForecast(fresh(monthly()), report(0), today, now, timezone)!.status, 'no-consumption');
  assert.equal(balanceForecast(fresh({ regime: 'prepaid', available: 40, dailyLimit: null }), report(), today, now, timezone), undefined);
});
test('previsió: finestra anterior completa en canvi de mes i fus horari', () => {
  assert.deepEqual(forecastPeriod(new Date('2026-10-31T23:30:00Z'), timezone), { startDate: '2026-10-25', endDate: '2026-10-31', timezone });
});
test('previsió integrada: totals reconciliats i cache', async () => {
  let calls = 0;
  const service = new AccountsService([{ id: '1', name: 'Prova', apiKey: 'synthetic-only' }], timezone, {
    async get(_key, endpoint, query) {
      calls++;
      if (endpoint === '/v3/account') return { plan: [{ type: 'subscription', creditsType: 'sendLimit', credits: 1000, startDate: '2026-10-01', endDate: '2026-11-01' }] };
      if (endpoint === '/v3/emailCampaigns') return { count: 0, campaigns: [] };
      if (endpoint.endsWith('/reports')) return { reports: query?.endDate === '2026-10-14' ? report().data!.days.map(day => ({ date: day.date, requests: 100 })) : [] };
      return { requests: query?.endDate === '2026-10-14' ? 700 : 0 };
    },
  }, () => now.getTime());
  const snapshot = await service.snapshot();
  assert.equal(snapshot.accounts[0]!.balanceForecast!.status, 'estimated');
  const previous = calls; await service.snapshot(); assert.equal(calls, previous);
  assert.equal(snapshot.accounts[0]!.quota.data!.available, 1000);
});
test('previsió integrada: errors i totals incoherents no creen zeros ni amaguen el saldo', async () => {
  for (const mode of ['mismatch', 'failure', 'empty']) {
    const service = new AccountsService([{ id: '1', name: 'Prova', apiKey: 'synthetic-only' }], timezone, {
      async get(_key, endpoint, query) {
        if (endpoint === '/v3/account') return { plan: [{ type: 'free', creditsType: 'sendLimit', credits: 249 }] };
        if (endpoint === '/v3/emailCampaigns') return { count: 0, campaigns: [] };
        if (query?.endDate === '2026-10-14') {
          if (mode === 'failure') throw new Error('synthetic unavailable');
          return endpoint.endsWith('/reports') ? { reports: mode === 'empty' ? [] : report().data!.days.map(day => ({ date: day.date, requests: 100 })) } : { requests: mode === 'empty' ? 0 : 699 };
        }
        return endpoint.endsWith('/reports') ? { reports: [] } : { requests: 0 };
      },
    }, () => now.getTime());
    const account = (await service.snapshot()).accounts[0]!;
    assert.equal(account.quota.data!.available, 249);
    assert.equal(account.balanceForecast!.status, mode === 'empty' ? 'no-consumption' : 'unavailable');
  }
});
