// Chạy trên cơ sở dữ liệu PostgreSQL cục bộ riêng có tên kết thúc bằng _test.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';

const connection = process.env.TEST_DATABASE_URL;
if (!connection) throw new Error('Cần TEST_DATABASE_URL trỏ tới cơ sở dữ liệu kiểm thử riêng.');
const url = new URL(connection);
if (!['localhost','127.0.0.1','[::1]'].includes(url.hostname) || !url.pathname.endsWith('_test')) {
  throw new Error('Chỉ chạy trên PostgreSQL cục bộ có tên kết thúc bằng _test.');
}
test('Luồng nghiệp vụ trên PostgreSQL', { timeout: 30000 }, async () => {
  const port = 3199;
  const base = 'http://127.0.0.1:' + port;
  const server = spawn(process.execPath, ['backend/src/server.js'], {
    env: { ...process.env, DATABASE_URL: connection, PORT: String(port) },
    stdio: ['ignore','pipe','pipe']
  });
  let output = '';
  server.stderr.on('data', chunk => { output += chunk; });
  let opened = false;
  let incidentId = '';
  const request = async (path, body, expected = 200) => {
    const response = await fetch(base + path, body === undefined ? {} : {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Incident-Id': incidentId }, body: JSON.stringify(body)
    });
    const result = await response.json();
    assert.equal(response.status, expected, path + ' ' + JSON.stringify(result));
    return result;
  };
  try {
    await Promise.race([
      new Promise((resolve, reject) => {
        server.stdout.on('data', chunk => {
          if (chunk.toString().includes('Ứng dụng đang chạy')) resolve();
        });
        server.once('exit', code => reject(new Error('Server dừng: ' + code + ' ' + output)));
      }),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Server chưa sẵn sàng')), 10000).unref())
    ]);
    assert.equal((await request('/api/su-kien/hien-tai')).data, null, 'Cần cơ sở dữ liệu kiểm thử không có sự kiện đang mở');
    const areas = (await request('/api/to-dan-pho')).data;
    assert.ok(areas.length, 'Cần ít nhất một tổ trong danh mục');
    await request('/api/su-kien/hien-tai', { name: 'DEMO kiểm thử ' + randomUUID(), type: 'Mô phỏng' });
    opened = true;
    const incident = (await request('/api/su-kien/hien-tai')).data;
    incidentId = incident.id;
    const teamName = 'DEMO ' + randomUUID();
    await request('/api/danh-muc/doi', { name: teamName });
    const team = (await request('/api/dieu-hanh/doi')).data.find(x => x.name === teamName);
    assert.ok(team);
    const report = { incidentId: incident.id, requestId: randomUUID(), areaId: areas[0].id,
      peopleCount: 2, notes: 'Tin kiểm thử DEMO' };
    const created = await request('/api/dieu-hanh/cau-cuu', report);
    const repeated = await request('/api/dieu-hanh/cau-cuu', report);
    assert.equal(repeated.id, created.id);
    await request('/api/dieu-hanh/cau-cuu', { ...report, notes:'Nội dung khác' }, 409);
    await request('/api/su-kien/ket-thuc', { incidentId }, 409);
    const rescuePath = '/api/dieu-hanh/cau-cuu/' + created.id;
    await request(rescuePath, { action: 'xac_minh' });
    await request(rescuePath, { action: 'phan_cong', teamId: team.id });
    await request(rescuePath, { action: 'ket_thuc' });
    const order = await request('/api/dieu-hanh/lenh', {
      title: 'Lệnh DEMO', summary: 'Nội dung mô phỏng', areaIds: [areas[0].id]
    });
    const orderPath = '/api/dieu-hanh/lenh/' + order.id;
    await request(orderPath, { action: 'phat' }, 409);
    await request(orderPath, { action: 'duyet' });
    await request(orderPath, { action: 'phat' });
    await request(orderPath, { action: 'xac_nhan', areaId: areas[0].id });
    await request(orderPath, { action: 'bao_cao', areaId: areas[0].id, report: 'Báo cáo DEMO' });
    await request(orderPath, { action: 'dong' });
    const code = 'TEST-' + randomUUID().slice(0, 8);
    await request('/api/danh-muc/diem', { code, name: 'Điểm DEMO', capacity: 10 });
    const visitPath = '/api/dieu-hanh/diem/' + code + '/luot';
    const visit = { direction: 'den', count: 8, requestId: randomUUID() };
    const firstVisit = await request(visitPath, visit);
    const repeatedVisit = await request(visitPath, visit);
    assert.equal(firstVisit.id, repeatedVisit.id);
    await request(visitPath, { ...visit, count:7 }, 409);
    await request(visitPath, { direction: 'den', count: 3, requestId: randomUUID() }, 409);
    await request(visitPath, { direction: 'di', count: 2, requestId: randomUUID() });
    const site = (await request('/api/dieu-hanh/diem')).data.find(x => x.code === code);
    assert.equal(site.occupied, 6);
  } finally {
    if (opened) {
      try { await request('/api/su-kien/ket-thuc', { incidentId }); } finally { server.kill(); }
    } else server.kill();
    if (server.exitCode === null && server.signalCode === null) await once(server, 'exit');
  }
});
