export type AdminLocale = 'en' | 'ar' | 'de' | 'fr' | 'es' | 'pt' | 'it' | 'tr' | 'fa' | 'ckb' | 'ur' | 'ru';

export const ADMIN_LOCALES: Array<{ code: AdminLocale; nativeName: string; dir: 'ltr' | 'rtl' }> = [
  { code: 'en', nativeName: 'English', dir: 'ltr' },
  { code: 'ar', nativeName: 'العربية', dir: 'rtl' },
  { code: 'de', nativeName: 'Deutsch', dir: 'ltr' },
  { code: 'fr', nativeName: 'Français', dir: 'ltr' },
  { code: 'es', nativeName: 'Español', dir: 'ltr' },
  { code: 'pt', nativeName: 'Português', dir: 'ltr' },
  { code: 'it', nativeName: 'Italiano', dir: 'ltr' },
  { code: 'tr', nativeName: 'Türkçe', dir: 'ltr' },
  { code: 'fa', nativeName: 'فارسی', dir: 'rtl' },
  { code: 'ckb', nativeName: 'کوردیی سۆرانی', dir: 'rtl' },
  { code: 'ur', nativeName: 'اردو', dir: 'rtl' },
  { code: 'ru', nativeName: 'Русский', dir: 'ltr' },
];

export const ADMIN_RTL_LOCALES = new Set<AdminLocale>(['ar', 'fa', 'ckb', 'ur']);

const EN: Record<string, string> = {
  // Groups
  grp_overview: 'Overview',
  grp_users: 'User Management',
  grp_staff: 'Staff Management',
  grp_social: 'Social & Community',
  grp_content: 'Content Management',
  grp_live: 'Live & Communication',
  grp_engagement: 'Engagement',
  grp_monetization: 'Monetization',
  grp_finance: 'Finance',
  grp_history: 'History & Transactions',
  grp_moderation: 'Moderation & Support',
  grp_localization: 'Localization',
  grp_admin: 'Administration',

  // Nav Items
  nav_dashboard: 'Dashboard',
  nav_analytics: 'Analytics',
  nav_users: 'Users',
  nav_verification: 'Verification',
  nav_verification_docs: 'Verification Documents',
  nav_access_role: 'Access Role',
  nav_staff: 'Staff',
  nav_group: 'Group',
  nav_matches: 'Matches',
  nav_feed_posts: 'Feed & Posts',
  nav_stories: 'Stories',
  nav_shorts: 'Shorts & Reels',
  nav_songs: 'Songs',
  nav_hashtags: 'Hashtags',
  nav_interests: 'Interest & Tags',
  nav_live_streams: 'Live Streams',
  nav_stream_meet: 'Stream Meet',
  nav_live_history: 'Live History',
  nav_call_history: 'Call History',
  nav_gifts: 'Gifts',
  nav_reactions: 'Reactions',
  nav_coin_plan: 'Coin Plan',
  nav_vip_plan: 'VIP Plan',
  nav_sub_plan: 'Subscription Plan',
  nav_currency: 'Currency',
  nav_payment_method: 'Payment Method',
  nav_withdraw: 'Withdraw Request',
  nav_wallet_history: 'Wallet History',
  nav_sub_history: 'Subscription History',
  nav_plan_history: 'Plan History',
  nav_reports: 'Report Management',
  nav_flagged: 'Flagged Content',
  nav_report_reasons: 'Report Reasons',
  nav_feedback_types: 'Feedback Types',
  nav_feedback: 'Feedback',
  nav_app_lang: 'App Language',
  nav_discover_lang: 'Discover Language',
  nav_audit_logs: 'Audit Logs',
  nav_settings: 'Settings',
  nav_profile: 'Profile',
  nav_logout: 'Logout',

  // Common Actions & UI
  filter_by_date: 'Filter by Date',
  export_report: 'Export Report',
  filters: 'Filters',
  clear: 'Clear',
  refresh: 'Refresh',
  save: 'Save',
  cancel: 'Cancel',
  reset: 'Reset',
  delete: 'Delete',
  edit: 'Edit',
  confirm: 'Confirm',
  close: 'Close',
  active: 'Active',
  inactive: 'Inactive',
  all: 'All',
  search_placeholder: 'Search...',
  global_search: 'Quick search pages, users, IDs...',
  open_consumer_app: 'Open hugei App',
  showing: 'Showing',
  of: 'of',
  previous: 'Previous',
  next: 'Next',
  no_results: 'No matching records found',
  copied: 'Copied to clipboard',

  // Dashboard
  dash_title: 'Dashboard',
  dash_subtitle: 'Platform overview, earnings, trending content, and recent activity',
  earnings_title: 'Admin earnings (Coins & Amounts)',
  total_amount: 'Total amount',
  total_coins: 'Total coins',
  active_days: 'Active days',
  coins_earned: 'Coins Earned',
  commission_earned: 'Commission Earned',
  kpi_total_users: 'Total users',
  kpi_posts_shorts: 'Posts & shorts',
  kpi_live_streams: 'Live streams',
  kpi_verification_requests: 'Verification requests',
  kpi_withdrawal_requests: 'Withdrawal requests',
  kpi_reports: 'Reports',
  kpi_feedback: 'Feedback',
  kpi_subscribers: 'Subscribers',

  // Analytics
  analytics_title: 'Analytics & Revenue',
  analytics_subtitle: 'Retention cohorts, content engagement, revenue mix, and top regions',
  content_performance: 'Content Performance',
  revenue_breakdown: 'Revenue Breakdown',
  top_countries: 'Top Countries by Users',
  coin_sales: 'Coin Sales',
  subscriptions: 'Subscriptions',
  total_revenue: 'Total Revenue',
};

