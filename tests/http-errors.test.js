import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { HttpError, readJson } from '../backend/src/shared/http-errors.js';
test('Đọc đối tượng JSON qua nhiều đoạn', async () => {
  assert.deepEqual(await readJson(Readable.from(['{"name":','"A"}'])), { name:'A' });
});
test('Phân biệt JSON sai và dữ liệu quá dài', async () => {
  for (const body of ['{', 'null', '[]']) {
    await assert.rejects(readJson(Readable.from([body])), error => error instanceof HttpError && error.status === 400);
  }
  await assert.rejects(readJson(Readable.from(['"đ"']), 3), error => error.status === 413);
});
