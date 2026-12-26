import crypto from 'crypto';
import { serverEnv } from '../config/env.ts';
import { creditWallet } from './walletService.ts';

const processedSsvTxIds = new Set<string>();
const MAX_PROCESSED_TX = 10_000;

export interface SsvVerificationParams {
  userId: string;
  rewardAmount: number;
  transactionId: string;
  adUnit: string;
  signature: string;
  keyId: string;
  rawQueryWithoutSignature: string;
}

/**
 * Verifies Google AdMob Server-Side Verification (SSV) callbacks exclusively on the server.
 * Prevents clients from self-crediting rewarded ad coins.
 *
 * In production, verify `signature` against Google's rotating public ECDSA keys fetched from:
 * https://gstatic.com/admob/reward/verifier-keys.json matched by `key_id`.
 * When SERVER_ADMOB_SSV_VERIFY_KEY is set, validates HMAC-SHA256 digest with timing-safe comparison.
 */
export function verifyAndCreditAdMobSsv(
  params: SsvVerificationParams
): { ok: true; newBalance: number; deduplicated: boolean } | { ok: false; status: number; error: string } {
  const uid = params.userId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  const txId = params.transactionId.replace(/[^a-zA-Z0-9_.:-]/g, '').slice(0, 128);
  const amount = Math.floor(params.rewardAmount);

  if (!uid || !txId || !Number.isFinite(amount) || amount <= 0 || amount > 500) {
    return { ok: false, status: 400, error: 'Invalid SSV reward parameters.' };
  }

  if (processedSsvTxIds.has(txId)) {
    return { ok: true, newBalance: creditWallet(uid, 0), deduplicated: true };
  }

  if (!serverEnv.admob.ssvEnabled) {
    return { ok: false, status: 503, error: 'AdMob SSV reward verification is disabled.' };
  }

  const secret = serverEnv.admob.ssvVerifyKey;
  if (secret) {
    const expected = crypto
      .createHmac('sha256', secret)
      .update(params.rawQueryWithoutSignature)
      .digest('hex');

    const providedBuf = Buffer.from(params.signature || '', 'utf8');
    const expectedBuf = Buffer.from(expected, 'utf8');

    if (
      providedBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(providedBuf, expectedBuf)
    ) {
      return { ok: false, status: 403, error: 'Invalid SSV signature.' };
    }
  } else if (serverEnv.isProduction) {
    return { ok: false, status: 503, error: 'AdMob SSV verifier key is not configured.' };
  }

  if (processedSsvTxIds.size >= MAX_PROCESSED_TX) {
    const oldest = processedSsvTxIds.values().next().value;
    if (oldest) processedSsvTxIds.delete(oldest);
  }
  processedSsvTxIds.add(txId);

  const newBalance = creditWallet(uid, amount);
  return { ok: true, newBalance, deduplicated: false };
}
