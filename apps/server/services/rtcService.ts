import crypto from 'crypto';
import { serverEnv } from '../config/env.ts';

/**
 * Mints a short-lived RTC/SFU token (TTL 10 minutes) using HMAC-SHA256.
 * Never exposes API secrets to clients.
 */
export function mintRtcToken(params: {
  uid: string;
  roomId: string;
  role: 'host' | 'viewer' | 'participant';
  ttlSeconds?: number;
}): { token: string; expiresAt: string; roomId: string; provider: string; wsUrl: string } {
  const ttl = Math.min(600, Math.max(60, params.ttlSeconds ?? 600));
  const nowSec = Math.floor(Date.now() / 1000);
  const expSec = nowSec + ttl;

  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(
    JSON.stringify({
      sub: params.uid,
      room: params.roomId,
      role: params.role,
      iat: nowSec,
      exp: expSec,
      iss: serverEnv.rtc.livekitApiKey,
    })
  ).toString('base64url');

  const signature = crypto
    .createHmac('sha256', serverEnv.rtc.livekitApiSecret)
    .update(`${header}.${payload}`)
    .digest('base64url');

  return {
    token: `${header}.${payload}.${signature}`,
    expiresAt: new Date(expSec * 1000).toISOString(),
    roomId: params.roomId,
    provider: serverEnv.rtc.provider,
    wsUrl: serverEnv.rtc.livekitUrl,
  };
}

/**
 * Mints a short-lived signed URL token for subscriber-locked media after server subscription verification.
 */
export function mintSignedMediaUrl(params: {
  uid: string;
  creatorId: string;
  assetId: string;
  ttlSeconds?: number;
}): { signedPath: string; expiresAt: string } {
  const expSec = Math.floor(Date.now() / 1000) + (params.ttlSeconds ?? 300);
  const data = `${params.uid}:${params.creatorId}:${params.assetId}:${expSec}`;
  const sig = crypto.createHmac('sha256', serverEnv.media.signingSecret).update(data).digest('base64url');
  const basePath = serverEnv.media.cdnBaseUrl
    ? `${serverEnv.media.cdnBaseUrl.replace(/\/+$/, '')}/asset/${encodeURIComponent(params.assetId)}`
    : `/api/v1/media/asset/${encodeURIComponent(params.assetId)}`;
  return {
    signedPath: `${basePath}?exp=${expSec}&sig=${sig}`,
    expiresAt: new Date(expSec * 1000).toISOString(),
  };
}
