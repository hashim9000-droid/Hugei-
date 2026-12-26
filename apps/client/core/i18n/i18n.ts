import { clientEnv } from '../config/env';

export type LocaleCode = 'ar' | 'en' | 'de' | 'fr' | 'es' | 'pt' | 'it' | 'tr' | 'fa' | 'ckb' | 'ur' | 'ru';

export interface LocaleMeta {
  code: LocaleCode;
  name: string;
  nativeName: string;
  dir: 'ltr' | 'rtl';
}

export const SUPPORTED_LOCALES: LocaleMeta[] = [
  { code: 'en', name: 'English', nativeName: 'English', dir: 'ltr' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', dir: 'rtl' },
  { code: 'de', name: 'German', nativeName: 'Deutsch', dir: 'ltr' },
  { code: 'fr', name: 'French', nativeName: 'Français', dir: 'ltr' },
  { code: 'es', name: 'Spanish', nativeName: 'Español', dir: 'ltr' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português', dir: 'ltr' },
  { code: 'it', name: 'Italian', nativeName: 'Italiano', dir: 'ltr' },
  { code: 'tr', name: 'Turkish', nativeName: 'Türkçe', dir: 'ltr' },
  { code: 'fa', name: 'Persian', nativeName: 'فارسی', dir: 'rtl' },
  { code: 'ckb', name: 'Kurdish Sorani', nativeName: 'کوردیی سۆرانی', dir: 'rtl' },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو', dir: 'rtl' },
  { code: 'ru', name: 'Russian', nativeName: 'Русский', dir: 'ltr' },
];

export const RTL_LOCALES = new Set<LocaleCode>(['ar', 'fa', 'ckb', 'ur']);

export type TranslationDict = Record<string, string>;

const EN: TranslationDict = {
  // Nav
  nav_feed: 'Feed',
  nav_shorts: 'Shorts',
  nav_create: 'Create',
  nav_live: 'Live Stream',
  nav_discover: 'Discover',
  nav_chats: 'Chats',
  nav_notifications: 'Notification',
  nav_search: 'Search',
  nav_profile: 'Profile',
  nav_settings: 'Settings',
  nav_meet: 'Stream Meet',

  // Auth & Onboarding
  onboard_title_1: 'Join Thousands of People Worldwide',
  onboard_desc_1: 'Connect with people, share your moments, and explore content worldwide.',
  onboard_title_2: 'Stream Live. Connect Instantly.',
  onboard_desc_2: 'Share your moments live and reach your audience worldwide.',
  onboard_title_3: 'Connect Through Video Meetings',
  onboard_desc_3: 'Enjoy crystal-clear video calls, share ideas, and make every conversation more engaging.',
  onboard_title_4: 'Discover Something New Every Day',
  onboard_desc_4: 'Explore trending stories, videos, and creators while finding content you will love.',
  btn_get_started: 'Get Started',
  btn_continue: 'Continue',
  auth_subtitle: 'Join thousands worldwide, connect instantly, and discover creators you love.',
  auth_login_phone: 'Log In with Phone / Email',
  auth_login_fb: 'Log In with Facebook',
  auth_login_google: 'Log In with Google',
  auth_signup_phone: 'Sign Up with Phone / Email',
  auth_signup_fb: 'Sign Up with Facebook',
  auth_signup_google: 'Sign Up with Google',
  auth_guest: 'Continue as Guest',
  auth_terms_prefix: 'By continuing, you agree to our',
  auth_terms: 'Terms of Service',
  auth_and: 'and',
  auth_privacy: 'Privacy Policy',
  auth_no_account: "Don't have an account?",
  auth_have_account: 'Already have an account?',
  btn_login: 'Log In',
  btn_signup: 'Sign Up',

  // Feed
  tab_for_you: 'For you',
  tab_following: 'Following',
  your_story: 'Your Story',
  btn_follow: 'Follow',
  btn_following: 'Following',
  btn_unfollow: 'Unfollow',
  read_more: 'Read More',
  show_less: 'Show Less',
  likes_label: 'likes',
  comments_title: 'Comment',
  say_something: 'Say Something...',
  reply: 'Reply',
  view_replies: 'View replies',
  share_to: 'Share to',
  search_contacts: 'Search contacts...',
  btn_send: 'Send',
  btn_sent: 'Sent',
  about_account: 'About this account',
  report_post: 'Report this post',
  report_short: 'Report this short',
  report_account: 'Report this account',
  block_account: 'Block Account',
  block_user: 'Block User',
  sponsored: 'Sponsored',
  ad_learn_more: 'Learn More',

  // Search & Notifications
  recent: 'Recent',
  show_all: 'Show All',
  search_placeholder: 'Search people, hashtags, or places...',
  posts_count: 'posts',
  notif_all: 'All',
  notif_likes: 'Likes',
  notif_comment: 'Comment',
  notif_follower: 'Follower',
  notif_subscribe: 'Subscribe',
  notif_report: 'Report',
  notif_admin: 'Admin',
  notif_mention: 'Mention',
  notif_withdrawal: 'Withdrawal',
  notif_verification: 'Verification',
  notif_deposit: 'Deposit',
  notif_calls: 'Calls',

  // Chats & Meet
  search_people_groups: 'Search people and groups',
  tab_chats: 'Chats',
  tab_groups: 'Groups',
  online: 'Online',
  message_placeholder: 'Message',
  slide_to_cancel: 'Slide to cancel',
  new_chat: 'New Chat',
  new_chat_desc: 'Send a message to your contact',
  new_group: 'New Group',
  new_group_desc: 'Add a contact to be able to send messages',
  stream_meet: 'Stream Meet',
  stream_meet_desc: 'AI powered streaming and meeting',
  btn_cancel: 'Cancel',
  quick_join: 'Quick Join',
  quick_join_desc: 'Enter an existing room code to join instantly',
  btn_join: 'Join',
  recently_joined: 'Recently Joined',
  status_ended: 'Ended',
  status_live: 'Live',
  join_existing_room: 'Join an existing room',
  join_existing_desc: 'Enter the private room code provided by the host.',
  private_room_code: 'Private Room Code',
  meet_mute: 'Mute',
  meet_camera: 'Camera',
  meet_share: 'Share',
  meet_participants: 'Participants',
  meet_leave: 'Leave',

  // Create
  create_story: 'Create Story',
  create_story_desc: 'Share a moment with your followers',
  create_post: 'Create Post',
  create_post_desc: 'Publish photos, videos or thoughts',
  create_short: 'Create Short',
  create_short_desc: 'Make quick, fun video clips',
  go_live: 'Go Live',
  go_live_desc: 'Stream and connect in real time',

  // Live & Gifts
  enter_message: 'Enter your message',
  leave_stream_title: 'Leave Stream?',
  leave_stream_desc: 'Are you sure you want to leave this live stream?',
  btn_leave: 'Leave',
  send_gift: 'Send Gift',
  select_gift: 'Select a Gift',
  collaborators: 'Collaborators',
  search_name_username: 'Search by name or username...',

  // Discover
  match_percent: 'Match',
  its_a_match: "It's a Match!",
  match_subtitle: 'You and {count} people liked each other. Start conversations now!',
  people_match: '{count} People Match',
  people_match_desc: 'You and {count} amazing people matched with each other',
  tab_likes: 'Likes',
  tab_super_likes: 'Super Likes',
  tab_match: 'Match',
  you_liked: 'You Liked',
  liked_you: 'Liked You',
  see_all: 'See All',
  discover_prefs: 'Discover Preferences',
  pref_age: 'Age',
  pref_distance: 'Distance',
  pref_verified_only: 'Verified Only',
  pref_interests: 'Interests',
  pref_gender: 'Gender',
  pref_languages: 'Add languages',
  pref_education: 'Education',
  pref_family: 'Family Plans',
  btn_save_prefs: 'Save Preferences',
  discover_setting: 'Discover Profile',
  photos_limit: 'You can upload a maximum of 5 photos only.',
  upload_photo: 'Upload Photo',
  field_bio: 'Bio',
  field_dob: 'Date Of Birth',
  field_personality: 'Personality Type',
  field_comm: 'Communication Style',
  field_intent: 'Relationship Intent',
  field_location: 'Location',
  btn_submit: 'Submit',

  // Profile & Settings
  followers: 'Follower',
  following: 'Following',
  btn_subscribe: 'Subscribe',
  tab_posts: 'Posts',
  tab_subscribers: 'For Subscribers',
  tab_save: 'Save',
  btn_edit: 'Edit',
  edit_profile: 'Edit Profile',
  field_name: 'Name',
  field_username: 'Username',
  male: 'Male',
  female: 'Female',
  btn_update_profile: 'Update Profile',
  profile_option: 'Profile Option',
  settings_title: 'Settings and privacy',
  sec_account: 'ACCOUNT',
  sec_feedback: 'FEEDBACK',
  sec_insights: 'INSIGHTS & PERFORMANCE',
  sec_config: 'CONFIGURATION',
  sec_platform: 'PLATFORM',
  set_subscription: 'Subscription',
  set_wallet: 'Wallet',
  set_premium: 'Premium & Identity',
  set_privacy: 'Privacy',
  set_close_friends: 'Close Friends',
  set_feedback: 'Feedback Center',
  set_analytics: 'Analytics Dashboard',
  set_admin: 'Admin Settings',
  set_language: 'App Language',
  set_notifications: 'Notification Settings',
  set_theme: 'Appearance',
  theme_system: 'System',
  theme_light: 'Light',
  theme_dark: 'Dark',
  btn_delete_account: 'Delete Account',
  btn_logout: 'Log Out',
  logout_title: 'Log Out?',
  logout_desc: 'You will be signed out from this device. You can log in again anytime.',
  subscribers_locked: 'Subscribe to unlock exclusive content',
  realtime_connected: 'Live',
  realtime_reconnecting: 'Connecting',
  btn_close: 'Close',
};

const AR: TranslationDict = {
  ...EN,
  nav_feed: 'الرئيسية',
  nav_shorts: 'شورتس',
  nav_create: 'إنشاء',
  nav_live: 'بث مباشر',
  nav_discover: 'اكتشف',
  nav_chats: 'المحادثات',
  nav_notifications: 'الإشعارات',
  nav_search: 'بحث',
  nav_profile: 'الملف',
  nav_settings: 'الإعدادات',
  nav_meet: 'اجتماع البث',
  btn_get_started: 'ابدأ الآن',
  btn_continue: 'متابعة',
  tab_for_you: 'لك',
  tab_following: 'تتابعهم',
  your_story: 'قصتك',
  btn_follow: 'متابعة',
  btn_following: 'متابع',
  btn_unfollow: 'إلغاء المتابعة',
  read_more: 'اقرأ المزيد',
  show_less: 'عرض أقل',
  likes_label: 'إعجاب',
  comments_title: 'التعليقات',
  say_something: 'اكتب تعليقاً...',
  reply: 'رد',
  view_replies: 'عرض الردود',
  share_to: 'مشاركة إلى',
  search_contacts: 'ابحث في جهات الاتصال...',
  btn_send: 'إرسال',
  btn_sent: 'تم الإرسال',
  sponsored: 'ممول',
  ad_learn_more: 'اعرف المزيد',
  recent: 'الأخيرة',
  show_all: 'عرض الكل',
  search_placeholder: 'ابحث عن أشخاص أو وسوم أو أماكن...',
  tab_chats: 'المحادثات',
  tab_groups: 'المجموعات',
  online: 'متصل',
  message_placeholder: 'رسالة',
  slide_to_cancel: 'اسحب للإلغاء',
  new_chat: 'محادثة جديدة',
  new_group: 'مجموعة جديدة',
  btn_cancel: 'إلغاء',
  quick_join: 'انضمام سريع',
  btn_join: 'انضمام',
  recently_joined: 'المنضم إليها مؤخراً',
  send_gift: 'إرسال هدية',
  select_gift: 'اختر هدية',
  leave_stream_title: 'مغادرة البث؟',
  leave_stream_desc: 'هل أنت متأكد من مغادرة البث المباشر؟',
  btn_leave: 'مغادرة',
  collaborators: 'المتعاونون',
  its_a_match: 'تطابق رائع!',
  tab_likes: 'الإعجابات',
  tab_super_likes: 'إعجاب فائق',
  tab_match: 'التطابق',
  you_liked: 'أعجبت بهم',
  liked_you: 'أعجبوا بك',
  see_all: 'عرض الكل',
  discover_prefs: 'تفضيلات الاكتشاف',
  btn_save_prefs: 'حفظ التفضيلات',
  btn_submit: 'إرسال',
  followers: 'متابع',
  following: 'يتابع',
  btn_subscribe: 'اشتراك',
  tab_posts: 'المنشورات',
  tab_subscribers: 'للمشتركين',
  tab_save: 'المحفوظات',
  btn_edit: 'تعديل',
  edit_profile: 'تعديل الملف الشخصي',
  btn_update_profile: 'تحديث الملف',
  settings_title: 'الإعدادات والخصوصية',
  set_language: 'لغة التطبيق',
  set_theme: 'المظهر',
  theme_system: 'النظام',
  theme_light: 'فاتح',
  theme_dark: 'داكن',
  btn_delete_account: 'حذف الحساب',
  btn_logout: 'تسجيل الخروج',
  logout_title: 'تسجيل الخروج؟',
  logout_desc: 'سيتم تسجيل خروجك من هذا الجهاز. يمكنك الدخول مرة أخرى في أي وقت.',
  create_story: 'إنشاء قصة',
  create_post: 'إنشاء منشور',
  create_short: 'إنشاء شورت',
  go_live: 'بث مباشر',
  realtime_connected: 'مباشر',
  realtime_reconnecting: 'جارٍ الاتصال',
};

const FA: TranslationDict = {
  ...EN,
  nav_feed: 'خانه',
  nav_shorts: 'شورتس',
  nav_create: 'ایجاد',
  nav_live: 'پخش زنده',
  nav_discover: 'کاوش',
  nav_chats: 'گفتگوها',
  nav_notifications: 'اعلان‌ها',
  tab_for_you: 'برای شما',
  tab_following: 'دنبال‌شده',
  btn_follow: 'دنبال کردن',
  btn_following: 'دنبال می‌کنید',
  btn_send: 'ارسال',
  btn_cancel: 'لغو',
  settings_title: 'تنظیمات و حریم خصوصی',
  set_language: 'زبان برنامه',
  btn_logout: 'خروج',
  btn_delete_account: 'حذف حساب',
  online: 'آنلاین',
  send_gift: 'ارسال هدیه',
  sponsored: 'حمایت‌شده',
};

const CKB: TranslationDict = {
  ...EN,
  nav_feed: 'سەرەکی',
  nav_shorts: 'کورتە ڤیدیۆ',
  nav_create: 'دروستکردن',
  nav_live: 'پەخشی ڕاستەوخۆ',
  nav_discover: 'دۆزینەوە',
  nav_chats: 'گفتوگۆکان',
  nav_notifications: 'ئاگادارکردنەوە',
  tab_for_you: 'بۆ تۆ',
  tab_following: 'بەدواداچووەکان',
  btn_follow: 'شوێنکەوتن',
  btn_send: 'ناردن',
  btn_cancel: 'پاشگەزبوونەوە',
  settings_title: 'ڕێکخستنەکان و تایبەتمەندی',
  set_language: 'زمانی ئەپ',
  btn_logout: 'چوونە دەرەوە',
  online: 'سەرهێڵ',
  send_gift: 'ناردنی دیاری',
};

const UR: TranslationDict = {
  ...EN,
  nav_feed: 'فیڈ',
  nav_shorts: 'شارٹس',
  nav_create: 'بنائیں',
  nav_live: 'لائیو اسٹریم',
  nav_discover: 'تلاش کریں',
  nav_chats: 'چیٹس',
  nav_notifications: 'اطلاعات',
  tab_for_you: 'آپ کے لیے',
  tab_following: 'فالوونگ',
  btn_follow: 'فالو',
  btn_send: 'بھیجیں',
  btn_cancel: 'منسوخ',
  settings_title: 'ترتیبات اور رازداری',
  set_language: 'ایپ کی زبان',
  btn_logout: 'لاگ آؤٹ',
  online: 'آن لائن',
  send_gift: 'تحفہ بھیجیں',
};

const DE: TranslationDict = { ...EN, nav_feed: 'Feed', nav_live: 'Live', nav_discover: 'Entdecken', nav_chats: 'Chats', btn_follow: 'Folgen', btn_following: 'Gefolgt', btn_send: 'Senden', btn_cancel: 'Abbrechen', settings_title: 'Einstellungen & Datenschutz', set_language: 'App-Sprache', btn_logout: 'Abmelden', sponsored: 'Gesponsert' };
const FR: TranslationDict = { ...EN, nav_feed: 'Accueil', nav_live: 'Direct', nav_discover: 'Découvrir', nav_chats: 'Messages', btn_follow: 'Suivre', btn_following: 'Suivi', btn_send: 'Envoyer', btn_cancel: 'Annuler', settings_title: 'Paramètres et confidentialité', set_language: 'Langue de l’application', btn_logout: 'Déconnexion', sponsored: 'Sponsorisé' };
const ES: TranslationDict = { ...EN, nav_feed: 'Inicio', nav_live: 'En vivo', nav_discover: 'Descubrir', nav_chats: 'Chats', btn_follow: 'Seguir', btn_following: 'Siguiendo', btn_send: 'Enviar', btn_cancel: 'Cancelar', settings_title: 'Configuración y privacidad', set_language: 'Idioma de la app', btn_logout: 'Cerrar sesión', sponsored: 'Patrocinado' };
const PT: TranslationDict = { ...EN, nav_feed: 'Feed', nav_live: 'Ao vivo', nav_discover: 'Descobrir', nav_chats: 'Conversas', btn_follow: 'Seguir', btn_following: 'Seguindo', btn_send: 'Enviar', btn_cancel: 'Cancelar', settings_title: 'Configurações e privacidade', set_language: 'Idioma do app', btn_logout: 'Sair', sponsored: 'Patrocinado' };
const IT: TranslationDict = { ...EN, nav_feed: 'Feed', nav_live: 'Live', nav_discover: 'Scopri', nav_chats: 'Chat', btn_follow: 'Segui', btn_following: 'Seguito', btn_send: 'Invia', btn_cancel: 'Annulla', settings_title: 'Impostazioni e privacy', set_language: 'Lingua app', btn_logout: 'Esci', sponsored: 'Sponsorizzato' };
const TR: TranslationDict = { ...EN, nav_feed: 'Akış', nav_live: 'Canlı Yayın', nav_discover: 'Keşfet', nav_chats: 'Sohbetler', btn_follow: 'Takip Et', btn_following: 'Takip Ediliyor', btn_send: 'Gönder', btn_cancel: 'İptal', settings_title: 'Ayarlar ve gizlilik', set_language: 'Uygulama Dili', btn_logout: 'Çıkış Yap', sponsored: 'Sponsorlu' };
const RU: TranslationDict = { ...EN, nav_feed: 'Лента', nav_live: 'Эфир', nav_discover: 'Обзор', nav_chats: 'Чаты', btn_follow: 'Подписаться', btn_following: 'Вы подписаны', btn_send: 'Отправить', btn_cancel: 'Отмена', settings_title: 'Настройки и конфиденциальность', set_language: 'Язык приложения', btn_logout: 'Выйти', sponsored: 'Реклама' };

const DICTIONARIES: Record<LocaleCode, TranslationDict> = {
  en: EN,
  ar: AR,
  de: DE,
  fr: FR,
  es: ES,
  pt: PT,
  it: IT,
  tr: TR,
  fa: FA,
  ckb: CKB,
  ur: UR,
  ru: RU,
};

const STORAGE_KEY = 'hugei_locale';

export function detectInitialLocale(): LocaleCode {
  try {
    const saved = localStorage.getItem(STORAGE_KEY) as LocaleCode | null;
    if (saved && DICTIONARIES[saved]) return saved;
  } catch {
    // ignore storage errors
  }
  if (typeof navigator !== 'undefined') {
    const nav = (navigator.language || 'en').split('-')[0].toLowerCase();
    if (nav === 'ku') return 'ckb';
    if (nav in DICTIONARIES) return nav as LocaleCode;
  }
  const envDefault = clientEnv.defaults.defaultLocale as LocaleCode;
  return envDefault && DICTIONARIES[envDefault] ? envDefault : 'en';
}

export function applyLocale(code: LocaleCode): void {
  const dir = RTL_LOCALES.has(code) ? 'rtl' : 'ltr';
  if (typeof document !== 'undefined') {
    document.documentElement.lang = code;
    document.documentElement.dir = dir;
  }
  try {
    localStorage.setItem(STORAGE_KEY, code);
  } catch {
    // ignore storage errors
  }
}

export function translate(locale: LocaleCode, key: string, vars?: Record<string, string | number>): string {
  const dict = DICTIONARIES[locale] || EN;
  let template = dict[key] ?? EN[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      template = template.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
    }
  }
  return template;
}

export function formatCompactNumber(num: number, locale: LocaleCode): string {
  try {
    return new Intl.NumberFormat(locale === 'ckb' ? 'ar' : locale, {
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(num);
  } catch {
    return String(num);
  }
}

export function formatNumber(num: number, locale: LocaleCode): string {
  try {
    return new Intl.NumberFormat(locale === 'ckb' ? 'ar' : locale).format(num);
  } catch {
    return String(num);
  }
}
