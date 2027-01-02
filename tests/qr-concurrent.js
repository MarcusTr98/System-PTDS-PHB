import { checkPartners } from './partner-drill.js';
import { launchTestBrowser } from './test-browser.js';
import { prepare } from '../frontend/src/services/contest-report.js';
import { word, excel } from '../frontend/src/services/office.js';
import { unzipSync, strFromU8 } from 'fflate';
import { scanQr } from './scan-qr.js';
import assert from 'node:assert/strict';
import { installClean } from './clean-install.js';
// Optional Playwright installation. Restrict network access to the disposable local server.
const playwright = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const engine = process.env.QR_BROWSER || 'chromium';
assert.ok(['chromium', 'firefox', 'webkit'].includes(engine));
import { spawn, execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
const { pool } = await import(process.cwd() + '/backend/src/db/database.js');
const url = new URL(process.env.DATABASE_URL);
if (!['localhost', '127.0.0.1'].includes(url.hostname)) throw Error();
const name = 'hb_ui_' + randomUUID().replaceAll('-', '') + '_test';
url.pathname = '/' + name;
const password = randomUUID(),
  env = {
    ...process.env,
    NODE_ENV: 'test',
    HB_CONTEST: '1',
    DEMO_PIN: '1',
    DUTY_PHONE: '',
    BACKUP_MIRROR_DIR: '',
    DATABASE_URL: url.href,
    DEPUTY_PASSWORD: password,
    COMMANDER_PASSWORD: password,
    SUPER_ADMIN_PASSWORD: password,
    APP_PUBLIC_URL: '',
    PORT: '3398',
  };
const base = 'http://127.0.0.1:3398';
let child, session;
await pool.query('CREATE DATABASE ' + name + ' TEMPLATE template0');
try {
  if (process.env.CLEAN_INSTALL === '1') await installClean(env);
  else
    for (const t of ['db:setup:dev', 'db:seed:demo'])
      execFileSync('npm', ['run', t], { env, stdio: 'ignore' });
  child = spawn('node', [process.cwd() + '/backend/src/server.js'], {
    env,
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  await new Promise((r, j) => {
    child.stdout.once('data', r);
    child.once('exit', j);
  });
  session = await launchTestBrowser(playwright[engine]);
  const { browser } = session;
  const api = (await browser.newContext()).request;
  const post = async (a, p, data) => {
    let r = await a.post(base + '/api/' + p, {
      data,
      headers: data.incidentId ? { 'X-Incident-Id': data.incidentId } : {},
    });
    if (!r.ok()) throw Error(p + ' ' + r.status());
    return r.json();
  };
  await post(api, 'admin/login', { username: 'admin', password });
  await post(api, 'su-kien/hien-tai', { name: 'Diễn tập mưa lớn tại Hồng Bàng', type: 'Mô phỏng' });
  const get = async (path) => (await api.get(base + '/api/' + path)).json();
  const incidentId = (await get('su-kien/hien-tai')).data.id;
  const guest = (await browser.newContext()).request;
  assert.equal((await get('branding')).contest, true);
  assert.equal((await api.get(base + '/api/push')).status(), 403);
  for (const data of [{ title: 'Tin thử', body: 'Không đăng' }, { action: 'alert' }]) {
    assert.equal((await api.post(base + '/api/thong-bao-cong-khai', { data })).status(), 403);
  }
  const devices = await Promise.all(Array.from({ length: 3 }, () => browser.newContext()));
  const replies = await Promise.all(
    Array.from({ length: 30 }, (_, i) =>
      devices[i % devices.length].request.post(base + '/api/cong-dan/trang-thai', {
        data: {
          incidentId,
          fromQr: true,
          requestId: randomUUID(),
          status: 'an_toan',
          latitude: 20.86,
          longitude: 106.68,
          peopleCount: 1,
        },
      })
    )
  );
  const ids = new Set();
  for (const r of replies) {
    assert.equal(r.status(), 201);
    ids.add((await r.json()).data.id);
  }
  await Promise.all(devices.map((device) => device.close()));
  assert.equal(ids.size, 30);
  const rows = (await get('tinh-hinh')).rows;
  assert.equal(rows.filter((r) => ids.has(r.id)).length, 30);
  const ctx = await browser.newContext({
    permissions: ['geolocation'],
    geolocation: { latitude: 20.86, longitude: 106.68, accuracy: 8 },
    viewport: { width: 390, height: 844 },
  });
  await ctx.route('**/*', (r) =>
    r
      .request()
      .url()
      .startsWith(base + '/')
      ? r.continue()
      : r.abort()
  );
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  const projector = await browser.newPage({
    storageState: await api.storageState(),
    viewport: { width: 1280, height: 720 },
  });
  projector.setDefaultTimeout(8000);
  await projector.route('**/*', (r) =>
    r
      .request()
      .url()
      .startsWith(base + '/')
      ? r.continue()
      : r.abort()
  );
  await projector.goto(base + '/#page/overview');
  await projector.getByText('Hiện QR báo tin').click();
  for (const [width, height] of [
    [1024, 768],
    [1280, 720],
    [1920, 1080],
  ]) {
    await projector.setViewportSize({ width, height });
    const image = await projector.locator('.qr-stage[open] img').boundingBox();
    assert.ok(
      image.width >= 400 && image.y >= 0 && image.y + image.height <= height,
      JSON.stringify(image)
    );
  }
  const download = projector.waitForEvent('download');
  await projector.locator('.qr-stage[open] a').click();
  const address = await scanQr(await download, base, incidentId);
  await projector.close();
  if (engine === 'chromium') {
    const network = await ctx.newCDPSession(page);
    await network.send('Network.enable');
    await network.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 180,
      downloadThroughput: 300000,
      uploadThroughput: 75000,
      connectionType: 'cellular3g',
    });
    page.setDefaultTimeout(30000);
  }
  await page.goto(address);
  await page.locator('.qr-context').filter({ hasText: 'mưa lớn tại Hồng Bàng' }).waitFor();
  await page.getByText('Báo cháy nổ', { exact: true }).click();
  await page.locator('#map').click({ position: { x: 123, y: 170 } });
  await page.getByText('Báo kèm yêu cầu cứu hộ').click();
  assert.ok(await page.getByRole('radio', { name: 'Cháy nổ' }).isChecked());
  await page.locator('#citizen-status-form').getByText('Nơi xảy ra sự cố', { exact: true }).waitFor();
  await page.getByText('Ghim nơi xảy ra sự cố').click();
  await page.locator('#map').click({ position: { x: 115, y: 152 } });
  await page.locator('#citizen-status-form').getByText('Nơi xảy ra sự cố', { exact: true }).waitFor();
  assert.ok(await page.isChecked('#citizen-status-form [value=can_ho_tro]'));
  await page.getByRole('radio', { name: 'Ngập lụt' }).check();
  await page.getByLabel('Cần sơ tán', { exact: true }).check();
  await page.check('#citizen-urgent');
  await page.click('#citizen-locate');
  await page.getByText(/Sai số ước tính 8 m/).waitFor();
  assert.equal(await page.isChecked('#qr-confirm-point'), false);
  await page.check('#qr-confirm-point');
  const sent = page.waitForResponse(
    (r) => r.url().endsWith('/api/cong-dan/trang-thai') && r.request().method() === 'POST'
  );
  await page
    .locator('#citizen-status-form input[type=file]')
    .setInputFiles('frontend/assets/icon-192.png');
  await page.getByAltText('Ảnh hiện trường đính kèm').waitFor();
  await page.click('#citizen-submit');
  const response = await sent;
  assert.equal(response.request().postDataJSON().fromQr, true);
  assert.equal(response.request().postDataJSON().pointRole, 'reporter');
  assert.match(response.request().postDataJSON().details, /Cần sơ tán/);
  assert.equal(response.request().postDataJSON().caseKind, 'Ngập lụt');
  const { id } = (await response.json()).data;
  await post(api, 'nhan-tin', { id, incidentId });
  const { districts } = (await get('bao-cao/so-bo?incident=' + incidentId)).data;
  const areaId = districts[0].id;
  const chief = (await browser.newContext()).request;
  const deputy = (await browser.newContext()).request;
  await post(chief, 'admin/login', { username: 'truongban', password });
  await post(deputy, 'admin/login', { username: 'chihuypho', password });
  await post(api, 'nhan-tin', { id, incidentId, assignArea: areaId });
  const route = 'nhan-tin/xu-ly';
  const directive = { id, incidentId, step: 'directive', note: 'Điều động tổ hỗ trợ' };
  assert.equal((await guest.post(base + '/api/' + route, { data: directive })).status(), 403);
  assert.equal((await deputy.post(base + '/api/' + route, { data: directive })).status(), 409);
  const reviewer = await api.storageState();
  const view = await browser.newPage({ storageState: reviewer });
  view.setDefaultTimeout(7000);
  view.on('pageerror', (e) => console.error(e.message));
  await view.route('**/*', (r) =>
    r
      .request()
      .url()
      .startsWith(base + '/')
      ? r.continue()
      : r.abort()
  );
  await view.goto(base + '/#page/rescue');
  await view.getByText('Xác minh tin', { exact: true }).first().click();
  const modal = view.locator('.review-dialog[open]');
  await modal.waitFor();
  for (const width of [320, 360, 390, 768, 1024, 1440]) {
    await view.setViewportSize({ width, height: 800 });
    assert.ok(
      await modal.evaluate(
        (el) =>
          el.scrollWidth <= el.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth + 1
      ),
      String(width)
    );
  }
  await modal.locator('select').last().selectOption('Cao');
  await modal.locator('textarea').fill('Đã xác minh');
  await view.keyboard.press('Escape');
  await view.getByText('Xác minh tin', { exact: true }).first().click();
  assert.equal(await modal.locator('textarea').inputValue(), 'Đã xác minh');
  await modal.locator('button[type=submit]').click();
  await view.getByText('Gửi báo cáo nhanh', { exact: true }).first().click();
  assert.match(await modal.locator('textarea').inputValue(), /Đã xác minh/);
  await modal.locator('button[type=submit]').click();
  await view.getByText(/Chờ chỉ huy khác/).waitFor();
  await view.close();
  assert.equal((await api.post(base + '/api/' + route, { data: directive })).status(), 403);
  const leader = await browser.newPage({ storageState: await deputy.storageState() });
  leader.setDefaultTimeout(7000);
  await leader.route('**/*', (r) =>
    r
      .request()
      .url()
      .startsWith(base + '/')
      ? r.continue()
      : r.abort()
  );
  await leader.goto(base + '/#page/rescue');
  await leader.getByText('Ghi ý kiến chỉ đạo', { exact: true }).first().click();
  await leader.locator('.review-dialog[open] textarea').fill(directive.note);
  await leader.locator('.review-dialog[open] button[type=submit]').click();
  await leader.locator('.review-dialog[open]').waitFor({ state: 'hidden' });
  await leader.close();
  assert.equal((await deputy.post(base + '/api/' + route, { data: directive })).status(), 409);
  const command = await (await browser.newContext()).newPage();
  await command.route('**/*', (r) =>
    r
      .request()
      .url()
      .startsWith(base + '/')
      ? r.continue()
      : r.abort()
  );
  command.setDefaultTimeout(7000);
  await post(command.request, 'admin/login', { username: 'truongban', password });
  await command.goto(base + '/#page/map');
  await command.getByText('Xem 31 tin cùng vị trí').first().click();
  await command.getByText('Xem lại tất cả tin').click();
  await command.selectOption('#situation-filter', 'help');
  const card = command.locator('#situation-list .situation-entry').first();
  await card.waitFor();
  for (const width of [320, 360, 390, 768, 1024, 1440]) {
    await command.setViewportSize({ width, height: 900 });
    assert.ok(await card.evaluate((el) => el.scrollWidth <= el.clientWidth + 1), 'Thẻ tin ' + width);
    assert.ok(
      await command.locator('.situation-heading').evaluate((el) => {
        const time = el.querySelector('#situation-time').getBoundingClientRect();
        const icon = el.querySelector('.info-tip').getBoundingClientRect();
        return time.right <= icon.left || time.top >= icon.bottom;
      }),
      'Nút thông tin ' + width
    );
  }
  await card.getByText('Xem vị trí', { exact: true }).click();
  await command.locator('#map .situation-icon').first().click();
  await command.locator('.history[open] img').waitFor();
  const historyDialog = command.locator('.history[open]');
  assert.ok(
    await historyDialog
      .locator('.ticket-facts strong')
      .first()
      .evaluate((el) => parseFloat(getComputedStyle(el).fontSize) <= 16)
  );
  await command.keyboard.press('Escape');
  await command.goto(base + '/#page/rescue');
  await command.locator('#triage').getByText('Điều động tổ hỗ trợ', { exact: false }).first().waitFor();
  const account = command.locator('#triage .review-flow p strong.data-value').first();
  assert.ok(
    await account.evaluate(
      (el) =>
        getComputedStyle(el).display === 'inline' && parseFloat(getComputedStyle(el).fontSize) <= 16
    )
  );
  await command.getByText('Soạn lệnh từ tin').click();
  await command.waitForSelector('#order-title:visible');
  assert.match(await command.inputValue('#order-summary'), /Điều động tổ hỗ trợ/);
  assert.equal(await command.inputValue('#order-title'), 'Xử lý · Ngập lụt');
  const draft = command.waitForResponse(
    (r) => r.url().endsWith('/api/dieu-hanh/lenh') && r.request().method() === 'POST'
  );
  await command.click('#order-form button[type=submit]');
  const savedOrder = await draft;
  assert.equal(savedOrder.request().postDataJSON().sourceReportId, id);
  const order = await savedOrder.json();
  assert.ok(order.id);
  assert.equal((await get('tinh-hinh')).rows.find((r) => r.id === id).linked_orders[0].id, order.id);
  const invalid = await chief.post(base + '/api/dieu-hanh/lenh', {
    headers: { 'X-Incident-Id': incidentId },
    data: {
      sourceReportId: randomUUID(),
      incidentId,
      title: 'Hỗ trợ di chuyển',
      summary: 'Diễn tập',
      areaIds: [areaId],
    },
  });
  assert.equal(invalid.status(), 409);
  const path = 'dieu-hanh/lenh/' + order.id;
  await post(deputy, path, { incidentId, action: 'duyet' });
  await post(chief, path, { incidentId, action: 'phat' });
  await post(chief, path, { incidentId, action: 'xac_nhan', areaId });
  const progress = {
    evacuation: { siteId: (await get('tong-quan')).sites[0].id, planned: 5, moved: 1 },
    used: 'Hai áo phao',
    incidentId,
    areaId,
    action: 'tien_do',
    note: 'Đang di chuyển',
    unit: 'Đội thử',
    personnel: 5,
    vehicles: 2,
    equipment: 'Áo phao',
  };
  await post(chief, path, progress);
  await post(chief, path, { ...progress, personnel: 7 });
  const detail = 'chi-huy?id=' + id;
  assert.equal((await guest.get(base + '/api/' + detail)).status(), 403);
  const log = await get(detail);
  assert.match(log.ticket.scene_photo, /^data:image\/jpeg/);
  assert.equal(log.tasks[0].progress.length, 2);
  assert.equal(log.tasks[0].reported_at, null);
  assert.equal(log.tasks[0].progress[1].unit, progress.unit);
  const screen = await get('chi-huy?incident=' + incidentId);
  assert.equal(Number(screen.tasks[0].personnel), 7);
  assert.doesNotMatch(
    JSON.stringify(screen),
    /scene_photo|callback_phone|Đội thử|Đang di chuyển|Điều động tổ/
  );
  await command.goto(base + '/#page/overview');
  await command.getByText('Trình chiếu chỉ huy').click();
  const panel = command.locator('.command-stage[open]');
  await panel.getByText('Tin báo', { exact: false }).first().waitFor();
  for (const width of [320, 390, 768, 1024, 1440, 1920]) {
    await command.setViewportSize({ width, height: 900 });
    assert.ok(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth + 1), String(width));
  }
  for (const label of ['Cháy nổ', 'Ngập lụt', 'Cứu hộ', 'Sơ tán', 'Tất cả'])
    await panel.getByRole('button', { name: label, exact: true }).click();
  await command.keyboard.press('Escape');
  await command.goto(base + '/#page/rescue');
  await command.locator('#triage').getByText('Xem hồ sơ tin').first().click();
  await command.locator('.history[open] img').waitFor();
  const widths = [320, 360, 390, 768, 1024, 1440];
  for (const width of widths) {
    await command.setViewportSize({ width, height: 820 });
    const close = await historyDialog.locator('.dialog-close').boundingBox();
    const modal = await historyDialog.boundingBox();
    assert.equal(close.width, 44);
    assert.equal(close.height, 44);
    assert.ok(modal.x + modal.width - close.x - close.width < 16);
  }
  await command.keyboard.press('Escape');
  await command.locator('.phone-intake summary').click();
  assert.equal(await command.locator('.phone-intake .data-exchange').count(), 0);
  await command.locator('#rescue-filter-count + .data-exchange button').waitFor({ state: 'attached' });
  await command.getByRole('button', { name: 'Tăng Số người cần hỗ trợ' }).click();
  assert.equal(await command.inputValue('#rescue-count'), '2');
  for (const width of widths) {
    await command.setViewportSize({ width, height: 900 });
    const form = command.locator('#rescue-form');
    assert.ok(await form.evaluate((el) => el.scrollWidth <= el.clientWidth + 1), 'Nhập hộ ' + width);
    await form.locator('#rescue-count').click({ trial: true });
    await form.locator('button[type=submit]').click({ trial: true });
  }
  await command.locator('#rescue-count').focus();
  await command.keyboard.press('Escape');
  await command.locator('#rescue-form').waitFor({ state: 'hidden' });
  await checkPartners(command, id);
  assert.equal((await get(detail)).coordination[0].result, 'Đã bơm xong');
  const projected = await get('chi-huy?incident=' + incidentId);
  assert.deepEqual(projected.coordination, { units: 1, total: 1, pending: 0 });
  assert.ok(!JSON.stringify(projected).includes('Đã bơm xong'));
  await post(chief, path, {
    incidentId,
    action: 'bao_cao',
    areaId,
    report: 'Đã hỗ trợ',
    result: { people: 1, evacuated: 1, location: 'Điểm diễn tập' },
  });
  await post(chief, path, { incidentId, action: 'dong' });
  await post(api, 'dieu-hanh/trang-thai/' + id, { incidentId });
  await post(api, 'su-kien/ket-thuc', { incidentId });
  const history = await get(detail);
  assert.ok(history.ticket.completed_at);
  assert.equal(history.tasks[0].progress[1].evacuation.planned, 5);
  const { data } = await get('bao-cao/so-bo?incident=' + incidentId);
  assert.equal(data.incident.mode, 'dien_tap');
  const ticket = data.citizens.find((r) => r.id === id);
  assert.ok(ticket.accepted_at && ticket.completed_at && ticket.urgent);
  assert.equal(ticket.latitude, 20.86);
  const area = data.areas.find((a) => a.areaId === areaId);
  assert.equal(area.response.count, 1);
  assert.equal(area.completion.count, 1);
  assert.equal(area.unresolved, 0);
  const form = { ids: districts.map((d) => d.id), author: 'BCH', stage: 'final', changes: {} };
  form.losses = {
    [areaId]: { source: 'Biên bản thử', verified: true, injured: 2, recovery: 'Dọn đường' },
  };
  form.appendix = [{ label: 'Ảnh thử', src: log.ticket.scene_photo }];
  const invalidLoss = await api.post(base + '/api/kho', {
    data: {
      incident: incidentId,
      revision: data.revision,
      form: { ...form, losses: { [areaId]: { ...form.losses[areaId], source: '' } } },
      content: 'Thiếu nguồn',
    },
  });
  assert.equal(invalidLoss.status(), 400);
  await post(api, 'kho', {
    incident: incidentId,
    revision: data.revision,
    form,
    content: 'Hoàn tất diễn tập',
  });
  const [saved] = (await get('kho?id=' + incidentId)).data;
  const doc = prepare(saved.snapshot, saved.snapshot.form, saved.content);
  assert.equal(saved.snapshot.incident.id, incidentId);
  assert.equal(saved.snapshot.tasks[0].source_report_id, id);
  assert.equal(doc.sheets['Phối hợp'][1][1], id);
  assert.equal(doc.sheets['Phối hợp'][1][4], 'Đã bơm xong');
  assert.ok(doc.appendix.join(' ').includes('Hỗ trợ bơm nước'));
  assert.equal(doc.total[4], 1);
  assert.ok(unzipSync(word(doc))['word/media/figure0.jpg']);
  assert.ok(unzipSync(excel(doc))['xl/media/figure0.jpg']);
  for (const label of ['Hai áo phao', 'Dọn đường', 'Người bị thương 2', 'Kế hoạch 5'])
    assert.ok(doc.appendix.join(' ').includes(label), label);
  assert.doesNotMatch(doc.appendix.join(' '), /Phụ lục · Nhật trình/);
  assert.ok(!Object.hasOwn(doc.sheets, 'Nhật trình'));
  const trace = strFromU8(unzipSync(excel(doc))['xl/worksheets/sheet2.xml']);
  for (const key of [id, order.id, saved.snapshot.tasks[0].id]) assert.ok(trace.includes(key));
  for (const xml of [
    strFromU8(unzipSync(word(doc))['word/document.xml']),
    strFromU8(unzipSync(excel(doc))['xl/worksheets/sheet1.xml']),
  ]) {
    for (const label of ['DIỄN TẬP', '31 tin', '1 tin khẩn', '1 lệnh', '1/1 nhiệm vụ'])
      assert.ok(xml.includes(label), label);
  }
  if (process.env.HB_EXPORT_SAMPLE === '1') {
    const { mkdir, writeFile } = await import('node:fs/promises');
    const folder = 'backups/rehearsal/' + incidentId;
    await mkdir(folder, { recursive: true, mode: 0o700 });
    for (const [ext, bytes] of [
      ['docx', word(doc)],
      ['xlsx', excel(doc)],
    ])
      await writeFile(folder + '/Gia-dinh-ngap.' + ext, bytes, { flag: 'wx', mode: 0o600 });
    console.log(folder);
  }
  console.log('Đủ 30 tin đồng thời và 1 tin khẩn. Đã kết thúc, mở lại kho, đối chiếu Word và Excel.');
} finally {
  await session?.close();
  child?.kill();
  if (child && child.exitCode === null) await new Promise((r) => child.once('exit', r));
  await pool.query('DROP DATABASE ' + name);
  await pool.end();
}
