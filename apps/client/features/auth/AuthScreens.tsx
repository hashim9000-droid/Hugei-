import React, { useState } from 'react';
import { Mail, Video, Mic, Share2, Users, PhoneOff, Compass, Search, Headphones, Star } from 'lucide-react';
import { Wordmark } from '../../components/Wordmark';
import { useApp } from '../../core/store/AppContext';
import { ASSETS } from '../../core/data/seed';

// 1. Splash Screen
export const SplashScreen: React.FC = () => (
  <div className="min-h-screen w-full flex flex-col items-center justify-center bg-white dark:bg-[#0B0F19] splash-grid animate-fade-in">
    <div className="scale-110 transition-transform duration-500">
      <Wordmark size="xl" />
    </div>
  </div>
);

// 2. Onboarding Carousel (4 swipeable slides)
export const OnboardingCarousel: React.FC = () => {
  const { navigate, t } = useApp();
  const [slide, setSlide] = useState(0);

  const slides = [
    {
      title: t('onboard_title_1'),
      accentWord: 'People',
      desc: t('onboard_desc_1'),
      cta: t('btn_get_started'),
    },
    {
      title: t('onboard_title_2'),
      accentWord: 'Connect',
      desc: t('onboard_desc_2'),
      cta: t('btn_continue'),
    },
    {
      title: t('onboard_title_3'),
      accentWord: 'Video',
      desc: t('onboard_desc_3'),
      cta: t('btn_continue'),
    },
    {
      title: t('onboard_title_4'),
      accentWord: 'New',
      desc: t('onboard_desc_4'),
      cta: t('btn_continue'),
    },
  ];

  const handleNext = () => {
    if (slide < slides.length - 1) {
      setSlide((s) => s + 1);
    } else {
      try {
        localStorage.setItem('hugei_onboarded', '1');
      } catch {
        // ignore
      }
      navigate('login');
    }
  };

  const renderTitle = (raw: string, accent: string) => {
    const idx = raw.indexOf(accent);
    if (idx === -1) return raw;
    return (
      <>
        {raw.slice(0, idx)}
        <span className="text-[#0B63F6]">{accent}</span>
        {raw.slice(idx + accent.length)}
      </>
    );
  };

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-between bg-white dark:bg-[#0B0F19] px-6 py-8 lg:py-12">
      <div className="w-full max-w-md flex justify-end">
        <button
          type="button"
          onClick={() => navigate('login')}
          className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8] hover:text-[#0B63F6] px-2 py-1"
        >
          Skip
        </button>
      </div>

      <div className="w-full max-w-md flex-1 flex flex-col items-center justify-center gap-8">
        {/* Visual Mockup per Slide */}
        <div className="w-full flex items-center justify-center min-h-[300px]">
          {slide === 0 && (
            <div className="w-56 rounded-[32px] border-[6px] border-[#0F172A] dark:border-slate-700 bg-white dark:bg-[#131A2A] shadow-2xl overflow-hidden">
              <div className="px-3 pt-2.5 pb-1.5 flex items-center justify-between border-b border-slate-100 dark:border-slate-800">
                <Wordmark size="sm" />
                <div className="flex gap-1.5">
                  <div className="w-5 h-5 rounded-full bg-gradient-to-tr from-[#FF3D7F] to-[#FF6B4A]" />
                  <div className="w-5 h-5 rounded-full bg-[#0B63F6]" />
                </div>
              </div>
              <div className="p-2.5 space-y-2">
                <div className="flex gap-2">
                  {[ASSETS.aaravPortrait, ASSETS.sophiaPortrait, ASSETS.elenaPortrait].map((src, i) => (
                    <div key={i} className="w-9 h-9 rounded-full p-0.5 bg-gradient-to-tr from-[#FF3D7F] to-[#0B63F6]">
                      <img src={src} alt="Story preview" className="w-full h-full rounded-full object-cover" />
                    </div>
                  ))}
                </div>
                <img
                  src={ASSETS.mountainPeaks}
                  alt="Feed preview"
                  className="w-full h-36 rounded-xl object-cover"
                />
                <div className="h-2.5 w-3/4 rounded bg-slate-200 dark:bg-slate-700" />
                <div className="h-2 w-1/2 rounded bg-slate-100 dark:bg-slate-800" />
              </div>
            </div>
          )}

          {slide === 1 && (
            <div className="relative w-56 rounded-[32px] border-[6px] border-[#0F172A] dark:border-slate-700 bg-[#0B0F19] shadow-2xl overflow-hidden aspect-[9/14]">
              <img
                src={ASSETS.elenaPortrait}
                alt="Live stream preview"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30 p-3 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded-full bg-[#EF1F2D] text-white text-[10px] font-bold">
                    LIVE · 12.5K
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[#F59E0B] text-white text-[10px] font-bold">
                    2,840
                  </span>
                </div>
                <div className="space-y-1">
                  <div className="bg-black/40 backdrop-blur rounded-lg px-2 py-1 text-[10px] text-white">
                    Ryan: Loving this energy!
                  </div>
                  <div className="bg-black/40 backdrop-blur rounded-lg px-2 py-1 text-[10px] text-amber-300">
                    Sophia sent a Crown!
                  </div>
                </div>
              </div>
            </div>
          )}

          {slide === 2 && (
            <div className="w-full max-w-sm rounded-3xl bg-[#F7F8FA] dark:bg-[#131A2A] border border-[#E5E7EB] dark:border-[#243047] p-4 shadow-xl">
              <div className="flex items-center gap-2 mb-3 text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                <Video className="w-4 h-4 text-[#0B63F6]" />
                <span>Meeting</span>
              </div>
              <div className="grid grid-cols-3 gap-2 mb-4">
                <div className="col-span-2 row-span-2 relative rounded-2xl overflow-hidden h-44">
                  <img src={ASSETS.elenaPortrait} alt="Participant You" className="w-full h-full object-cover" />
                  <span className="absolute bottom-2 start-2 bg-black/55 text-white text-[10px] px-2 py-0.5 rounded-full">
                    You
                  </span>
                </div>
                <div className="relative rounded-xl overflow-hidden h-[84px]">
                  <img src={ASSETS.aaravPortrait} alt="Participant Arjun" className="w-full h-full object-cover" />
                  <span className="absolute bottom-1 start-1 bg-black/55 text-white text-[9px] px-1.5 rounded-full">
                    Arjun
                  </span>
                </div>
                <div className="relative rounded-xl overflow-hidden h-[84px]">
                  <img src={ASSETS.sophiaPortrait} alt="Participant Mei" className="w-full h-full object-cover" />
                  <span className="absolute bottom-1 start-1 bg-black/55 text-white text-[9px] px-1.5 rounded-full">
                    Mei
                  </span>
                </div>
              </div>
              <div className="flex items-center justify-around text-slate-500">
                <Mic className="w-4 h-4" />
                <Video className="w-4 h-4" />
                <Share2 className="w-4 h-4" />
                <Users className="w-4 h-4" />
                <div className="w-8 h-8 rounded-full bg-[#EF1F2D] text-white flex items-center justify-center">
                  <PhoneOff className="w-3.5 h-3.5" />
                </div>
              </div>
            </div>
          )}

          {slide === 3 && (
            <div className="relative w-64 h-64 flex items-center justify-center">
              <div className="absolute inset-4 rounded-full bg-[#0B63F6]/10 blur-2xl" />
              <div className="relative w-44 h-44 rounded-3xl bg-white dark:bg-[#131A2A] border border-[#E5E7EB] dark:border-[#243047] shadow-2xl flex items-center justify-center -rotate-6">
                <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-[#0B63F6] to-[#38BDF8] flex items-center justify-center text-white shadow-lg">
                  <Search className="w-11 h-11" />
                </div>
              </div>
              <div className="absolute top-6 end-4 w-12 h-12 rounded-2xl bg-white dark:bg-[#131A2A] shadow-lg border border-[#E5E7EB] dark:border-[#243047] flex items-center justify-center text-[#FF3D7F]">
                <Compass className="w-6 h-6" />
              </div>
              <div className="absolute bottom-8 start-2 w-12 h-12 rounded-2xl bg-white dark:bg-[#131A2A] shadow-lg border border-[#E5E7EB] dark:border-[#243047] flex items-center justify-center text-[#0B63F6]">
                <Headphones className="w-6 h-6" />
              </div>
              <div className="absolute bottom-4 end-6 px-3 py-1.5 rounded-xl bg-white dark:bg-[#131A2A] shadow-lg border border-[#E5E7EB] dark:border-[#243047] flex items-center gap-1 text-[#F59E0B]">
                <Star className="w-3.5 h-3.5 fill-current" />
                <Star className="w-3.5 h-3.5 fill-current" />
                <Star className="w-3.5 h-3.5 fill-current" />
              </div>
            </div>
          )}
        </div>

        {/* Text & Pagination */}
        <div className="text-center space-y-3 max-w-sm">
          <h1 className="text-2xl font-extrabold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] text-balance">
            {renderTitle(slides[slide].title, slides[slide].accentWord)}
          </h1>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
            {slides[slide].desc}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {slides.map((_, idx) => (
            <button
              key={idx}
              type="button"
              aria-label={`Slide ${idx + 1}`}
              onClick={() => setSlide(idx)}
              className={`h-2 rounded-full transition-all ${
                idx === slide ? 'w-6 bg-[#0B63F6]' : 'w-2 bg-slate-300 dark:bg-slate-600'
              }`}
            />
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={handleNext}
        className="w-full max-w-md h-12 rounded-full bg-[#0B63F6] hover:bg-[#0952CC] text-white font-semibold text-sm shadow-lg shadow-[#0B63F6]/25 transition-all active:scale-[0.98]"
      >
        {slides[slide].cta}
      </button>
    </div>
  );
};

// 3 & 4. Log In & Sign Up Screens
const AuthFormView: React.FC<{ mode: 'login' | 'signup' }> = ({ mode }) => {
  const { signInDemo, navigate, t } = useApp();
  const isLogin = mode === 'login';

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-between bg-white dark:bg-[#0B0F19] px-6 py-12">
      <div />

      <div className="w-full max-w-sm flex flex-col items-center text-center gap-8">
        <div className="space-y-4">
          <Wordmark size="xl" />
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] leading-relaxed max-w-xs mx-auto">
            {t('auth_subtitle')}
          </p>
        </div>

        <div className="w-full space-y-3">
          <button
            type="button"
            onClick={() => void signInDemo('email')}
            className="w-full h-12 px-5 rounded-xl bg-[#F7F8FA] dark:bg-[#131A2A] border border-[#E5E7EB] dark:border-[#243047] flex items-center gap-4 text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <Mail className="w-5 h-5 shrink-0" />
            <span className="flex-1 text-center pe-5">
              {isLogin ? t('auth_login_phone') : t('auth_signup_phone')}
            </span>
          </button>

          <button
            type="button"
            onClick={() => void signInDemo('facebook')}
            className="w-full h-12 px-5 rounded-xl bg-[#F7F8FA] dark:bg-[#131A2A] border border-[#E5E7EB] dark:border-[#243047] flex items-center gap-4 text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <span className="w-5 h-5 rounded-full bg-[#1877F2] text-white text-xs font-extrabold flex items-center justify-center shrink-0">
              f
            </span>
            <span className="flex-1 text-center pe-5">
              {isLogin ? t('auth_login_fb') : t('auth_signup_fb')}
            </span>
          </button>

          <button
            type="button"
            onClick={() => void signInDemo('google')}
            className="w-full h-12 px-5 rounded-xl bg-[#F7F8FA] dark:bg-[#131A2A] border border-[#E5E7EB] dark:border-[#243047] flex items-center gap-4 text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <span className="w-5 h-5 rounded-full bg-white text-[#EA4335] text-sm font-extrabold flex items-center justify-center shrink-0 border border-slate-200">
              G
            </span>
            <span className="flex-1 text-center pe-5">
              {isLogin ? t('auth_login_google') : t('auth_signup_google')}
            </span>
          </button>

          <button
            type="button"
            onClick={() => void signInDemo('guest')}
            className="w-full h-12 px-5 rounded-xl bg-[#F7F8FA] dark:bg-[#131A2A] border border-[#E5E7EB] dark:border-[#243047] flex items-center gap-4 text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <span className="text-xs font-extrabold text-[#0B63F6] shrink-0">hugei</span>
            <span className="flex-1 text-center pe-5">{t('auth_guest')}</span>
          </button>
        </div>
      </div>

      <div className="w-full max-w-sm text-center space-y-4">
        <p className="text-xs text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
          {t('auth_terms_prefix')}{' '}
          <span className="underline text-[#0F172A] dark:text-[#F8FAFC]">{t('auth_terms')}</span>{' '}
          {t('auth_and')}{' '}
          <span className="underline text-[#0F172A] dark:text-[#F8FAFC]">{t('auth_privacy')}</span>
        </p>
        <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
          {isLogin ? t('auth_have_account') : t('auth_no_account')}{' '}
          <button
            type="button"
            onClick={() => navigate(isLogin ? 'signup' : 'login')}
            className="font-bold text-[#0B63F6] hover:underline"
          >
            {isLogin ? t('btn_signup') : t('btn_login')}
          </button>
        </p>
      </div>
    </div>
  );
};

export const LogInScreen: React.FC = () => <AuthFormView mode="login" />;
export const SignUpScreen: React.FC = () => <AuthFormView mode="signup" />;
