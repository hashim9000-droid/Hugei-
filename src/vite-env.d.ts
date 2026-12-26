/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly PUBLIC_APP_NAME?: string;
  readonly PUBLIC_APP_ENV?: string;
  readonly PUBLIC_API_BASE_URL?: string;
  readonly PUBLIC_WS_BASE_URL?: string;

  readonly PUBLIC_FIREBASE_API_KEY?: string;
  readonly PUBLIC_FIREBASE_AUTH_DOMAIN?: string;
  readonly PUBLIC_FIREBASE_PROJECT_ID?: string;
  readonly PUBLIC_FIREBASE_STORAGE_BUCKET?: string;
  readonly PUBLIC_FIREBASE_MESSAGING_SENDER_ID?: string;
  readonly PUBLIC_FIREBASE_APP_ID?: string;

  readonly PUBLIC_APP_CHECK_RECAPTCHA_KEY?: string;

  readonly PUBLIC_ADMOB_FEED_NATIVE_ANDROID?: string;
  readonly PUBLIC_ADMOB_FEED_NATIVE_IOS?: string;
  readonly PUBLIC_ADMOB_SHORTS_NATIVE_ANDROID?: string;
  readonly PUBLIC_ADMOB_SHORTS_NATIVE_IOS?: string;

  readonly PUBLIC_FEED_AD_INTERVAL?: string;
  readonly PUBLIC_SHORTS_AD_INTERVAL?: string;
  readonly PUBLIC_DEFAULT_LOCALE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