const AR: Record<string, string> = {
  grp_overview: 'نظرة عامة',
  grp_users: 'إدارة المستخدمين',
  grp_staff: 'إدارة الموظفين',
  grp_social: 'التواصل والمجتمع',
  grp_content: 'إدارة المحتوى',
  grp_live: 'البث والاتصال',
  grp_engagement: 'التفاعل',
  grp_monetization: 'تحقيق الدخل',
  grp_finance: 'المالية',
  grp_history: 'السجل والمعاملات',
  grp_moderation: 'الرقابة والدعم',
  grp_localization: 'اللغات والترجمة',
  grp_admin: 'الإدارة',
  nav_dashboard: 'لوحة التحكم',
  nav_analytics: 'التحليلات',
  nav_users: 'المستخدمون',
  nav_verification: 'التوثيق',
  nav_verification_docs: 'وثائق التوثيق',
  nav_access_role: 'صلاحيات الوصول',
  nav_staff: 'الموظفون',
  nav_group: 'المجموعات',
  nav_matches: 'التطابقات',
  nav_feed_posts: 'المنشورات',
  nav_stories: 'القصص',
  nav_shorts: 'الشورتس والريلز',
  nav_songs: 'الأغاني',
  nav_hashtags: 'الهاشتاقات',
  nav_interests: 'الاهتمامات والوسوم',
  nav_live_streams: 'البث المباشر',
  nav_stream_meet: 'غرف الاجتماعات',
  nav_live_history: 'سجل البث',
  nav_call_history: 'سجل المكالمات',
  nav_gifts: 'الهدايا',
  nav_reactions: 'التفاعلات',
  nav_coin_plan: 'باقات العملات',
  nav_vip_plan: 'باقات VIP',
  nav_sub_plan: 'خطط الاشتراك',
  nav_currency: 'العملات',
  nav_payment_method: 'طرق الدفع',
  nav_withdraw: 'طلبات السحب',
  nav_wallet_history: 'سجل المحفظة',
  nav_sub_history: 'سجل الاشتراكات',
  nav_plan_history: 'سجل الخطط',
  nav_reports: 'إدارة البلاغات',
  nav_flagged: 'المحتوى المبلّغ عنه',
  nav_report_reasons: 'أسباب البلاغات',
  nav_feedback_types: 'أنواع الملاحظات',
  nav_feedback: 'الملاحظات',
  nav_app_lang: 'لغة التطبيق',
  nav_discover_lang: 'لغة الاستكشاف',
  nav_audit_logs: 'سجل التدقيق',
  nav_settings: 'الإعدادات',
  nav_profile: 'الملف الشخصي',
  nav_logout: 'تسجيل الخروج',
  filter_by_date: 'تصفية بالتاريخ',
  export_report: 'تصدير التقرير',
  filters: 'التصفية',
  clear: 'مسح',
  refresh: 'تحديث',
  save: 'حفظ',
  cancel: 'إلغاء',
  reset: 'إعادة ضبط',
  delete: 'حذف',
  edit: 'تعديل',
  confirm: 'تأكيد',
  close: 'إغلاق',
  active: 'نشط',
  inactive: 'غير نشط',
  all: 'الكل',
  search_placeholder: 'بحث...',
  global_search: 'بحث سريع عن الصفحات أو المستخدمين أو المعرّفات...',
  open_consumer_app: 'فتح تطبيق hugei',
  showing: 'عرض',
  of: 'من',
  previous: 'السابق',
  next: 'التالي',
  no_results: 'لا توجد نتائج مطابقة',
  copied: 'تم النسخ',
  dash_title: 'لوحة التحكم',
  dash_subtitle: 'نظرة عامة على المنصة والأرباح والمحتوى الرائج والنشاط الأخير',
  earnings_title: 'أرباح الإدارة (العملات والمبالغ)',
  total_amount: 'إجمالي المبلغ',
  total_coins: 'إجمالي العملات',
  active_days: 'الأيام النشطة',
  coins_earned: 'العملات المكتسبة',
  commission_earned: 'العمولة المكتسبة',
  kpi_total_users: 'إجمالي المستخدمين',
  kpi_posts_shorts: 'المنشورات والشورتس',
  kpi_live_streams: 'البث المباشر',
  kpi_verification_requests: 'طلبات التوثيق',
  kpi_withdrawal_requests: 'طلبات السحب',
  kpi_reports: 'البلاغات',
  kpi_feedback: 'الملاحظات',
  kpi_subscribers: 'المشتركون',
  analytics_title: 'التحليلات والإيرادات',
  analytics_subtitle: 'الاحتفاظ بالمستخدمين وأداء المحتوى وتوزيع الإيرادات وأبرز الدول',
  content_performance: 'أداء المحتوى',
  revenue_breakdown: 'تفصيل الإيرادات',
  top_countries: 'أعلى الدول حسب المستخدمين',
  coin_sales: 'مبيعات العملات',
  subscriptions: 'الاشتراكات',
  total_revenue: 'إجمالي الإيرادات',
};

