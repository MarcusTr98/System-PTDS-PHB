import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

export async function checkWrites({ page, browser, base, deputy, incidentId, get }) {
  const title = 'Lệnh ' + randomUUID();
  await page.goto(base + '/#page/orders');
  const previous=page.viewportSize();
  const completed=page.locator('#order-list article').filter({hasText:'Lệnh thử'}).first();
  await completed.getByRole('button',{name:'Xem báo cáo',exact:true}).first().click();
  const report=completed.locator('dialog[open]');
  await report.getByText('Đã thực hiện',{exact:true}).waitFor();
  await report.getByText('Hỗ trợ 1 lượt').waitFor();
  for(const width of [320,360,390,768,1024,1440]){
    await page.setViewportSize({width,height:850});
    assert.ok(await report.evaluate(el=>el.scrollWidth<=el.clientWidth+1 && document.documentElement.scrollWidth<=innerWidth),'Tràn trang lệnh ở '+width);
  }
  await page.keyboard.press('Escape');
  await report.waitFor({state:'hidden'});
  await page.setViewportSize(previous);
  await page.fill('#order-title', title);
  await page.fill('#order-summary', 'Kiểm tra luồng phê duyệt');
  await page.click('#select-all-areas');
  await page.locator('#clusters strong').filter({ hasText: 'Tổ nhận lệnh · 2/2' }).waitFor();
  await page.click('#order-form button[type=submit]');
  const card = page.locator('#order-list article').filter({ hasText: title });
  await card.getByText('Chờ chỉ huy khác duyệt lệnh.', { exact: false }).waitFor();
  assert.equal(await card.getByText('Duyệt lệnh', { exact: true }).count(), 0);
  assert.equal(await card.locator('.recipient').count(), 2);
  const order = (await get('dieu-hanh/lenh')).data.find((row) => row.title === title);
  assert.equal(order.status, 'nhap');
  const approved = await deputy.post(base + '/api/dieu-hanh/lenh/' + order.id, {
    headers: { 'X-Incident-Id': incidentId },
    data: { action: 'duyet', incidentId },
  });
  assert.equal(approved.status(), 200);
  await card.getByText('Phát lệnh', { exact: true }).click();
  await card.getByText('Ghi nhận hộ tổ', { exact: true }).first().waitFor();
  assert.equal((await get('dieu-hanh/lenh')).data.find((row) => row.id === order.id).status, 'da_phat');
  console.log('Soạn lệnh, duyệt độc lập và phát lệnh qua giao diện đạt');
  await card.getByText('Xem báo cáo sơ bộ sự kiện').click();
  await page.waitForFunction(
    (id) => document.querySelector('#report-incident')?.value === String(id),
    incidentId,
    { timeout: 5000 }
  );
  await page.waitForSelector('.event-snapshot', { timeout: 5000 });
  await page.goto(base + '/#page/areas/sites');
  const site = page.locator('#site-SITE-A');
  await site.getByText('Ghi lượt đến, đi và nhu cầu', { exact: true }).click();
  await site.locator('dialog[open]').waitFor();
  await site.locator('input[aria-label="Số người"]').fill('3');
  await site.getByText('Ghi lượt đến', { exact: true }).click();
  await site.locator(':scope > strong').filter({ hasText: '3 người' }).waitFor();
  await site.locator('select[aria-label="Hướng di chuyển"]').selectOption('di');
  await site.locator('input[aria-label="Số người"]').fill('2');
  await site.getByText('Ghi lượt đi', { exact: true }).click();
  await site.locator(':scope > strong').filter({ hasText: '1 người' }).waitFor();
  await site.getByText('Đóng', { exact: true }).click();
  const current = (await get('dieu-hanh/diem')).data.find((row) => row.code === 'SITE-A');
  assert.equal(Number(current.occupied), 1);
  console.log('Đối chiếu lượt đến và đi qua giao diện đạt');
  const guest = await browser.newPage({
    serviceWorkers: 'block',
    viewport: { width: 390, height: 800 },
  });
  try {
    guest.setDefaultTimeout(6000);
    await guest.route('**/*', (route) =>
      new URL(route.request().url()).origin === base ? route.continue() : route.abort()
    );
    await guest.goto(base + '/#page/public');
    await guest.click('#citizen-status-open');
    await guest.check('#citizen-status-form [value=an_toan]');
    await guest.fill('#citizen-people', '3');
    await guest.fill('#citizen-landmark', 'Đối chiếu biểu mẫu');
    await guest.click('#citizen-submit');
    await guest.locator('#citizen-status-result').filter({ hasText: 'Máy chủ đã nhận tin' }).waitFor();
    assert.equal(await guest.inputValue('#citizen-people'), '1');
    assert.equal(await guest.inputValue('#citizen-landmark'), '');
    assert.equal(await guest.isDisabled('#people-less'), true);
    const submitted = (await get('tinh-hinh')).rows.filter((r) => r.landmark === 'Đối chiếu biểu mẫu');
    assert.equal(submitted.length, 1);
    assert.equal(submitted[0].status, 'an_toan');
    assert.equal(submitted[0].people_count, 3);
    console.log('Gửi tin người dân một lần và đặt lại biểu mẫu đạt');
  } finally {
    await guest.close();
  }
}
