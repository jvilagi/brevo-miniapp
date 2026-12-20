import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PublicCreditsService } from '../src/public-credits.js';
import { buildApp } from '../src/app.js';
import { AccountsService, type BrevoReader } from '../src/brevo.js';
import type { DataSection, Quota } from '@brevo-miniapp/contracts';
import type { PrivateConfig } from '../src/private-config.js';

const instant = Date.parse('2026-12-01T10:00:00Z');
const accounts = [{ id: '1', name: 'private-name-canary', apiKey: 'synthetic-credential-canary' },
  { id: '2', name: 'other-private-name-canary', apiKey: 'synthetic-other-credential-canary' }];
const sources = () => accounts.map(account => ({ ...account, plan: 'auto' as const }));
const config: PrivateConfig = { accounts, auth: null, origin: 'https://miniapp.example.test', timezone: 'UTC', production: false };
function row(id = '1', available = 70, time = instant): { id: string; quota: DataSection<Quota> } {
  return { id, quota: { status: 'fresh', data: { regime: 'free', available, dailyLimit: 300 }, updatedAt: new Date(time).toISOString(), error: null } };
}

test('públic: projecció mínima, sense sessió, CORS només en aquesta ruta i mètodes de lectura', async t => {
  const service = new AccountsService(accounts, 'UTC', { async get() {
    return { email: 'private-email-canary', plan: [{ type: 'free', creditsType: 'sendLimit', credits: 291 }] };
  } });
  const app = await buildApp({ privateConfig: config, quotaReader: () => service.quotas() });
  t.after(() => app.close());
  const result = await app.inject({ url: '/api/public/credits', headers: { origin: 'https://widget.example.test' } });
  assert.equal(result.statusCode, 200);
  assert.match(String(result.headers['content-type']), /application\/json/);
  assert.equal(result.headers['access-control-allow-origin'], '*');
  assert.equal(result.headers['access-control-allow-credentials'], undefined);
  assert.equal(result.headers['set-cookie'], undefined);
  assert.equal(result.headers['cache-control'], 'no-store');
  assert.deepEqual(Object.keys(result.json()), ['accounts']);
  for (const account of result.json().accounts) {
    assert.deepEqual(Object.keys(account).sort(), ['id', 'credits', 'quota', 'balance_type', 'status', 'updated_at'].sort());
    assert.equal(account.credits, 291); assert.equal(account.quota, 300); assert.equal(account.status, 'fresh');
    assert(Number.isFinite(Date.parse(account.updated_at)));
  }
  assert(!result.body.includes('canary'));
  for (const url of ['/api/accounts', '/api/settings/accounts']) {
    const privateResult = await app.inject({ url, headers: { origin: 'https://widget.example.test' } });
    assert.equal(privateResult.statusCode, 401);
    assert.equal(privateResult.headers['access-control-allow-origin'], undefined);
  }
  const preflight = await app.inject({ method: 'OPTIONS', url: '/api/public/credits', headers: {
    origin: 'https://widget.example.test', 'access-control-request-method': 'GET',
  } });
  assert.equal(preflight.statusCode, 204); assert.equal(preflight.headers['access-control-allow-origin'], '*');
  assert.equal(preflight.headers['access-control-allow-methods'], 'GET, HEAD, OPTIONS');
  assert.equal(preflight.headers['access-control-allow-headers'], 'Accept, Content-Type');
  const head = await app.inject({ method: 'HEAD', url: '/api/public/credits' });
  assert.equal(head.statusCode, 200); assert.equal(head.body, '');
  for (const method of ['POST', 'PUT', 'PATCH', 'DELETE'] as const) assert.equal((await app.inject({ method, url: '/api/public/credits' })).statusCode, 404);
  assert.equal((await app.inject('/api/public/credits?apiKey=canary')).statusCode, 400);
  assert.equal((await app.inject('/api/public/credits/other')).statusCode, 404);
});

test('públic: cache de tres minuts i lectures simultànies agrupades', async () => {
  let now = instant, calls = 0;
  const service = new PublicCreditsService(sources, async () => { calls++; await Promise.resolve(); return [row('1', 70, now), row('2', 42, now)]; }, () => now);
  const results = await Promise.all(Array.from({ length: 20 }, () => service.snapshot()));
  assert.equal(calls, 1); assert(results.every(result => result.accounts[0]!.credits === 70));
  now += 179_999; await service.snapshot(); assert.equal(calls, 1);
  now++; const refreshed = await service.snapshot(); assert.equal(calls, 2);
  assert.equal(refreshed.accounts[0]!.updated_at, new Date(now).toISOString());
});