const COMPACT_OVERRIDES: Partial<Record<AdminLocale, Record<string, string>>> = {
  de: { nav_dashboard: 'Übersicht', nav_analytics: 'Analysen', nav_users: 'Benutzer', nav_vip_plan: 'VIP-Tarife', nav_settings: 'Einstellungen', nav_profile: 'Profil', dash_title: 'Dashboard', filter_by_date: 'Nach Datum filtern', export_report: 'Bericht exportieren' },
  fr: { nav_dashboard: 'Tableau de bord', nav_analytics: 'Analyses', nav_users: 'Utilisateurs', nav_vip_plan: 'Plans VIP', nav_settings: 'Paramètres', nav_profile: 'Profil', dash_title: 'Tableau de bord', filter_by_date: 'Filtrer par date', export_report: 'Exporter le rapport' },
  es: { nav_dashboard: 'Panel', nav_analytics: 'Analítica', nav_users: 'Usuarios', nav_vip_plan: 'Planes VIP', nav_settings: 'Ajustes', nav_profile: 'Perfil', dash_title: 'Panel', filter_by_date: 'Filtrar por fecha', export_report: 'Exportar informe' },
  pt: { nav_dashboard: 'Painel', nav_analytics: 'Análises', nav_users: 'Usuários', nav_vip_plan: 'Planos VIP', nav_settings: 'Configurações', nav_profile: 'Perfil', dash_title: 'Painel', filter_by_date: 'Filtrar por data', export_report: 'Exportar relatório' },
  it: { nav_dashboard: 'Dashboard', nav_analytics: 'Analisi', nav_users: 'Utenti', nav_vip_plan: 'Piani VIP', nav_settings: 'Impostazioni', nav_profile: 'Profilo', dash_title: 'Dashboard', filter_by_date: 'Filtra per data', export_report: 'Esporta report' },
  tr: { nav_dashboard: 'Panel', nav_analytics: 'Analitik', nav_users: 'Kullanıcılar', nav_vip_plan: 'VIP Planları', nav_settings: 'Ayarlar', nav_profile: 'Profil', dash_title: 'Panel', filter_by_date: 'Tarihe göre filtrele', export_report: 'Raporu dışa aktar' },
  fa: { ...AR, nav_dashboard: 'داشبورد', nav_analytics: 'تحلیل‌ها', nav_users: 'کاربران', nav_vip_plan: 'طرح‌های VIP', nav_settings: 'تنظیمات', nav_profile: 'پروفایل', dash_title: 'داشبورد', filter_by_date: 'فیلتر بر اساس تاریخ', export_report: 'خروجی گزارش' },
  ckb: { ...AR, nav_dashboard: 'داشبۆرد', nav_analytics: 'شیکاری', nav_users: 'بەکارهێنەران', nav_vip_plan: 'پلانەکانی VIP', nav_settings: 'ڕێکخستنەکان', nav_profile: 'پڕۆفایل', dash_title: 'داشبۆرد', filter_by_date: 'پاڵاوتن بەپێی بەروار', export_report: 'دەرکردنی ڕاپۆرت' },
  ur: { ...AR, nav_dashboard: 'ڈیش بورڈ', nav_analytics: 'تجزیات', nav_users: 'صارفین', nav_vip_plan: 'VIP پلانز', nav_settings: 'ترتیبات', nav_profile: 'پروفائل', dash_title: 'ڈیش بورڈ', filter_by_date: 'تاریخ کے لحاظ سے فلٹر کریں', export_report: 'رپورٹ ایکسپورٹ کریں' },
  ru: { nav_dashboard: 'Дашборд', nav_analytics: 'Аналитика', nav_users: 'Пользователи', nav_vip_plan: 'VIP-тарифы', nav_settings: 'Настройки', nav_profile: 'Профиль', dash_title: 'Дашборд', filter_by_date: 'Фильтр по дате', export_report: 'Экспорт отчёта' },
};

