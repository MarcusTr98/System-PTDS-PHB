import { execFileSync } from 'node:child_process';
import { X509Certificate } from 'node:crypto';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { networkInterfaces } from 'node:os';
import { join } from 'node:path';
import { isIPv4 } from 'node:net';

const folder = 'backups/wifi';
function issue(ip) {
  const dir = mkdtempSync(join(folder, 'issue-'));
  const run = (...args) => execFileSync('openssl', args, { cwd: dir, stdio: 'pipe' });
  try {
    writeFileSync(
      join(dir, 'config'),
      `[req]
distinguished_name=dn
[dn]
[ca]
basicConstraints=critical,CA:true,pathlen:0
keyUsage=critical,keyCertSign,cRLSign
subjectKeyIdentifier=hash
[web]
basicConstraints=critical,CA:false
keyUsage=critical,digitalSignature,keyEncipherment
extendedKeyUsage=serverAuth
subjectAltName=IP:${ip}
`
    );
    run(
      'req',
      '-config',
      'config',
      '-extensions',
      'ca',
      '-new',
      '-x509',
      '-nodes',
      '-newkey',
      'rsa:3072',
      '-sha256',
      '-days',
      '90',
      '-subj',
      '/CN=Hong Bang local rehearsal ' + ip,
      '-keyout',
      'issuer.key',
      '-out',
      'ca.pem'
    );
    run(
      'req',
      '-config',
      'config',
      '-new',
      '-nodes',
      '-newkey',
      'rsa:2048',
      '-subj',
      '/CN=' + ip,
      '-keyout',
      'server.key',
      '-out',
      'web.csr'
    );
    run(
      'x509',
      '-req',
      '-in',
      'web.csr',
      '-CA',
      'ca.pem',
      '-CAkey',
      'issuer.key',
      '-CAcreateserial',
      '-days',
      '60',
      '-sha256',
      '-extfile',
      'config',
      '-extensions',
      'web',
      '-out',
      'server.pem'
    );
    run('x509', '-in', 'ca.pem', '-outform', 'DER', '-out', 'HongBang.cer');
    for (const file of ['server.key', 'server.pem', 'HongBang.cer'])
      renameSync(join(dir, file), join(folder, file));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
export function wifiOptions() {
  const ip =
    process.env.HB_WIFI_IP ||
    execFileSync('ipconfig', ['getifaddr', 'en0'], { encoding: 'utf8' }).trim();
  if (
    !isIPv4(ip) ||
    !/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip) ||
    !Object.values(networkInterfaces())
      .flat()
      .some((e) => e.address === ip)
  )
    throw Error('Chọn địa chỉ IPv4 nội bộ của Mac qua HB_WIFI_IP.');
  mkdirSync(folder, { recursive: true, mode: 0o700 });
  const pem = join(folder, 'server.pem');
  const cert = existsSync(pem) && new X509Certificate(readFileSync(pem));
  if (!cert || !cert.checkIP(ip) || Date.parse(cert.validTo) < Date.now() + 86400000) issue(ip);
  chmodSync(join(folder, 'server.key'), 0o600);
  return {
    ip,
    origin: 'https://' + ip + ':3443',
    tls: {
      key: readFileSync(join(folder, 'server.key')),
      cert: readFileSync(pem),
      minVersion: 'TLSv1.2',
    },
  };
}
