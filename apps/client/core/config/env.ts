import firebaseAppletConfig from '../../../../firebase-applet-config.json';

function cleanEnvValue(value: string | undefined): string {
  const trimmed = (value || '').trim();
  if (
    !trimmed ||
    trimmed.includes('yourdomain.com') ||
    trimmed.startsWith('your_') ||
    trimmed.startsWith('your-') ||
    trimmed === '000000000000' ||
    trimmed.includes('xxxxxxxx')
  ) {
    return '';
  }
  return trimmed;
}

function parsePositiveInt(value: string | undefined, fallback: number, min = 1, max = 50): number {
  const num = Number.parseInt(value || '', 10);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isSafeWsUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'wss:' || parsed.protocol === 'ws:';
  } catch {
    return false;
  }
}

function normalizeApiBase(raw: string | undefined): string {
  const cleaned = cleanEnvValue(raw);
  if (!cleaned) return '/api';
  if (cleaned.startsWith('/')) return cleaned.replace(/\/+$/, '');
  return isSafeHttpUrl(cleaned) ? cleaned.replace(/\/+$/, '') : '/api';
}

function normalizeWsBase(raw: string | undefined): string {
  const cleaned = cleanEnvValue(raw);
  if (!cleaned) return '';
  return isSafeWsUrl(cleaned) ? cleaned.replace(/\/+$/, '') : '';
}

export function detectClientPlatform(): 'android' | 'ios' | 'web' {
  if (typeof navigator === 'undefined') return 'web';
  const ua = navigator.userAgent || '';
  if (/android/i.test(ua)) return 'android';
  if (/iPad|iPhone|iPod/i.test(ua)) return 'ios';
  return 'web';
}

const DEFAULT_TEST_FEED_ANDROID = 'ca-app-pub-3940256099942544/2247696110';
const DEFAULT_TEST_FEED_IOS = 'ca-app-pub-3940256099942544/3986624511';
const DEFAULT_TEST_SHORTS_ANDROID = 'ca-app-pub-3940256099942544/2247696110';
const DEFAULT_TEST_SHORTS_IOS = 'ca-app-pub-3940256099942544/3986624511';

const env = import.meta.env;
const hasCustomFirebaseConfig = Boolean(cleanEnvValue(env.PUBLIC_FIREBASE_API_KEY) && cleanEnvValue(env.PUBLIC_FIREBASE_PROJECT_ID));

/**
 * Centralized, client-safe runtime configuration.
 * ONLY reads PUBLIC_* identifiers — zero server secrets ever touch this module.
 */
export const clientEnv = {
  appName: cleanEnvValue(env.PUBLIC_APP_NAME) || 'hugei',
  appEnv: (cleanEnvValue(env.PUBLIC_APP_ENV) || 'development') as 'development' | 'staging' | 'production',
  apiBaseUrl: normalizeApiBase(env.PUBLIC_API_BASE_URL),
  wsBaseUrl: normalizeWsBase(env.PUBLIC_WS_BASE_URL),
  firebase: hasCustomFirebaseConfig
    ? {
        apiKey: cleanEnvValue(env.PUBLIC_FIREBASE_API_KEY),
        authDomain: cleanEnvValue(env.PUBLIC_FIREBASE_AUTH_DOMAIN),
        projectId: cleanEnvValue(env.PUBLIC_FIREBASE_PROJECT_ID),
        storageBucket: cleanEnvValue(env.PUBLIC_FIREBASE_STORAGE_BUCKET),
        messagingSenderId: cleanEnvValue(env.PUBLIC_FIREBASE_MESSAGING_SENDER_ID),
        appId: cleanEnvValue(env.PUBLIC_FIREBASE_APP_ID),
        firestoreDatabaseId: undefined as string | undefined,
      }
    : {
        ...firebaseAppletConfig,
        firestoreDatabaseId: firebaseAppletConfig.firestoreDatabaseId as string | undefined,
      },
  appCheckRecaptchaKey: cleanEnvValue(env.PUBLIC_APP_CHECK_RECAPTCHA_KEY),
  admob: {
    feedNativeAndroid: cleanEnvValue(env.PUBLIC_ADMOB_FEED_NATIVE_ANDROID) || DEFAULT_TEST_FEED_ANDROID,
    feedNativeIos: cleanEnvValue(env.PUBLIC_ADMOB_FEED_NATIVE_IOS) || DEFAULT_TEST_FEED_IOS,
    shortsNativeAndroid: cleanEnvValue(env.PUBLIC_ADMOB_SHORTS_NATIVE_ANDROID) || DEFAULT_TEST_SHORTS_ANDROID,
    shortsNativeIos: cleanEnvValue(env.PUBLIC_ADMOB_SHORTS_NATIVE_IOS) || DEFAULT_TEST_SHORTS_IOS,
  },
  defaults: {
    feedAdInterval: parsePositiveInt(env.PUBLIC_FEED_AD_INTERVAL, 4, 2, 20),
    shortsAdInterval: parsePositiveInt(env.PUBLIC_SHORTS_AD_INTERVAL, 4, 2, 20),
    defaultLocale: cleanEnvValue(env.PUBLIC_DEFAULT_LOCALE) || 'en',
  },
} as const;

export function getAdUnitId(placement: 'feed_native' | 'shorts_fullscreen'): string {
  const isIos = detectClientPlatform() === 'ios';
  if (placement === 'feed_native') {
    return isIos ? clientEnv.admob.feedNativeIos : clientEnv.admob.feedNativeAndroid;
  }
  return isIos ? clientEnv.admob.shortsNativeIos : clientEnv.admob.shortsNativeAndroid;
}
