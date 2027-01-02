import { scanQr } from './scan-qr.js';
import assert from 'node:assert/strict';
import { unzipSync, strFromU8 } from 'fflate';
import { readFile } from 'node:fs/promises';
export async function checkContest({ ctx, base }) {
  const p = await ctx.newPage();
  p.setDefaultTimeout(5000);
  await p.route('**/*', (route) =>
    route.request().url().startsWith(base) ? route.continue() : route.abort()
  );
  try {
    await p.route('https://server.arcgisonline.com/**', (route) =>
      route.fulfill({
        contentType: 'image/png',
        body: Buffer.from(
          'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=',
          'base64'
        ),
      })
    );
    await p.goto(base + '/#page/overview');
    await p.getByText('Hiện QR báo tin').click();
    const stage = p.locator('.qr-stage[open]');
    await stage.waitFor();
    const [file] = await Promise.all([p.waitForEvent('download'), stage.locator('a').click()]);
    const event = (await (await ctx.request.get(base + '/api/su-kien/hien-tai')).json()).data;
    assert.equal(file.suggestedFilename(), 'bao-tin-' + event.id + '.png');
    assert.equal(await stage.locator('img').evaluate((img) => img.naturalWidth), 1024);
    await p.keyboard.press('Escape');
    await stage.waitFor({ state: 'hidden' });
    const mobile = await ctx.browser().newContext({
      viewport: { width: 390, height: 844 },
      permissions: ['geolocation'],
      geolocation: { latitude: 20.86, longitude: 106.68, accuracy: 12 },
    });
    try {
      await mobile.route('**/*', (r) =>
        r
          .request()
          .url()
          .startsWith(base + '/')
          ? r.continue()
          : r.abort()
      );
      const guest = await mobile.newPage();
      guest.setDefaultTimeout(6000);
      await guest.goto(await scanQr(file, base, event.id));
      await guest.check('#citizen-status-form [value=can_ho_tro]');
      const kind = guest.getByRole('radio', { name: 'Cháy nổ', exact: true });
      await kind.check();
      await guest.locator('.help-suggestion a[href="tel:114"]').waitFor();
      await guest.getByRole('button', { name: 'Tra cứu cơ sở', exact: true }).click();
      await guest.locator('.support-book h3').first().waitFor();
      assert.match(await guest.locator('.support-book h3').first().innerText(), /Công an/);
      await guest.keyboard.press('Escape');
      assert.ok(await kind.isChecked());
      await guest.getByRole('radio', { name: 'Ngập lụt' }).check();
      await guest.locator('.help-suggestion a[href="tel:112"]').waitFor();
      await guest.click('#citizen-locate');
      await guest.getByText(/Sai số ước tính 12 m/).waitFor();
      await guest.check('#qr-confirm-point');
      await guest.click('#citizen-locate');
      await guest.getByText(/Sai số ước tính 12 m/).waitFor();
      await guest.locator('#qr-confirm-point:not(:checked)').waitFor();
      await guest.goto(base + '/?baoTin=' + event.id + '&camera=1');
      await guest.locator('#citizen-status-form').waitFor();
      await mobile.clearPermissions();
      await guest.check('#citizen-status-form [value=can_ho_tro]');
      await guest.click('#citizen-locate');
      await guest.getByText(/Chưa được cấp quyền định vị/).waitFor();
      const stale = await mobile.request.post(base + '/api/cong-dan/trang-thai', {
        data: {
          requestId: crypto.randomUUID(),
          incidentId: crypto.randomUUID(),
          fromQr: true,
          status: 'an_toan',
          peopleCount: 1,
        },
      });
      assert.equal(stale.status(), 409);
    } finally {
      await mobile.close();
    }
    await p.goto('about:blank');
    await p.goto(base + '/#page/map');
    await p.locator('#map').getByText('Vệ tinh', { exact: true }).click();
    await p.locator('#map img[src*="World_Imagery"]').first().waitFor({ state: 'attached' });
    await p.locator('#map').getByText('Đường phố', { exact: true }).click();
    for (const width of [1024, 1440]) {
      await p.setViewportSize({ width, height: 900 });
      const strip = p.locator('#map-editor .symbol-picker');
      await strip.waitFor();
      const [count, rows, overflow] = await strip.evaluate((el) => [
        el.children.length,
        new Set([...el.children].map((b) => b.offsetTop)).size,
        el.scrollWidth - el.clientWidth,
      ]);
      assert.deepEqual([count, rows, overflow], [6, 1, 0]);
    }
    const height = async () => (await p.locator('#draw-point').boundingBox()).height;
    const before = await height();
    await p.click('#draw-radius');
    assert.equal(await height(), before);
    await p.click('#draw-point');
    await p.locator('#map').click({ position: { x: 120, y: 160 } });
    await p.waitForSelector('#map .draft-pin-label');
    await p.click('#draw-cancel');
    for (const [mode, count] of [
      ['line', 2],
      ['zone', 3],
      ['radius', 1],
    ]) {
      await p.click('#draw-' + mode);
      const pins = p.locator('#map .draft-' + mode);
      for (let i = 0; i < count; i++) {
        // Existing interactive markers consume clicks. Pick exposed map surface near each vertex.
        const map = p.locator('#map');
        await map.scrollIntoViewIfNeeded();
        const position = await map.evaluate((el, index) => {
          const rect = el.getBoundingClientRect();
          const [x, y] = [
            [120, 160],
            [240, 220],
            [140, 300],
          ][index];
          for (const dx of [0, 36, -36, 72]) {
            const target = document.elementFromPoint(rect.left + x + dx, rect.top + y);
            if (
              target?.closest('#map') &&
              !target.closest('.leaflet-interactive,.leaflet-control,.leaflet-popup')
            )
              return { x: x + dx, y };
          }
          throw Error('Không tìm thấy vùng bản đồ trống để vẽ');
        }, i);
        await map.click({ position });
        await pins.nth(i).waitFor({ state: 'visible' });
        assert.equal(await pins.nth(i).textContent(), mode === 'radius' ? '⊕' : String(i + 1));
        await p.waitForFunction(() => document.querySelectorAll('#map .draft-pin-label').length === 1);
        assert.equal(await p.locator('#map .draft-pin-label').isVisible(), true);
      }
      assert.ok(
        await p
          .locator('#map .leaflet-overlay-pane > svg')
          .evaluateAll((nodes) =>
            nodes.some(
              (svg) =>
                svg.clientWidth > 300 &&
                svg.clientHeight > 200 &&
                svg.querySelector('path[stroke-dasharray]')
            )
          )
      );
      await p.click('#draw-undo');
      assert.equal(await pins.count(), count - 1);
      await p.click('#draw-cancel');
      assert.equal(await pins.count(), 0);
    }
    await p.goto(base + '/#page/reports');
    const form = p.locator('.report-compose');
    await form.waitFor();
    await p.waitForSelector('.event-snapshot .task-ring');
    await p.click('.alert-bell');
    await p.waitForSelector('.intake-inbox:popover-open');
    await p.locator('#bell-panel nav button').last().click();
    await p.locator('.order-event').filter({ hasText: 'Đã nhận lệnh' }).first().waitFor();
    await p.locator('.order-event').filter({ hasText: 'Đã báo cáo hoàn thành' }).first().waitFor();
    await p.keyboard.press('Escape');
    assert.equal(await p.locator('.intake-inbox').isVisible(), false);
    await p.click('.alert-bell');
    await p.locator('#bell-panel nav button').last().click();
    await p.locator('.order-event').filter({ hasText: 'Đã báo cáo hoàn thành' }).first().click();
    await p.locator('.area-report[open]').getByText('Đã thực hiện', { exact: true }).waitFor();
    await p.keyboard.press('Escape');
    await p.goto(base + '/#page/reports');
    await form.waitFor();
    for (const width of [320, 360, 390, 430, 768]) {
      await p.setViewportSize({ width, height: 960 });
      await p.locator('.report-switch').getByText('Đối soát', { exact: true }).click();
      const layout = await p
        .locator('#report-content .review-content .report-grid')
        .first()
        .evaluate((table) => [
          getComputedStyle(table.querySelector('tr:last-child td') || table.querySelector('td')).display,
          table.scrollWidth - table.clientWidth,
        ]);
      assert.deepEqual(layout, ['grid', 0]);
    }
    await p.locator('.report-switch').getByText('Lập báo cáo', { exact: true }).click();
    await form.locator('summary').first().click();
    await form.getByText('Bỏ chọn', { exact: true }).click();
    await form.locator('input[type=checkbox]').first().check();
    await form.locator('details > summary').nth(1).click();
    await form.locator('details details summary').first().click();
    await form.locator('input[type=number]').first().fill('17');
    await form.locator('textarea').first().fill('Kiểm tra & in <Hồng Bàng>');
    await p.locator('.report-switch').getByText('Kho báo cáo').click();
    await p.locator('.report-switch').getByText('Tổng quan').click();
    await p.locator('.report-switch').getByText('Lập báo cáo').click();
    assert.equal(await form.locator('textarea').first().inputValue(), 'Kiểm tra & in <Hồng Bàng>');
    const photos = form.locator('summary').filter({ hasText: 'Phụ lục bản đồ' });
    await photos.click();
    await form.getByText('Thêm bản đồ điểm sơ tán').click();
    // clean-install creates SITE-A without coordinates. The demo fixture has surveyed sites.
    if (process.env.CLEAN_INSTALL === '1') {
      await form.getByText('Chưa có tọa độ điểm sơ tán.', { exact: true }).waitFor();
    } else {
      await form.locator('img[alt="Bản đồ điểm sơ tán toàn phường"]').waitFor();
    }
    await photos.click();
    await form.getByText(/Xem trước báo cáo chi tiết/).click();
    await p.locator('.export-context').filter({ hasText: 'Bản xem trước' }).waitFor();
    await p.locator('.report-actions').getByText('Sửa báo cáo').click();
    await p.locator('.paper textarea').nth(1).fill('Đang xác minh thiệt hại');
    await p.locator('.report-actions').getByText('Xem bản in').click();
    await p.locator('.paper').getByText('Đang xác minh thiệt hại').waitFor();
    await p.locator('.paper').getByText('Tổng', { exact: true }).waitFor();
    assert.equal(await p.locator('.paper tbody tr').last().locator('td').nth(4).textContent(), '17');
    await p.getByText('Sửa bản sao Word', { exact: true }).click();
    const copy = p.locator('dialog.word-copy');
    const downloaded = p.waitForEvent('download', { timeout: 20000 });
    await copy.getByText('Tải bản sửa', { exact: true }).click({ timeout: 15000 });
    const savedBytes = await readFile(await (await downloaded).path());
    assert.match(strFromU8(unzipSync(savedBytes)['word/document.xml']), /Đang xác minh thiệt hại/);
    p.once('dialog', (d) => d.accept());
    await copy.locator('header').first().getByText('Đóng', { exact: true }).click();
    const save = p.waitForResponse(
      (resp) => resp.url().endsWith('/api/kho') && resp.request().method() === 'POST'
    );
    await p.getByText('Chốt và lưu vào kho', { exact: true }).click();
    const result = await save;
    assert.equal(result.status(), 200, await result.text());
    for (const [label, ext, file] of [
      ['Tải Word', 'docx', 'word/document.xml'],
      ['Tải Excel', 'xlsx', 'xl/worksheets/sheet1.xml'],
    ]) {
      const [download] = await Promise.all([
        p.waitForEvent('download'),
        p.getByText(label, { exact: true }).click(),
      ]);
      assert.ok(download.suggestedFilename().endsWith(ext));
      const bytes = await readFile(await download.path());
      assert.match(strFromU8(unzipSync(bytes)[file]), /Kiểm tra &amp; in &lt;Hồng Bàng&gt;/);
      if (process.env.CONTEST_PREVIEW)
        await download.saveAs(process.env.CONTEST_PREVIEW + '/sample.' + ext);
    }
    const pdf = await p.pdf({
      preferCSSPageSize: true,
      ...(process.env.CONTEST_PREVIEW ? { path: process.env.CONTEST_PREVIEW + '/sample.pdf' } : {}),
    });
    assert.ok(pdf.length > 5000);
    await p.locator('.report-overlay').getByText('Đóng', { exact: true }).click();
    await form.getByText('Toàn phường', { exact: true }).click();
    await form.getByText(/Xem trước báo cáo tổng hợp/).click();
    await p.evaluate(() => window.dispatchEvent(new Event('reportschanged')));
    await p.locator('#report-status').filter({ hasText: 'Có dữ liệu mới' }).waitFor();
    assert.equal(await p.locator('#shared-map').isVisible(), false);
    assert.ok((await p.locator('.paper tbody tr').count()) > 2);
    await p.locator('.report-overlay').getByText('Đóng', { exact: true }).click();
    await p.goto(base + '/#page/warnings');
    await p.setViewportSize({ width: 320, height: 740 });
    await p.locator('.notice-copy select').first().selectOption('area');
    await p.click('#notice-scope-area-query');
    await p.locator('#notice-scope-area-options button').first().click();
    const scope = await p.locator('#notice-scope-area option:checked').textContent();
    await p.locator('.date-choices button').first().click();
    await p.keyboard.press('Escape');
    await p.locator('.date-choices button').first().click();
    await p.waitForSelector('.date-sheet:modal');
    await p.locator('#public-notice-form .month-days button').first().click();
    await p.locator('.expiry-presets button').first().click();
    assert.ok(await p.locator('.notice-times input').last().inputValue());
    await p.setViewportSize({ width: 1366, height: 768 });
    await p.waitForSelector('.reference-press .weather-press');
    assert.equal(await p.locator('[list=scope-options]').inputValue(), scope);
    await p.locator('#public-notice-form .month-days button').first().click();
    assert.ok(await p.locator('.notice-times input').first().inputValue());
    await p.getByText('Chọn ngày hết hạn', { exact: true }).click();
    await p.locator('#public-notice-form .month-days button').last().click();
    assert.ok(await p.locator('.notice-times input').last().inputValue());
    await p.fill('#notice-title', 'Cảnh báo thử');
    await p.fill('#notice-body', 'Không đăng lên cổng công khai');
    await p.click('#public-notice-form button[type=submit]');
    await p.locator('#notice-status').filter({ hasText: 'Chỉ xem trước' }).waitFor();
    await p.goto(base + '/?guest=1#page/public');
    await p.waitForSelector('body[data-group=public]');
    assert.equal(
      (await (await ctx.request.get(base + '/api/admin/session')).json()).staff.login,
      'truongban'
    );
    console.log('Đạt báo cáo màn dọc, chốt, Word, Excel, in, cảnh báo thử và Guest.');
  } finally {
    await p.close();
  }
}
