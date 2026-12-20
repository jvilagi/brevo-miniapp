import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

// Comprovació pública, sense contrasenya ni accés als fitxers privats.
const origin = process.env['DEPLOY_CHECK_ORIGIN'];
assert(origin, 'Defineix DEPLOY_CHECK_ORIGIN amb el teu origen HTTPS.');
assert.equal(new URL(origin).protocol, 'https:');
assert.equal(new URL(origin).origin, origin);
const { chromium } = await import(process.env['PLAYWRIGHT_MODULE_PATH'] ?? 'playwright');
const output = fileURLToPath(new URL('../test-results/deploy/', import.meta.url));
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ headless: true,
  ...(process.env['CHROME_EXECUTABLE'] ? { executablePath: process.env['CHROME_EXECUTABLE'] } : {}),
});
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const publicResponse = await context.request.get(`${origin}/api/public/credits`, { headers: { Origin: 'https://widget.example.test' } });
  assert.equal(publicResponse.status(), 200);
  assert.equal(publicResponse.headers()['access-control-allow-origin'], '*');
  assert.equal(publicResponse.headers()['access-control-allow-credentials'], undefined);
  assert.equal(publicResponse.headers()['cache-control'], 'no-store');
  const credits = await publicResponse.json();
  assert.deepEqual(Object.keys(credits), ['accounts']);
  for (const account of credits.accounts) {
    assert.deepEqual(Object.keys(account).sort(), ['id', 'credits', 'quota', 'balance_type', 'status', 'updated_at'].sort());
    assert(['fresh', 'unavailable'].includes(account.status));
    assert(account.credits === null || Number.isSafeInteger(account.credits) && account.credits >= 0);
  }
  const widget = await context.newPage();
  await widget.route('https://widget.example.test/', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Widget test</title>' }));
  await widget.goto('https://widget.example.test/');
  const crossOrigin = await widget.evaluate(async origin => {
    const response = await fetch(`${origin}/api/public/credits`, { mode: 'cors', credentials: 'omit' });
    const body = await response.json();
    return { status: response.status, keys: Object.keys(body), accounts: body.accounts.length };
  }, origin);
  assert.equal(crossOrigin.status, 200);
  assert.deepEqual(crossOrigin.keys, ['accounts']);
  assert.equal(crossOrigin.accounts, credits.accounts.length);
  await widget.close();
  for (const [method, path] of [
    ['GET', '/api/accounts'], ['GET', '/api/settings/accounts'], ['GET', '/api/workspace'], ['GET', '/api/workspace/accounts/1/senders'],
    ['POST', '/api/auth/password'], ['POST', '/api/settings/accounts'], ['POST', '/api/workspace/accounts'],
    ['POST', '/api/workspace/accounts/1'], ['POST', '/api/workspace/accounts/1/disconnect'], ['POST', '/api/workspace/order'],
    ['POST', '/api/workspace/alerts'], ['POST', '/api/workspace/alerts/test'], ['POST', '/api/workspace/push/key'],
    ['POST', '/api/workspace/push/subscribe'], ['POST', '/api/workspace/push/unsubscribe'],
  ]) {
    const response = await context.request.fetch(`${origin}${path}`, { method,
      headers: { Origin: origin, 'X-App-Request': '1' }, ...(method === 'POST' ? { data: {} } : {}),
    });
    assert.equal(response.status(), 401, path);
    assert.equal(response.headers()['access-control-allow-origin'], undefined, path);
    assert.equal(response.headers()['cache-control'], 'no-store', path);
  }
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const response = await page.goto(origin);
  assert.equal(response.status(), 200);
  await page.getByRole('heading', { name: 'Benvingut' }).waitFor();
  assert.equal(await page.locator('.login-intro').count(), 0);
  await page.locator('.brand-symbol').waitFor();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  const result = await page.evaluate(async () => {
    const manifest = await (await fetch('/manifest.webmanifest')).json();
    const session = await (await fetch('/api/auth/session', { cache: 'no-store' })).json();
    const privateStatus = (await fetch('/api/accounts', { cache: 'no-store' })).status;
    const cacheFiles = [];
    for (const key of await caches.keys()) {
      for (const request of await (await caches.open(key)).keys()) cacheFiles.push(new URL(request.url).pathname);
    }
    return { manifest, session, privateStatus, cacheFiles,
      persistentData: localStorage.length + sessionStorage.length,
      overflow: document.documentElement.scrollWidth > innerWidth,
      worker: navigator.serviceWorker.controller.scriptURL,
    };
  });
  assert.deepEqual(result.session, { authenticated: false, configured: true });
  assert.equal(result.privateStatus, 401);
  assert.equal(result.manifest.display, 'standalone');
  assert.equal(result.manifest.start_url, '/');
  assert.equal(result.manifest.theme_color, '#0b996f');
  assert.equal(result.manifest.background_color, '#ffffff');
  assert(result.cacheFiles.includes('/brand/miniapp-mark.svg'));
  assert(!result.cacheFiles.some((path) => /brevo-(?:mark|wordmark)/.test(path)));
  assert(result.cacheFiles.includes('/index.html'));
  assert(!result.cacheFiles.some((path) => path.startsWith('/api/')));
  assert.equal(result.persistentData, 0);
  assert.equal(result.overflow, false);
  assert.equal(result.worker, `${origin}/sw.js`);
  for (const icon of result.manifest.icons) {
    const response = await context.request.get(`${origin}${icon.src}`);
    assert.equal(response.status(), 200);
    assert.equal(response.headers()['content-type'], 'image/png');
  }
  await page.screenshot({ path: join(output, 'https-login-mobile.png'), fullPage: true });
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('heading', { name: 'No podem connectar' }).waitFor();
  const offlineApi = await page.evaluate(async () => {
    try { await fetch('/api/accounts'); return false; } catch { return true; }
  });
  assert.equal(offlineApi, true);
  await context.setOffline(false);
  await page.getByRole('heading', { name: 'Benvingut' }).waitFor();
  const recovery = await page.goto(`${origin}/?recovery=1`);
  assert.equal(recovery.status(), 200);
  await page.getByRole('heading', { name: 'Benvingut' }).waitFor();
  assert(await page.evaluate(async () => {
    for (const key of await caches.keys()) for (const request of await (await caches.open(key)).keys()) {
      if (new URL(request.url).search || new URL(request.url).pathname.startsWith('/api/')) return false;
    }
    return true;
  }), 'Recuperació i API excloses de la cache');
  assert.deepEqual(errors, []);
  console.info('Desplegament HTTPS: crèdits públics amb CORS, 15 rutes privades protegides, manifest, icones, service worker, offline estàtic i represa correctes.');
  await context.close();
} finally { await browser.close(); }
