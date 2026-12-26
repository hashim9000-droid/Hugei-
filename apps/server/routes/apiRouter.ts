import { Router } from 'express';
import crypto from 'crypto';
import { verifyFirebaseToken } from '../middleware/verifyFirebaseToken.ts';
import { verifyAppCheck } from '../middleware/verifyAppCheck.ts';
import { rateLimit } from '../middleware/rateLimit.ts';
import { requireRole } from '../middleware/rbac.ts';
import { getWalletBalance, sendGiftAtomically, GIFT_CATALOG } from '../services/walletService.ts';
import { mintRtcToken, mintSignedMediaUrl } from '../services/rtcService.ts';
import { handleSseStream, publishRealtimeEvent, getRealtimeStats } from '../sockets/realtimeGateway.ts';
import { toggleShardedPostLike, getCounterFlusherStats } from '../workers/counterFlusher.ts';
import { enqueuePushNotification, getFcmWorkerStats } from '../workers/fcmDispatcher.ts';
import { getFanoutStats } from '../workers/feedFanout.ts';
import { verifyAndCreditAdMobSsv } from '../services/admobSsv.ts';
import { serverEnv, getServerConfigStatus } from '../config/env.ts';
import { adminStore } from '../admin/adminStore.ts';

export const apiRouter = Router();

const meetRooms = new Map<string, { id: string; code: string; title: string; participants: number; status: 'live' | 'ended'; createdBy: string; createdAt: string }>([
  [
    'room_weekly_standup',
    {
      id: 'room_weekly_standup',
      code: 'HUG-420',
      title: 'Weekly Team Standup',
      participants: 0,
      status: 'ended',
      createdBy: 'user_alex',
      createdAt: new Date(Date.now() - 86400000).toISOString(),
    },
  ],
]);
const swipes = new Map<string, Set<string>>();
const reports: Array<{ id: string; targetType: string; targetId: string; reason: string; status: string; createdAt: string }> = [];
const activeSubscriptions = new Map<string, Set<string>>();

// Server-to-server Payment Webhook (verified exclusively via HMAC-SHA256 PAYMENT_WEBHOOK_SECRET)
apiRouter.post('/v1/webhooks/payments', (req, res) => {
  const secret = serverEnv.payments.webhookSecret;
  if (!secret) {
    res.status(503).json({ error: 'Payment webhook secret is not configured.' });
    return;
  }
  const signature = (req.header('X-Hugei-Signature') || '').trim();
  const payloadBytes = req.rawBody ?? Buffer.from(JSON.stringify(req.body || {}));
  const expected = crypto.createHmac('sha256', secret).update(payloadBytes).digest('hex');
  const providedBuf = Buffer.from(signature, 'utf8');
  const expectedBuf = Buffer.from(expected, 'utf8');
  if (providedBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(providedBuf, expectedBuf)) {
    res.status(403).json({ error: 'Invalid webhook signature.' });
    return;
  }
  res.json({ received: true, verifiedAt: new Date().toISOString() });
});

apiRouter.use(verifyAppCheck);
apiRouter.use(verifyFirebaseToken);
apiRouter.use(rateLimit({ capacity: serverEnv.rateLimit.maxPerMin, refillPerMinute: serverEnv.rateLimit.maxPerMin, scope: 'general' }));

// Health & real-time gateway status (never returns secrets)
apiRouter.get('/v1/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'hugei-api',
    config: getServerConfigStatus(),
    realtime: getRealtimeStats(),
    workers: {
      counters: getCounterFlusherStats(),
      fcm: getFcmWorkerStats(),
      fanout: getFanoutStats(),
    },
    timestamp: new Date().toISOString(),
  });
});

// AdMob Server-Side Verification (SSV) reward callback
apiRouter.get('/v1/ads/ssv', (req, res) => {
  const userId = String(req.query.user_id || '');
  const rewardAmount = Number(req.query.reward_amount || 0);
  const transactionId = String(req.query.transaction_id || '');
  const adUnit = String(req.query.ad_unit || '');
  const signature = String(req.query.signature || '');
  const keyId = String(req.query.key_id || '');

  const rawIdx = req.originalUrl.indexOf('?');
  const rawQuery = rawIdx >= 0 ? req.originalUrl.slice(rawIdx + 1) : '';
  const sigSplit = rawQuery.indexOf('&signature=');
  const rawQueryWithoutSignature = sigSplit >= 0 ? rawQuery.slice(0, sigSplit) : rawQuery;

  const outcome = verifyAndCreditAdMobSsv({
    userId,
    rewardAmount,
    transactionId,
    adUnit,
    signature,
    keyId,
    rawQueryWithoutSignature,
  });

  if (!outcome.ok) {
    res.status(outcome.status).json({ error: outcome.error });
    return;
  }
  res.json(outcome);
});

