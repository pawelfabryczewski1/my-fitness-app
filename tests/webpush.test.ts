import { createECDH, createPublicKey, randomBytes, verify } from 'node:crypto';
import { describe, expect, it } from 'vitest';
// @ts-expect-error no types for http_ece; used only to check our encryption against a reference implementation
import * as eceMod from 'http_ece';
const ece = (eceMod as { default?: unknown }).default ?? eceMod;
import { b64urlDecode, b64urlEncode, encryptPayload, generateVapidKeys, hashSecret, vapidAuthorization } from '../supabase/functions/_shared/webpush';

describe('web push (RFC 8291 / 8292)', () => {
  it('a reference decrypter reads our aes128gcm payload', async () => {
    const ua = createECDH('prime256v1');
    ua.generateKeys();
    const auth = randomBytes(16);
    const sub = { endpoint: 'https://push.example.com/x', keys: { p256dh: b64urlEncode(ua.getPublicKey()), auth: b64urlEncode(auth) } };
    const msg = JSON.stringify({ title: 'LevelApp', body: 'FULL-01 at 18:00', url: '/calendar?open=1' });
    const body = await encryptPayload(sub, new TextEncoder().encode(msg));
    const plain = ece.decrypt(Buffer.from(body), { version: 'aes128gcm', privateKey: ua, authSecret: auth });
    expect(plain.toString('utf8')).toBe(msg);
  });

  it('signs a VAPID JWT that verifies with the public key', async () => {
    const keys = await generateVapidKeys('mailto:owner@example.com');
    const header = await vapidAuthorization('https://fcm.googleapis.com/fcm/send/abc', keys, 1_700_000_000_000);
    const m = /^vapid t=([^.]+)\.([^.]+)\.([^,]+), k=(.+)$/.exec(header)!;
    expect(m[4]).toBe(keys.publicKey);
    const claims = JSON.parse(new TextDecoder().decode(b64urlDecode(m[2])));
    expect(claims.aud).toBe('https://fcm.googleapis.com');
    expect(claims.exp).toBe(1_700_000_000 + 12 * 3600);
    const raw = b64urlDecode(keys.publicKey);
    const pub = createPublicKey({ key: { kty: 'EC', crv: 'P-256', x: b64urlEncode(raw.slice(1, 33)), y: b64urlEncode(raw.slice(33)) }, format: 'jwk' });
    const ok = verify('sha256', Buffer.from(`${m[1]}.${m[2]}`), { key: pub, dsaEncoding: 'ieee-p1363' }, Buffer.from(b64urlDecode(m[3])));
    expect(ok).toBe(true);
  });

  it('hashes feed secrets', async () => {
    expect(await hashSecret('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });
});
