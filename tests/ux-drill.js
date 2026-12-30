// Exercise the same public form on disposable Postgres in all available engines.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { execFileSync, spawn } from 'node:child_process';
import { rm } from 'node:fs/promises';
import { mkdtempSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { pool } from '../backend/src/db/database.js';
import { chromium, firefox, webkit } from 'playwright';

const url = new URL(process.env.DATABASE_URL);
assert.ok(['localhost', '127.0.0.1'].includes(url.hostname));
const name = 'hb_ux_' + randomUUID().replaceAll('-', '') + '_test';
url.pathname = '/' + name;
const env = {
  ...process.env,
  NODE_ENV: 'test',
  DATABASE_URL: url.href,
  APP_PUBLIC_URL: '',
  DUTY_PHONE: '',
  PORT: '3296',
  DEMO_PIN: '1',
  BACKUP_MIRROR_DIR: '',
};
const base = 'http://127.0.0.1:3296';
async function check(engine) {
  let home, browser;
  try {
    if (engine === firefox && process.platform === 'darwin') {
      home = mkdtempSync(join(tmpdir(), 'ptds-firefox-'));
      mkdirSync(join(home, 'Downloads'));
      mkdirSync(join(home, 'Library/Application Support/Firefox/Profiles'), { recursive: true });
    }
    browser = await engine.launch(
      home ? { env: { ...process.env, HOME: home, CFFIXED_USER_HOME: home } } : {}
    );
    const page = await browser.newPage({
      serviceWorkers: 'block',
      viewport: { width: 390, height: 844 },
      reducedMotion: 'reduce',
    });
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.route('**/*', (route) =>
      route
        .request()
        .url()
        .startsWith(base + '/')
        ? route.continue()
        : route.abort()
    );
    await page.goto(base + '/#page/public', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.querySelector('#citizen-area')?.options.length > 1);
    await page.click('#citizen-status-open');
    const panel = page.locator('#citizen-status-panel');
    await panel.locator('input[value=can_ho_tro]').check();
    await page.fill('#citizen-landmark', 'Cổng trường');
    await page.fill('#citizen-callback', '123');
    await page.keyboard.press('Tab');
    await panel.locator('.field-error').first().waitFor();
    await page.fill('#citizen-callback', '0123456789');
    assert.equal(await panel.locator('.field-error').count(), 0);
    await page.click('#citizen-area-query');
    const picker = panel.locator('.inline-area');
    const search = picker.locator('input[type=search]');
    await picker.locator('.search-glass').waitFor();
    assert.ok(await search.evaluate((el) => parseFloat(getComputedStyle(el).paddingLeft) >= 36));
    await search.fill('zzzz-not-an-area');
    await picker.getByText('Không tìm thấy tổ phù hợp.').waitFor();
    await picker.getByRole('button', { name: 'Xóa từ khóa' }).click();
    assert.equal(await search.inputValue(), '');
    const first = await page
      .locator('#citizen-area option')
      .nth(1)
      .evaluate((o) => [o.value, o.textContent]);
    await search.fill(first[1].normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd'));
    await picker.locator('.area-options button').first().click();
    assert.equal(await page.inputValue('#citizen-area'), first[0]);
    await page.click('#citizen-area-query');
    await page.keyboard.press('Escape');
    await picker.locator('.area-options').waitFor({ state: 'hidden' });
    assert.ok(await panel.isVisible());
    assert.equal(await page.inputValue('#citizen-landmark'), 'Cổng trường');
    await page.click('#people-more');
    assert.equal(await page.inputValue('#citizen-people'), '2');
    for (const width of [320, 360, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 740 });
      const sizes = await panel.evaluate((el) => [
        innerWidth,
        document.documentElement.scrollWidth,
        el.clientWidth,
        el.scrollWidth,
      ]);
      assert.ok(sizes[1] <= sizes[0] + 1 && sizes[3] <= sizes[2] + 1, engine.name() + ' ' + sizes);
    }
    // Reflow at 200% browser zoom on a 1280px display corresponds to 640 CSS px.
    await page.setViewportSize({ width: 640, height: 400 });
    await page.locator('#citizen-callback').focus();
    await page.locator('#citizen-callback').scrollIntoViewIfNeeded();
    assert.ok(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.keyboard.press('Escape');
    await panel.waitFor({ state: 'hidden' });
    await page.goto(base + '/#page/map');
    await page.click('.layers-toggle');
    await page.locator('.layer-sheet:modal #layer-areas').uncheck();
    await page.keyboard.press('Escape');
    await page.click('.layers-toggle');
    assert.equal(await page.isChecked('#layer-areas'), false);
    await page.locator('.layer-sheet button').click();
    await page.goto(base + '/#page/login');
    await page.click('#phone-login button[type=submit]');
    await page.waitForFunction(() => document.activeElement?.name === 'phone');
    await page.fill('#phone-login [name=phone]', '0123456789');
    await page.locator('#login-pin').evaluate((el) => {
      const paste = new Event('paste', { bubbles: true, cancelable: true });
      Object.defineProperty(paste, 'clipboardData', { value: { getData: () => '123 456' } });
      el.dispatchEvent(paste);
    });
    assert.equal(await page.inputValue('#login-pin'), '123456');
    assert.deepEqual(errors, []);
    console.log(engine.name(), 'OK', browser.version());
  } finally {
    await browser?.close();
    if (home) await rm(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 150 });
  }
}
let child;
await pool.query('CREATE DATABASE ' + name + ' TEMPLATE template0');
try {
  for (const task of ['db:setup:dev', 'db:seed:demo'])
    execFileSync('npm', ['run', task], { env, stdio: 'ignore' });
  child = spawn(process.execPath, ['backend/src/server.js'], {
    env,
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  await Promise.race([
    once(child.stdout, 'data'),
    once(child, 'exit').then(() => {
      throw Error('Không khởi động được máy chủ thử');
    }),
  ]);
  for (const engine of [chromium, firefox, webkit])
    if (!process.env.UX_ENGINE || process.env.UX_ENGINE === engine.name()) await check(engine);
} finally {
  if (child && child.exitCode === null) {
    const end = once(child, 'exit');
    child.kill();
    await end;
  }
  await pool.query('DROP DATABASE ' + name);
  await pool.end();
}
