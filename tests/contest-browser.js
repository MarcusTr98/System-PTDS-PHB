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
    await p.goto(base + '/#page/reports');
    const form = p.locator('.report-compose');
    await form.waitFor();
    await p.waitForSelector('.event-snapshot .task-ring');
    await p.click('.alert-bell');
    await p.waitForSelector('.intake-inbox[open]');
    await p.keyboard.press('Escape');
    assert.equal(await p.locator('.intake-inbox').isVisible(), false);
    for (const width of [320, 360, 390, 430, 768]) {
      await p.setViewportSize({ width, height: 960 });
      const layout = await p
        .locator('#report-content .report-grid')
        .first()
        .evaluate((table) => [
          getComputedStyle(table.querySelector('tr:last-child td') || table.querySelector('td')).display,
          table.scrollWidth - table.clientWidth,
        ]);
      assert.deepEqual(layout, ['grid', 0]);
    }
    await form.locator('summary').first().click();
    await form.getByText('Bỏ chọn', { exact: true }).click();
    await form.locator('input[type=checkbox]').first().check();
    await form.locator('details > summary').nth(1).click();
    await form.locator('details details summary').first().click();
    await form.locator('input[type=number]').first().fill('17');
    await form.locator('textarea').fill('Kiểm tra & in <Hồng Bàng>');
    await form.getByText(/Xem trước báo cáo chi tiết/).click();
    await p.locator('.paper').getByText('Tổng', { exact: true }).waitFor();
    assert.equal(await p.locator('.paper tbody tr').last().locator('td').nth(4).textContent(), '17');
    const save = p.waitForResponse(
      (resp) => resp.url().endsWith('/api/kho') && resp.request().method() === 'POST'
    );
    await p.getByText('Chốt và lưu', { exact: true }).click();
    const result = await save;
    assert.equal(result.status(), 200, await result.text());
    for (const [label, ext, file] of [
      ['Word', 'docx', 'word/document.xml'],
      ['Excel thống kê', 'xlsx', 'xl/worksheets/sheet1.xml'],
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
    await p.setViewportSize({ width: 1366, height: 768 });
    await p.waitForSelector('.reference-press .weather-press');
    await p.locator('.month-days button').first().click();
    assert.ok(await p.locator('.notice-times input').first().inputValue());
    await p.getByText('Chọn ngày hết hạn', { exact: true }).click();
    await p.locator('.month-days button').last().click();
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
