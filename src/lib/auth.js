import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export const lifetime = 8 * 60 * 60;

export function configured(key) {
  return typeof key === 'string' && key.length >= 32;
}

function equal(left, right) {
  const digest = (text) => createHash('sha256').update(text).digest();
  return timingSafeEqual(digest(left), digest(right));
}

export function login(password, key, now = Date.now()) {
  if (!configured(key) || typeof password !== 'string' || !equal(password, key)) return null;
  const payload = (now + lifetime * 1000) + '.' + randomBytes(16).toString('hex');
  return payload + '.' + signature(payload, key);
}

function signature(payload, key) {
  return createHmac('sha256', key).update('portfolio-editor:' + payload).digest('base64url');
}

export function signedIn(cookie, key, now = Date.now()) {
  if (!configured(key) || !cookie || cookie.length > 128) return false;
  const [expires, nonce, mac, ...extra] = cookie.split('.');
  return extra.length === 0 && Number(expires) > now && !!nonce && !!mac &&
    equal(mac, signature(expires + '.' + nonce, key));
}

export function sameOrigin(request, origin) {
  return request.headers.get('origin') === origin &&
    ['same-origin', null].includes(request.headers.get('sec-fetch-site'));
}
