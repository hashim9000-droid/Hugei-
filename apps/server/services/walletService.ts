export interface GiftCatalogItem {
  id: string;
  name: string;
  cost: number;
}

export const GIFT_CATALOG: Record<string, GiftCatalogItem> = {
  angel: { id: 'angel', name: 'Angel', cost: 500 },
  tiger: { id: 'tiger', name: 'Tiger', cost: 1000 },
  sparkle: { id: 'sparkle', name: 'Sparkle', cost: 250 },
  fire_burst: { id: 'fire_burst', name: 'Fire Burst', cost: 300 },
  crown: { id: 'crown', name: 'Crown', cost: 100 },
  love_heart: { id: 'love_heart', name: 'Love Heart', cost: 50 },
};

export interface WalletTransferResult {
  transactionId: string;
  senderBalance: number;
  hostBalance: number;
  giftId: string;
  cost: number;
  deduplicated: boolean;
}

// Stateless-compatible in-memory wallet store with idempotency ledger.
// Replace with Firestore runTransaction() or PostgreSQL SERIALIZABLE txn in distributed prod.
const balances = new Map<string, number>([
  ['demo_guest', 100],
  ['user_alex', 1200],
  ['sophia_m', 2840],
  ['elena_style', 950],
]);

const idempotencyResults = new Map<string, WalletTransferResult>();
const inFlightKeys = new Set<string>();

export function getWalletBalance(uid: string): number {
  if (!balances.has(uid)) {
    balances.set(uid, 100);
  }
  return balances.get(uid) ?? 100;
}

export function creditWallet(uid: string, amount: number): number {
  const safeAmount = Math.max(0, Math.floor(amount));
  const next = getWalletBalance(uid) + safeAmount;
  balances.set(uid, next);
  return next;
}

/**
 * Atomic server-side coin debit + host credit with strict Idempotency-Key deduplication.
 */
export async function sendGiftAtomically(params: {
  senderUid: string;
  hostUid: string;
  giftId: string;
  idempotencyKey: string;
}): Promise<{ ok: true; result: WalletTransferResult } | { ok: false; status: number; error: string }> {
  const { senderUid, hostUid, giftId, idempotencyKey } = params;

  const gift = GIFT_CATALOG[giftId];
  if (!gift) {
    return { ok: false, status: 400, error: 'Unknown gift item.' };
  }
  if (senderUid === hostUid) {
    return { ok: false, status: 400, error: 'Cannot send a gift to yourself.' };
  }
  if (!idempotencyKey || idempotencyKey.length < 8 || idempotencyKey.length > 128) {
    return { ok: false, status: 400, error: 'Valid Idempotency-Key header is required.' };
  }

  const scopedKey = `${senderUid}:${idempotencyKey}`;
  const cached = idempotencyResults.get(scopedKey);
  if (cached) {
    return { ok: true, result: { ...cached, deduplicated: true } };
  }
  if (inFlightKeys.has(scopedKey)) {
    return { ok: false, status: 409, error: 'Gift transfer already in progress.' };
  }

  inFlightKeys.add(scopedKey);
  try {
    const senderBalance = getWalletBalance(senderUid);
    if (senderBalance < gift.cost) {
      return { ok: false, status: 402, error: 'Insufficient coin balance.' };
    }

    const nextSender = senderBalance - gift.cost;
    const nextHost = getWalletBalance(hostUid) + gift.cost;
    balances.set(senderUid, nextSender);
    balances.set(hostUid, nextHost);

    const result: WalletTransferResult = {
      transactionId: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      senderBalance: nextSender,
      hostBalance: nextHost,
      giftId: gift.id,
      cost: gift.cost,
      deduplicated: false,
    };
    idempotencyResults.set(scopedKey, result);
    if (idempotencyResults.size > 5000) {
      const oldest = idempotencyResults.keys().next().value;
      if (oldest) idempotencyResults.delete(oldest);
    }
    return { ok: true, result };
  } finally {
    inFlightKeys.delete(scopedKey);
  }
}