test('públic: mateix saldo actiu que MiniApp, reserva separada i quota mensual desconeguda', async () => {
  let plan: 'auto' | 'free' = 'auto';
  const source = () => [{ id: '1', apiKey: 'synthetic', plan }];
  const subscription = { id: '1', quota: { ...row().quota,
    data: { regime: 'subscription' as const, available: 1700, prepaidAvailable: 45, dailyLimit: null, renewalDate: '2026-12-27' } } };
  const service = new PublicCreditsService(source, async () => [subscription], () => instant);
  assert.deepEqual((await service.snapshot()).accounts[0], { id: '1', credits: 1700, quota: null,
    balance_type: 'subscription', status: 'fresh', updated_at: new Date(instant).toISOString() });
  plan = 'free';
  const prepaid = (await service.snapshot()).accounts[0]!;
  assert.equal(prepaid.credits, 45); assert.equal(prepaid.balance_type, 'prepaid'); assert.equal(prepaid.quota, null);
  subscription.quota.data.prepaidAvailable = 0;
  const zero = await new PublicCreditsService(source, async () => [subscription], () => instant).snapshot();
  assert.equal(zero.accounts[0]!.credits, 0); assert.equal(zero.accounts[0]!.status, 'fresh');
});

test('públic: errors, dades antigues i desconegudes són null, amb reintent limitat a un minut', async () => {
  let now = instant, calls = 0, fail = true;
  const service = new PublicCreditsService(sources, async () => { calls++; if (fail) throw new Error('private-error-canary'); return [row('1', 0, now)]; }, () => now);
  const unavailable = await service.snapshot();
  assert(unavailable.accounts.every(account => account.credits === null && account.quota === null && account.updated_at === null && account.status === 'unavailable'));
  assert(!JSON.stringify(unavailable).includes('canary'));
  now += 59_999; await service.snapshot(); assert.equal(calls, 1);
  now++; fail = false; const recovered = await service.snapshot(); assert.equal(calls, 2);
  assert.equal(recovered.accounts[0]!.credits, 0); assert.equal(recovered.accounts[0]!.status, 'fresh');
  for (const quota of [
    { ...row().quota, status: 'stale' as const },
    { ...row().quota, updatedAt: new Date(instant - 300_000).toISOString() },
    { ...row().quota, updatedAt: new Date(instant + 1).toISOString() },
    { ...row().quota, data: { regime: 'unknown' as const, available: null, dailyLimit: null } },
    { ...row().quota, updatedAt: 'bad-date' },
  ]) {
    const result = await new PublicCreditsService(sources, async () => [{ id: '1', quota }], () => instant).snapshot();
    assert.equal(result.accounts[0]!.credits, null); assert.equal(result.accounts[0]!.status, 'unavailable');
  }
});

test('públic: caducitat mai allarga una dada més de cinc minuts', async () => {
  let now = instant, calls = 0;
  const service = new PublicCreditsService(sources, async () => { calls++; return [row('1', 70, instant - 250_000)]; }, () => now);
  assert.equal((await service.snapshot()).accounts[0]!.credits, 70);
  now += 50_000;
  assert.equal((await service.snapshot()).accounts[0]!.credits, null); assert.equal(calls, 2);
});

test('públic: canvi de clau, pla o desconnexió invalida la cache i una lectura en curs', async () => {
  let key: string | null = 'first-synthetic';
  const source = () => [{ id: '1', apiKey: key, plan: 'auto' as const }];
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  const service = new PublicCreditsService(source, async () => { await gate; return [row()]; }, () => instant);
  const reading = service.snapshot();
  key = 'replacement-synthetic'; release();
  await assert.rejects(reading);
  assert.equal((await service.snapshot()).accounts[0]!.credits, 70);
  key = null;
  assert.deepEqual(await service.snapshot(), { accounts: [] });
});

test('públic: reutilitza quotes i cache existents, sense consultar informes ni emetre avisos', async () => {
  let calls = 0;
  const reader: BrevoReader = { async get(_key, endpoint) {
    calls++; assert.equal(endpoint, '/v3/account');
    return { plan: [{ type: 'payAsYouGo', creditsType: 'sendLimit', credits: 900 }] };
  } };
  const accountsService = new AccountsService(accounts, 'UTC', reader, () => instant);
  await accountsService.quotas(); // Lectura prèvia del monitor/app.
  const publicService = new PublicCreditsService(sources, () => accountsService.quotas(), () => instant);
  await Promise.all([publicService.snapshot(), accountsService.quotas()]);
  assert.equal(calls, 2);
  assert.equal((await publicService.snapshot()).accounts[0]!.balance_type, 'prepaid');
});

test('públic: servei no configurat respon 503 genèric amb CORS', async t => {
  const app = await buildApp(); t.after(() => app.close());
  const result = await app.inject('/api/public/credits');
  assert.equal(result.statusCode, 503);
  assert.equal(result.headers['access-control-allow-origin'], '*');
  assert.deepEqual(result.json(), { error: 'CREDITS_UNAVAILABLE' });
});
