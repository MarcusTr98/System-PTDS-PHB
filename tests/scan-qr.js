import jsQR from 'jsqr';
import { PNG } from 'pngjs';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

export async function scanQr(download, base, incidentId) {
  const { data, width, height } = PNG.sync.read(await readFile(await download.path()));
  const qr = jsQR(new Uint8ClampedArray(data), width, height);
  assert.equal(qr?.data, base + '/?baoTin=' + incidentId + '#page/map/report');
  return qr.data;
}
