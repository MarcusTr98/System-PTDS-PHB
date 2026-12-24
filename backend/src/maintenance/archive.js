import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { open, mkdir, rename, rm } from 'node:fs/promises';
import { pipeline } from 'node:stream/promises';
import { join } from 'node:path';

export function archiveKey(env = process.env) {
  const secret = env.BACKUP_KEY;
  if (!/^[a-f0-9]{64}$/i.test(secret || '') || secret.toLowerCase() === env.MFA_KEY?.toLowerCase())
    throw Error('Cần BACKUP_KEY 32 byte dạng hex, tách riêng MFA_KEY.');
  return Buffer.from(secret, 'hex');
}
const names = ['01-schema.sql', '02-data.sql'];
async function seal(input, path, key, label) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(Buffer.from(label));
  const out = createWriteStream(path, { flags: 'wx', mode: 0o600 });
  out.write(iv);
  await pipeline(createReadStream(input), cipher, out);
  const file = await open(path, 'a');
  try {
    await file.appendFile(cipher.getAuthTag());
    await file.sync();
  } finally {
    await file.close();
  }
}
async function unseal(path, output, key, label) {
  const file = await open(path, 'r');
  try {
    const { size } = await file.stat();
    if (size <= 28) throw Error('Bản sao không hợp lệ.');
    const read = async (n, start) => (await file.read(Buffer.alloc(n), 0, n, start)).buffer;
    const cipher = createDecipheriv('aes-256-gcm', key, await read(12, 0));
    cipher.setAAD(Buffer.from(label));
    cipher.setAuthTag(await read(16, size - 16));
    await pipeline(
      file.createReadStream({ start: 12, end: size - 17 }),
      cipher,
      createWriteStream(output, { flags: 'wx', mode: 0o600 })
    );
  } finally {
    await file.close();
  }
}
export async function archive(dir, files, id, key, restore = false) {
  const pending = join(dir, '.pending-' + id);
  const final = join(dir, id);
  await mkdir(pending, { mode: 0o700 });
  try {
    for (const [i, name] of names.entries()) {
      if (restore) await unseal(join(files, name + '.gcm'), join(pending, name), key, id + name);
      else await seal(files[i], join(pending, name + '.gcm'), key, id + name);
    }
    await rename(pending, final);
    return final;
  } catch (error) {
    await rm(pending, { recursive: true, force: true });
    throw error;
  }
}
