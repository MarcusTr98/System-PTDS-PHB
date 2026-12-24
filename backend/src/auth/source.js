import { isIP } from 'node:net';
export function source(req, env = process.env) {
  const peer = req.socket.remoteAddress;
  const hops = Number(env.TRUST_PROXY_HOPS ?? (env.RENDER === 'true' ? 1 : 0));
  if (!Number.isInteger(hops) || hops < 1 || hops > 8) return peer;
  const ip = req.headers['x-forwarded-for']?.split(',').at(-hops)?.trim();
  if (!isIP(ip)) return peer;
  return isIP(ip) === 6 ? new URL('http://[' + ip + ']/').hostname : ip;
}
