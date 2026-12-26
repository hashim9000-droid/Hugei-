import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const EPHEMERAL_FALLBACK = crypto.randomBytes(32).toString('hex');

function cleanString(value: string | undefined): string {
  const trimmed = (value || '').trim();
  if (
    !trimmed ||
    trimmed.includes('REPLACE_ME') ||
    trimmed.startsWith('your_server_only_') ||
    trimmed.startsWith('your-project') ||
    trimmed.startsWith('generate_with_openssl') ||
    trimmed.includes('yourdomain.com')
  ) {
    return '';
  }
  return trimmed;
}

function parseBool(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value.trim() === '') return fallback;
  return value.trim().toLowerCase() === 'true' || value.trim() === '1';
}

function parseIntClamped(value: string | undefined, fallback: number, min: number, max: number): number {
  const parsed = Number.parseInt(value || '', 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

function parseList(value: string | undefined): string[] {
  return (value || '')
    .split(',')
    .map((item) => item.trim())
    .filter((item) => Boolean(item) && !item.includes('yourdomain.com'));
}

function normalizePrivateKey(value: string | undefined): string {
  const cleaned = cleanString(value);
  if (!cleaned) return '';
  return cleaned.replace(/\\n/g, '\n');
}

const rawNodeEnv = (process.env.NODE_ENV || 'development').trim().toLowerCase();
const nodeEnv: 'development' | 'staging' | 'production' | 'test' =
  rawNodeEnv === 'production' || rawNodeEnv === 'staging' || rawNodeEnv === 'test'
    ? rawNodeEnv
    : 'development';

const redisUrl = cleanString(process.env.REDIS_URL || process.env.SERVER_REDIS_URL);
const livekitApiSecret = cleanString(process.env.LIVEKIT_API_SECRET || process.env.SERVER_LIVEKIT_API_SECRET);
const mediaSigningSecret = cleanString(process.env.MEDIA_SIGNING_SECRET || process.env.SERVER_SIGNED_MEDIA_SECRET);
const jwtSessionSecret = cleanString(process.env.JWT_SESSION_SECRET);
const paymentWebhookSecret = cleanString(process.env.PAYMENT_WEBHOOK_SECRET || process.env.SERVER_MODERATION_WEBHOOK_SECRET);
const admobSsvVerifyKey = cleanString(process.env.SERVER_ADMOB_SSV_VERIFY_KEY);

const allowedOriginsRaw = process.env.SERVER_ALLOWED_ORIGINS || process.env.SERVER_CORS_ALLOWED_ORIGINS;

/**
 * Centralized, strictly server-only environment configuration.
 * NEVER import this module inside apps/client or any browser bundle.
 */
export const serverEnv = {
  nodeEnv,
  isProduction: nodeEnv === 'production',
  port: parseIntClamped(process.env.SERVER_PORT || process.env.PORT, 3000, 1, 65535),
  allowedOrigins: parseList(allowedOriginsRaw),
  adminEmails: new Set(parseList(process.env.SERVER_ADMIN_EMAILS).map((email) => email.toLowerCase())),
  enforceAppCheck: parseBool(process.env.SERVER_ENFORCE_APP_CHECK, nodeEnv === 'production'),

  firebaseAdmin: {
    projectId: cleanString(process.env.FIREBASE_ADMIN_PROJECT_ID),
    clientEmail: cleanString(process.env.FIREBASE_ADMIN_CLIENT_EMAIL),
    privateKey: normalizePrivateKey(process.env.FIREBASE_ADMIN_PRIVATE_KEY),
  },

  redis: {
    url: redisUrl,
    tlsEnabled: parseBool(process.env.REDIS_TLS_ENABLED, redisUrl.startsWith('rediss://')),
  },

  rtc: {
    provider: cleanString(process.env.RTC_PROVIDER || process.env.SERVER_RTC_PROVIDER) || 'livekit',
    livekitUrl: cleanString(process.env.LIVEKIT_URL || process.env.SERVER_LIVEKIT_WS_URL) || 'wss://rtc.hugei.example/ws',
    livekitApiKey: cleanString(process.env.LIVEKIT_API_KEY || process.env.SERVER_LIVEKIT_API_KEY) || 'hugei-local-rtc',
    livekitApiSecret: livekitApiSecret || EPHEMERAL_FALLBACK,
    hasConfiguredSecret: Boolean(livekitApiSecret),
  },

  media: {
    cdnBaseUrl: cleanString(process.env.MEDIA_CDN_BASE_URL),
    signingSecret: mediaSigningSecret || EPHEMERAL_FALLBACK,
    hasConfiguredSecret: Boolean(mediaSigningSecret),
  },

  admob: {
    ssvEnabled: parseBool(process.env.ADMOB_SSV_ENABLED, true),
    ssvVerifyKey: admobSsvVerifyKey,
  },

  auth: {
    jwtSessionSecret: jwtSessionSecret || EPHEMERAL_FALLBACK,
    hasConfiguredJwtSecret: Boolean(jwtSessionSecret),
  },

  rateLimit: {
    maxPerMin: parseIntClamped(process.env.RATE_LIMIT_MAX_PER_MIN, 120, 10, 5000),
    giftsPerMin: parseIntClamped(process.env.RATE_LIMIT_GIFTS_PER_MIN, 20, 1, 500),
  },

  payments: {
    webhookSecret: paymentWebhookSecret,
    hasConfiguredWebhookSecret: Boolean(paymentWebhookSecret),
  },

  pubsubTopics: {
    notifications: cleanString(process.env.PUBSUB_TOPIC_NOTIFICATIONS) || 'hugei-notifications',
    moderation: cleanString(process.env.PUBSUB_TOPIC_MODERATION) || 'hugei-moderation',
    mediaTranscode: cleanString(process.env.PUBSUB_TOPIC_MEDIA_TRANSCODE) || 'hugei-media-transcode',
  },
} as const;

export function isOriginAllowed(origin: string | undefined): boolean {
  if (!origin) return true;
  if (serverEnv.allowedOrigins.length === 0) {
    return !serverEnv.isProduction;
  }
  return serverEnv.allowedOrigins.includes(origin);
}

/**
 * Returns non-secret boolean configuration indicators for health checks.
 * Never exposes keys, tokens, URLs containing credentials, or emails.
 */
export function getServerConfigStatus() {
  return {
    env: serverEnv.nodeEnv,
    corsAllowlistConfigured: serverEnv.allowedOrigins.length > 0,
    appCheckEnforced: serverEnv.enforceAppCheck && serverEnv.isProduction,
    firebaseAdminConfigured: Boolean(serverEnv.firebaseAdmin.projectId && serverEnv.firebaseAdmin.clientEmail),
    redisConfigured: Boolean(serverEnv.redis.url),
    redisTlsEnabled: serverEnv.redis.tlsEnabled,
    rtcProvider: serverEnv.rtc.provider,
    rtcSecretConfigured: serverEnv.rtc.hasConfiguredSecret,
    mediaCdnConfigured: Boolean(serverEnv.media.cdnBaseUrl),
    mediaSigningConfigured: serverEnv.media.hasConfiguredSecret,
    admobSsvEnabled: serverEnv.admob.ssvEnabled,
    admobSsvKeyConfigured: Boolean(serverEnv.admob.ssvVerifyKey),
    paymentWebhookConfigured: serverEnv.payments.hasConfiguredWebhookSecret,
    rateLimits: {
      maxPerMin: serverEnv.rateLimit.maxPerMin,
      giftsPerMin: serverEnv.rateLimit.giftsPerMin,
    },
    topics: serverEnv.pubsubTopics,
  };
}

export function logServerEnvDiagnostics(): void {
  if (!serverEnv.isProduction) return;
  const missing: string[] = [];
  if (serverEnv.allowedOrigins.length === 0) missing.push('SERVER_ALLOWED_ORIGINS');
  if (!serverEnv.rtc.hasConfiguredSecret) missing.push('LIVEKIT_API_SECRET');
  if (!serverEnv.media.hasConfiguredSecret) missing.push('MEDIA_SIGNING_SECRET');
  if (!serverEnv.auth.hasConfiguredJwtSecret) missing.push('JWT_SESSION_SECRET');
  if (!serverEnv.payments.hasConfiguredWebhookSecret) missing.push('PAYMENT_WEBHOOK_SECRET');
  if (serverEnv.admob.ssvEnabled && !serverEnv.admob.ssvVerifyKey) missing.push('SERVER_ADMOB_SSV_VERIFY_KEY');
  if (missing.length > 0) {
    console.warn(`[hugei:config] Production secrets not set (using safe fallback/disabled): ${missing.join(', ')}`);
  }
}