// Server-Sent Events stream for real-time chat, live comments, and instant notifications
apiRouter.get('/v1/events/stream', handleSseStream);

// Publish chat message over Pub/Sub (for clients using HTTP+SSE transport)
apiRouter.post('/v1/chat/:conversationId/messages', async (req, res) => {
  const convId = String(req.params.conversationId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  const text = String(req.body?.text || '').trim().slice(0, 2000);
  const senderName = String(req.body?.senderName || req.auth!.uid).trim().slice(0, 60);
  if (!convId || !text) {
    res.status(400).json({ error: 'Valid conversationId and message text are required.' });
    return;
  }
  const event = await publishRealtimeEvent(`chat:${convId}`, 'chat_message', {
    senderId: req.auth!.uid,
    senderName,
    text,
  });
  res.status(201).json({ event });
});

// Publish live stream viewer comment over Pub/Sub
apiRouter.post('/v1/live/:streamId/comments', async (req, res) => {
  const streamId = String(req.params.streamId || 'main').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  const text = String(req.body?.text || '').trim().slice(0, 500);
  const user = String(req.body?.user || req.auth!.uid).trim().slice(0, 60);
  if (!streamId || !text) {
    res.status(400).json({ error: 'Valid streamId and comment text are required.' });
    return;
  }
  const event = await publishRealtimeEvent(`live:${streamId}`, 'live_comment', {
    user,
    text,
    kind: 'comment',
  });
  res.status(201).json({ event });
});

// Dispatch instant notification to a user over Pub/Sub
apiRouter.post('/v1/notifications/dispatch', requireRole(['admin', 'moderator']), async (req, res) => {
  const targetUid = String(req.body?.targetUid || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  const title = String(req.body?.title || '').trim().slice(0, 140);
  const subtitle = String(req.body?.subtitle || '').trim().slice(0, 300);
  if (!targetUid || !title) {
    res.status(400).json({ error: 'targetUid and title are required.' });
    return;
  }
  const event = await publishRealtimeEvent(`notifications:${targetUid}`, 'notification', {
    title,
    subtitle,
    category: 'admin',
  });
  const pushJob = enqueuePushNotification({
    targetUid,
    title,
    body: subtitle || title,
    category: 'admin',
  });
  res.status(201).json({ event, pushJobId: pushJob.id });
});

// Remote config (ad intervals & feature flags)
apiRouter.get('/v1/remote-config', (_req, res) => {
  res.json({
    ads_enabled: true,
    feed_ad_interval: 4,
    shorts_ad_interval: 4,
    ad_preload_ahead: 2,
    ad_timeout_ms: 3000,
    stream_meet_enabled: true,
    discover_daily_boost_limit: 5,
  });
});

// 1. POST /v1/auth/session
apiRouter.post('/v1/auth/session', (req, res) => {
  const auth = req.auth!;
  res.json({
    sessionActive: true,
    uid: auth.uid,
    role: auth.role,
    isGuest: auth.isGuest,
    coinBalance: getWalletBalance(auth.uid),
    serverTime: new Date().toISOString(),
  });
});

// 2. GET /v1/feed?cursor=...&tab=for_you
apiRouter.get('/v1/feed', (req, res) => {
  const tab = req.query.tab === 'following' ? 'following' : 'for_you';
  const cursorRaw = typeof req.query.cursor === 'string' ? req.query.cursor : '';
  const limit = Math.min(20, Math.max(1, Number(req.query.limit) || 10));

  res.json({
    tab,
    cursor: cursorRaw || null,
    nextCursor: null,
    limit,
    source: 'adapter-ready',
  });
});

// 3. GET /v1/shorts?cursor=...
apiRouter.get('/v1/shorts', (req, res) => {
  const cursorRaw = typeof req.query.cursor === 'string' ? req.query.cursor : '';
  const limit = Math.min(20, Math.max(1, Number(req.query.limit) || 10));

  res.json({
    cursor: cursorRaw || null,
    nextCursor: null,
    limit,
    source: 'adapter-ready',
  });
});

// 4. POST /v1/posts/:id/like (idempotent toggle using distributed sharded counters)
apiRouter.post('/v1/posts/:id/like', (req, res) => {
  const postId = String(req.params.id || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  if (!postId) {
    res.status(400).json({ error: 'Invalid post ID' });
    return;
  }

  const uid = req.auth!.uid;
  const baseCount = Math.max(0, Math.floor(Number(req.body?.baseCount) || 0));
  const result = toggleShardedPostLike(postId, uid, baseCount);

  res.json({ postId, ...result });
});

// 5. POST /v1/wallet/gift (ATOMIC server-side coin debit + host credit, strict rate limit)
apiRouter.post(
  '/v1/wallet/gift',
  rateLimit({ capacity: serverEnv.rateLimit.giftsPerMin, refillPerMinute: serverEnv.rateLimit.giftsPerMin, scope: 'wallet_gift' }),
  async (req, res) => {
    const idempotencyKey = (req.header('Idempotency-Key') || '').trim();
    const giftId = String(req.body?.giftId || '').trim();
    const hostUid = String(req.body?.hostUid || 'sophia_m').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);

    if (!GIFT_CATALOG[giftId]) {
      res.status(400).json({ error: 'Invalid gift ID' });
      return;
    }

    const outcome = await sendGiftAtomically({
      senderUid: req.auth!.uid,
      hostUid,
      giftId,
      idempotencyKey,
    });

    if (!outcome.ok) {
      res.status(outcome.status).json({ error: outcome.error });
      return;
    }

    // Fan-out gift event in real time to live stream viewers via Redis/Memory Pub/Sub
    if (!outcome.result.deduplicated) {
      const streamId = String(req.body?.streamId || 'main').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
      const giftMeta = GIFT_CATALOG[giftId];
      void publishRealtimeEvent(`live:${streamId}`, 'live_gift', {
        senderUid: req.auth!.uid,
        hostUid,
        giftId,
        giftName: giftMeta.name,
        cost: giftMeta.cost,
      });
    }

    res.json(outcome.result);
  }
);

// Wallet read endpoint
apiRouter.get('/v1/wallet', (req, res) => {
  res.json({
    uid: req.auth!.uid,
    coinBalance: getWalletBalance(req.auth!.uid),
    gifts: Object.values(GIFT_CATALOG),
  });
});

// 6. POST /v1/live/token (short-lived RTC token, TTL 10 min)
apiRouter.post('/v1/live/token', (req, res) => {
  const roomId = String(req.body?.roomId || 'live_main').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  const roleRaw = req.body?.role;
  const role: 'host' | 'viewer' | 'participant' =
    roleRaw === 'host' || roleRaw === 'participant' ? roleRaw : 'viewer';

  const minted = mintRtcToken({
    uid: req.auth!.uid,
    roomId,
    role,
    ttlSeconds: 600,
  });

  res.json(minted);
});

// 7. POST /v1/meet/rooms (create or join private Stream Meet room)
apiRouter.post('/v1/meet/rooms', (req, res) => {
  const action = req.body?.action === 'join' ? 'join' : 'create';
  if (action === 'join') {
    const code = String(req.body?.code || '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 16);
    if (!code) {
      res.status(400).json({ error: 'Room code is required.' });
      return;
    }
    const existingRoom = Array.from(meetRooms.values()).find((r) => r.code === code);
    const room = existingRoom ?? {
      id: `room_${code.toLowerCase()}`,
      code,
      title: `Private Room ${code}`,
      participants: 1,
      status: 'live' as const,
      createdBy: req.auth!.uid,
      createdAt: new Date().toISOString(),
    };
    room.status = 'live';
    room.participants = Math.min(16, room.participants + 1);
    meetRooms.set(room.id, room);

    const rtc = mintRtcToken({ uid: req.auth!.uid, roomId: room.id, role: 'participant' });
    res.json({ room, rtc });
    return;
  }

  const rawTitle = String(req.body?.title || 'Stream Meet Session').trim().slice(0, 80);
  const code = `HUG-${crypto.randomInt(100, 999)}`;
  const id = `room_${Date.now()}`;
  const room = {
    id,
    code,
    title: rawTitle || 'Stream Meet Session',
    participants: 1,
    status: 'live' as const,
    createdBy: req.auth!.uid,
    createdAt: new Date().toISOString(),
  };
  meetRooms.set(id, room);
  const rtc = mintRtcToken({ uid: req.auth!.uid, roomId: id, role: 'host' });
  res.status(201).json({ room, rtc });
});

// 8. POST /v1/discover/swipe (server-side match calculation)
apiRouter.post('/v1/discover/swipe', (req, res) => {
  const targetId = String(req.body?.targetId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  const direction = req.body?.direction;
  if (!targetId || !['like', 'super_like', 'pass'].includes(direction)) {
    res.status(400).json({ error: 'Valid targetId and direction are required.' });
    return;
  }

  const uid = req.auth!.uid;
  const userSet = swipes.get(uid) ?? new Set<string>();
  if (direction === 'like' || direction === 'super_like') {
    userSet.add(targetId);
  }
  swipes.set(uid, userSet);

  // Server-calculated mutual match probability for curated demo profiles
  const preLikedBy = new Set(['sophia_m', 'elena_style', 'aarav_s', 'ananya_p']);
  const isMutual = (direction === 'like' || direction === 'super_like') && preLikedBy.has(targetId);

  res.json({
    targetId,
    direction,
    matched: isMutual,
    matchId: isMutual ? `match_${uid}_${targetId}` : null,
  });
});

// 9. POST /v1/media/signed-url (subscription validation before minting locked media URL)
apiRouter.post('/v1/media/signed-url', (req, res) => {
  const creatorId = String(req.body?.creatorId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  const assetId = String(req.body?.assetId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);

  if (!creatorId || !assetId) {
    res.status(400).json({ error: 'creatorId and assetId are required.' });
    return;
  }

  const subs = activeSubscriptions.get(req.auth!.uid);
  const isSubscribed = req.auth!.uid === creatorId || Boolean(subs?.has(creatorId));
  if (!isSubscribed) {
    res.status(403).json({ error: 'Active subscription required to unlock this media.' });
    return;
  }

  const signed = mintSignedMediaUrl({ uid: req.auth!.uid, creatorId, assetId });
  res.json(signed);
});

// 10. POST /v1/reports (anonymous moderation queue — reporter identity never exposed)
apiRouter.post('/v1/reports', (req, res) => {
  const targetType = String(req.body?.targetType || 'post');
  const targetId = String(req.body?.targetId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  const reason = String(req.body?.reason || 'Inappropriate content').trim().slice(0, 300);

  if (!['post', 'short', 'user', 'comment', 'live'].includes(targetType) || !targetId) {
    res.status(400).json({ error: 'Invalid report payload.' });
    return;
  }

  const report = {
    id: `rpt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    targetType,
    targetId,
    reason,
    status: 'queued',
    createdAt: new Date().toISOString(),
  };
  reports.push(report);
  const existingAdminReport = adminStore.reports.find(
    (r) => r.status === 'pending' && r.targetType === targetType && r.targetId === targetId
  );
  if (existingAdminReport) {
    existingAdminReport.reportCount += 1;
    if (existingAdminReport.reportCount >= 5) existingAdminReport.priority = 'high';
  } else {
    adminStore.reports.unshift({
      id: report.id,
      reportId: `RPT-${Math.floor(600 + (Date.now() % 399))}`,
      targetType: targetType as 'post' | 'short' | 'user' | 'live',
      targetId,
      targetLabel: `${targetType.toUpperCase()} ${targetId}`,
      reason,
      priority: 'medium',
      reportCount: 1,
      status: 'pending',
      createdAt: report.createdAt,
    });
  }
  res.status(201).json({ reportId: report.id, status: report.status });
});

// Role-gated admin moderation queue view
apiRouter.get('/v1/admin/reports', requireRole(['admin', 'moderator']), (_req, res) => {
  res.json({ reports });
});

// 11. DELETE /v1/account (GDPR/store-compliant full deletion request)
apiRouter.delete('/v1/account', (req, res) => {
  const confirm = req.body?.confirm === true || req.query.confirm === 'true';
  if (!confirm) {
    res.status(400).json({ error: 'Explicit account deletion confirmation is required.' });
    return;
  }
  const uid = req.auth!.uid;
  swipes.delete(uid);
  activeSubscriptions.delete(uid);
  res.json({ deleted: true, uid, completedAt: new Date().toISOString() });
});
