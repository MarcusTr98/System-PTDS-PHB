import assert from 'node:assert/strict';
export async function checkPartners(page, id) {
  const root = page.locator('.partners');
  const click = (area, name) => area.getByRole('button', { name, exact: true }).first().click();
  await click(page.locator('#triage'), 'Chọn đơn vị hoặc cơ sở');
  await root.getByText(/Gợi ý theo loại sự cố/).waitFor();
  await root.getByText(id.slice(0, 8), { exact: false }).first().waitFor();
  await root.locator('article').first().waitFor();
  await root.getByRole('button', { name: /Xem bản đồ lực lượng/ }).click();
  await root.locator('.partner-map .unit-marker').first().waitFor();
  assert.equal(await root.locator('.partner-map .unit-marker').count(), 10);
  const category = root.getByLabel('Lọc nhóm đơn vị');
  await category.selectOption({ label: 'Y tế' });
  const pins = root.locator('.partner-map .unit-marker');
  assert.equal(await pins.count(), 8);
  for (let i = 1; i <= 8; i++) {
    assert.equal(await root.locator('.unit-marker[title*="Hồng Bàng số ' + i + '"]').count(), 1);
  }
  await category.selectOption('');
  const search = root.getByRole('searchbox');
  await search.fill('thoat nuoc');
  await root.locator('article').filter({ hasText: 'Thoát nước' }).waitFor();
  await root.getByText(/Chưa có đơn vị có tọa độ/).waitFor();
  await click(root, 'Ghi nhận');
  const modal = root.locator('dialog[open].partner-dialog');
  await modal.locator('textarea').fill('Hỗ trợ bơm nước');
  await click(modal, 'Lưu nhật ký');
  await click(root, 'Ghi kết quả');
  await modal.locator('textarea').fill('Đã bơm xong');
  await click(modal, 'Lưu nhật ký');
  await root.getByText(/Kết quả · Đã bơm xong/).waitFor();
  await search.fill('');
  await click(root, 'Thêm đơn vị');
  await modal.locator('#partner-name').fill('Đơn vị vận chuyển thử');
  await modal.locator('select').first().selectOption({ label: 'Vận chuyển và sơ tán' });
  await modal.locator('#partner-count').fill('5');
  await modal.locator('#partner-phone').fill('0123456789');
  await modal.locator('.leaflet-container').click({ position: { x: 105, y: 112 } });
  for (const width of [320, 360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 880 });
    for (const element of [root, modal]) {
      assert.ok(
        await element.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
        'Tràn ngang ' + width
      );
    }
  }
  await click(modal, 'Lưu đơn vị');
  await modal.waitFor({ state: 'hidden' });
  await search.fill('van chuyen thu');
  await root.locator('a[href="tel:0123456789"]').waitFor();
  const directory = async () =>
    (await (await page.request.get(new URL('/api/public-partners', page.url()).href)).json()).rows;
  assert.equal((await directory()).length, 14);
  await click(root, 'Sửa đơn vị');
  await modal.locator('.publication input[type=checkbox]').check();
  await modal.locator('#partner-public-phone').fill('0987654321');
  assert.equal(await modal.locator('#partner-count').inputValue(), '5');
  assert.ok(await modal.locator('#partner-lat').inputValue());
  await modal.locator('#partner-tools').fill('Áo phao');
  await click(modal, 'Lưu đơn vị');
  await root.getByText('Thiết bị · Áo phao').waitFor();
  const published = (await directory()).find((r) => r.name === 'Đơn vị vận chuyển thử');
  assert.equal(published.phone, '0987654321');
  assert.deepEqual(Object.keys(published).sort(), ['address', 'category', 'id', 'name', 'phone']);
  await click(root, 'Sửa đơn vị');
  await modal.getByLabel(/Cho người dân xem ghim/).check();
  await click(modal, 'Lưu đơn vị');
  await modal.waitFor({ state: 'hidden' });
  const withPoint = (await directory()).find((r) => r.id === published.id);
  assert.equal(withPoint.point.length, 2);
  assert.ok(withPoint.point.every(Number.isFinite));
  await click(root, 'Xóa');
  await page.click('dialog.question-box button[value=yes]');
  await root.getByText(/Không có đơn vị phù hợp/).waitFor();
  await page.keyboard.press('Escape');
}

export async function checkPublicPartners(page) {
  const crosses = page.locator('#public-health .health-marker');
  await crosses.nth(7).waitFor({ state: 'attached' });
  assert.deepEqual(await crosses.allTextContents(), Array(8).fill('✚'));
  assert.equal(await page.locator('#public-health .health-marker[title*="Vị trí gần đúng"]').count(), 1);
  await page.click('.support-link');
  const book = page.locator('dialog.support-book[open]');
  const first = book.locator('h3').first();
  await first.waitFor();
  assert.match(await first.innerText(), /Y tế Hồng Bàng số 2$/);
  await book.locator('a[href="tel:02253530698"]').waitFor();
  assert.equal(await book.locator('iframe').count(), 0);
  for (const width of [320, 360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 820 });
    assert.ok(await book.evaluate((el) => el.scrollWidth <= el.clientWidth + 1), 'Danh bạ ' + width);
  }
  await book.getByRole('button', { name: 'Trang sau' }).click();
  assert.equal(await book.locator('[aria-current="page"]').innerText(), '2');
  await book.getByRole('searchbox').fill('dien luc');
  await book.locator('a[href="tel:19006769"]').waitFor();
  await book.getByRole('searchbox').fill('hung due vuong');
  await book.getByText(/Hùng Duệ Vương/).waitFor();
  await book.getByText('Xem bản đồ').click();
  const embedded = new URL(await book.locator('iframe').getAttribute('src'));
  assert.equal(embedded.searchParams.get('t'), 'm');
  assert.equal(embedded.origin, 'https://www.google.com');
  assert.match(embedded.searchParams.get('q'), /^20\.8594517,106\.6669021$/);
  await page.keyboard.press('Escape');
  await page.setViewportSize({ width: 360, height: 820 });
}
