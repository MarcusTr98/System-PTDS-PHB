// Called from browser-drill against its disposable PostgreSQL database.
import assert from 'node:assert/strict';

export async function checkWeakNetwork(browser, base) {
  const page = await browser.newPage({
    serviceWorkers: 'block',
    viewport: { width: 390, height: 844 },
  });
  try {
    const client = await page.context().newCDPSession(page);
    await client.send('Network.enable');
    await client.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 150,
      downloadThroughput: 150000,
      uploadThroughput: 75000,
      connectionType: 'cellular3g',
    });
    await page.route('**/*', (r) =>
      new URL(r.request().url()).origin === base ? r.continue() : r.abort()
    );
    const reads = new Map();
    page.on('request', (request) => {
      const path = new URL(request.url()).pathname;
      if (request.method() === 'GET') reads.set(path, (reads.get(path) ?? 0) + 1);
    });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(base + '/#page/public', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#public-home:not([hidden])');
    await page.waitForFunction(() =>
      document.getElementById('status').textContent.includes('Cập nhật lúc')
    );
    await page
      .locator('#citizen-intake-state')
      .filter({ hasText: 'Hiện chưa mở đợt nhận báo trạng thái' })
      .waitFor();
    assert.ok(await page.isDisabled('#citizen-submit'));
    await page.waitForFunction(
      () => document.getElementById('public-notices').textContent !== 'Đang tải…'
    );
    for (const path of [
      '/api/thong-bao-cong-khai',
      '/api/cong-dan/trang-thai',
      '/api/ban-do/cong-khai',
    ]) {
      assert.equal(reads.get(path), 1, path);
    }
    const palette = () => {
      const style = getComputedStyle(document.documentElement);
      return ['--ink', '--muted', '--teal', '--deep', '--line', '--paper', '--gold', '--white'].map(
        (key) => style.getPropertyValue(key).trim()
      );
    };
    const baseline = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      await baseline.addStyleTag({
        content: await (await page.request.get(base + '/style.css')).text(),
      });
      const expected = await baseline.evaluate(palette);
      assert.ok(expected.every(Boolean));
      const branding = await (await page.request.get(base + '/api/branding')).json();
      if (branding.color) expected[2] = branding.color;
      assert.deepEqual(await page.evaluate(palette), expected);
    } finally {
      await baseline.close();
    }
    await page.goto(base + '/#page/map');
    await page.waitForSelector('#map.leaflet-container');
    await page.setViewportSize({ width: 844, height: 390 });
    await page.goto(base + '/#page/login');
    await page.waitForSelector('#phone-login');
    assert.deepEqual(errors, []);
    console.log('Mạng giới hạn, chuyển trang và xoay màn hình đạt');
  } finally {
    await page.close();
  }
}