export function detectAdminLocale(): AdminLocale {
  try {
    const saved = localStorage.getItem('hugei_locale') as AdminLocale | null;
    if (saved && ADMIN_LOCALES.some((l) => l.code === saved)) return saved;
  } catch {
    // ignore
  }
  if (typeof navigator !== 'undefined') {
    const lang = (navigator.language || 'en').split('-')[0].toLowerCase();
    if (lang === 'ku') return 'ckb';
    if (ADMIN_LOCALES.some((l) => l.code === lang)) return lang as AdminLocale;
  }
  return 'en';
}

export function tAdmin(locale: AdminLocale, key: string, fallback?: string): string {
  if (locale === 'ar') return AR[key] ?? EN[key] ?? fallback ?? key;
  const override = COMPACT_OVERRIDES[locale];
  if (override?.[key]) return override[key];
  return EN[key] ?? fallback ?? key;
}

export function formatNum(value: number, locale: AdminLocale): string {
  try {
    return new Intl.NumberFormat(locale === 'ckb' ? 'ar' : locale).format(value);
  } catch {
    return String(value);
  }
}

export function formatUsd(value: number, locale: AdminLocale): string {
  try {
    return new Intl.NumberFormat(locale === 'ckb' ? 'ar' : locale, {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: value % 1 === 0 ? 0 : 2,
    }).format(value);
  } catch {
    return `$${value.toFixed(2)}`;
  }
}

export function formatDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return '00:00';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
