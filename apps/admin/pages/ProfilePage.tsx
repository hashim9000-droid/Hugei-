import React, { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, Upload } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAdmin } from '../core/AdminContext';
import { adminApi } from '../core/apiClient';

const DEFAULT_AVATAR = '/src/assets/images/creator_portrait_aarav_1798243614944.jpg';

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Name required').max(80),
  email: z.string().trim().email('Valid email required'),
});

const passwordSchema = z
  .object({
    currentPassword: z.string().min(6, 'At least 6 characters'),
    newPassword: z.string().min(8, 'At least 8 characters'),
    confirmPassword: z.string().min(8, 'At least 8 characters'),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const ProfilePage: React.FC = () => {
  const { adminProfile, setAdminProfile, t, pushToast } = useAdmin();
  const [tab, setTab] = useState<'account' | 'notification'>('account');
  const [avatarPreview, setAvatarPreview] = useState(adminProfile.avatarUrl);
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [prefs, setPrefs] = useState({
    notifyWithdrawals: true,
    notifyReports: true,
    notifyDailyDigest: false,
    notifySecurityAlerts: true,
  });
  const fileRef = useRef<HTMLInputElement | null>(null);

  const profileForm = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: adminProfile.name, email: adminProfile.email },
  });

  const passwordForm = useForm<z.infer<typeof passwordSchema>>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  useEffect(() => {
    adminApi<{ name: string; email: string; avatarUrl: string; notifyWithdrawals: boolean; notifyReports: boolean; notifyDailyDigest: boolean; notifySecurityAlerts: boolean }>('/profile/me')
      .then((res) => {
        profileForm.reset({ name: res.name, email: res.email });
        setAvatarPreview(res.avatarUrl);
        setPrefs({
          notifyWithdrawals: res.notifyWithdrawals,
          notifyReports: res.notifyReports,
          notifyDailyDigest: res.notifyDailyDigest,
          notifySecurityAlerts: res.notifySecurityAlerts,
        });
      })
      .catch(() => {});
  }, [profileForm]);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 800 * 1024) {
      pushToast('File exceeds 800KB limit.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setAvatarPreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const onSaveProfile = async (values: z.infer<typeof profileSchema>) => {
    try {
      const updated = await adminApi<{ name: string; email: string; avatarUrl: string }>('/profile/me', {
        method: 'PATCH',
        body: { ...values, avatarUrl: avatarPreview },
      });
      setAdminProfile({ name: updated.name, email: updated.email, avatarUrl: updated.avatarUrl });
      pushToast('Admin profile saved and logged.', 'success');
    } catch (err) {
      pushToast((err as Error).message, 'error');
    }
  };

  const onUpdatePassword = async (values: z.infer<typeof passwordSchema>) => {
    try {
      await adminApi('/profile/change-password', { method: 'POST', body: values });
      passwordForm.reset();
      pushToast('Password updated after server verification.', 'success');
    } catch (err) {
      pushToast((err as Error).message, 'error');
    }
  };

  const togglePref = async (key: keyof typeof prefs) => {
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    try {
      await adminApi('/profile/me', { method: 'PATCH', body: { [key]: next[key] } });
      pushToast('Notification preferences updated.', 'success');
    } catch (err) {
      pushToast((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">{t('nav_profile')}</h1>
        <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">Manage your administrator account, credentials, and operational alerts</p>
      </div>

      {/* Pill Tabs */}
      <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-[#131A2A] border border-[#E5E7EB] dark:border-[#243047]">
        {[
          { id: 'account' as const, label: 'Account' },
          { id: 'notification' as const, label: 'Notification' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
              tab === item.id
                ? 'bg-gradient-to-r from-[#5B6BFF] to-[#6366F1] text-white shadow-sm'
                : 'text-[#64748B] hover:text-[#0F172A] dark:hover:text-white'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'account' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
          {/* Left: Profile */}
          <section className="rounded-2xl bg-white dark:bg-[#131A2A] border border-[#E5E7EB] dark:border-[#243047] p-6 space-y-5">
            <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">Profile</h2>

            <div className="flex flex-wrap items-center gap-4">
              <img src={avatarPreview} alt="Admin avatar" referrerPolicy="no-referrer" className="w-16 h-16 rounded-2xl object-cover ring-2 ring-[#5B6BFF]/20" />
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#5B6BFF] to-[#6366F1] text-white text-xs font-semibold"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Update photo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAvatarPreview(DEFAULT_AVATAR)}
                    className="px-3.5 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#243047] text-xs font-semibold text-[#475569] dark:text-[#CBD5E1]"
                  >
                    {t('reset')}
                  </button>
                </div>
                <p className="text-[11px] text-[#64748B]">Allowed JPG, GIF or PNG. Max size of 800K.</p>
                <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/gif" className="hidden" onChange={handlePhotoChange} />
              </div>
            </div>

            <form onSubmit={profileForm.handleSubmit(onSaveProfile)} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Full name</label>
                <input {...profileForm.register('name')} className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] dark:border-[#243047] bg-[#F4F6FB] dark:bg-[#0B0F19] text-sm outline-none focus:border-[#5B6BFF]" />
                {profileForm.formState.errors.name && (
                  <p className="text-xs text-[#EF4444] mt-1">{profileForm.formState.errors.name.message}</p>
                )}
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Email</label>
                <input type="email" {...profileForm.register('email')} className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] dark:border-[#243047] bg-[#F4F6FB] dark:bg-[#0B0F19] text-sm outline-none focus:border-[#5B6BFF]" />
                {profileForm.formState.errors.email && (
                  <p className="text-xs text-[#EF4444] mt-1">{profileForm.formState.errors.email.message}</p>
                )}
              </div>
              <div className="flex items-center gap-2.5 pt-2">
                <button type="submit" className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#5B6BFF] to-[#6366F1] text-white text-xs font-semibold">
                  Save profile
                </button>
                <button
                  type="button"
                  onClick={() => profileForm.reset({ name: adminProfile.name, email: adminProfile.email })}
                  className="px-4 py-2.5 rounded-xl border border-[#E5E7EB] dark:border-[#243047] text-xs font-semibold"
                >
                  {t('reset')}
                </button>
              </div>
            </form>
          </section>

          {/* Right: Change Password */}
          <section className="rounded-2xl bg-white dark:bg-[#131A2A] border border-[#E5E7EB] dark:border-[#243047] p-6 space-y-5">
            <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">Change password</h2>
            <form onSubmit={passwordForm.handleSubmit(onUpdatePassword)} className="space-y-4">
              {[
                { key: 'currentPassword' as const, label: 'Current password', show: showCurrent, toggle: () => setShowCurrent((s) => !s) },
                { key: 'newPassword' as const, label: 'New password', show: showNew, toggle: () => setShowNew((s) => !s) },
                { key: 'confirmPassword' as const, label: 'Confirm password', show: showConfirm, toggle: () => setShowConfirm((s) => !s) },
              ].map((field) => (
                <div key={field.key}>
                  <label className="block text-xs font-semibold mb-1.5">{field.label}</label>
                  <div className="relative">
                    <input
                      type={field.show ? 'text' : 'password'}
                      {...passwordForm.register(field.key)}
                      className="w-full ps-3.5 pe-10 py-2.5 rounded-xl border border-[#E5E7EB] dark:border-[#243047] bg-[#F4F6FB] dark:bg-[#0B0F19] text-sm outline-none focus:border-[#5B6BFF]"
                    />
                    <button
                      type="button"
                      onClick={field.toggle}
                      aria-label={`Toggle ${field.label}`}
                      className="absolute end-3 top-1/2 -translate-y-1/2 text-[#64748B]"
                    >
                      {field.show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {passwordForm.formState.errors[field.key] && (
                    <p className="text-xs text-[#EF4444] mt-1">{passwordForm.formState.errors[field.key]?.message}</p>
                  )}
                </div>
              ))}
              <button type="submit" className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#5B6BFF] to-[#6366F1] text-white text-xs font-semibold">
                Update password
              </button>
            </form>
          </section>
        </div>
      ) : (
        <section className="max-w-2xl rounded-2xl bg-white dark:bg-[#131A2A] border border-[#E5E7EB] dark:border-[#243047] divide-y divide-[#E5E7EB] dark:divide-[#243047]">
          {[
            { key: 'notifyWithdrawals' as const, title: 'Withdrawal requests', desc: 'Alert immediately when new creator payouts await approval.' },
            { key: 'notifyReports' as const, title: 'High-priority reports', desc: 'Notify when any post or live stream crosses report thresholds.' },
            { key: 'notifyDailyDigest' as const, title: 'Daily revenue digest', desc: 'Receive a morning summary of coins sold and active subscribers.' },
            { key: 'notifySecurityAlerts' as const, title: 'Security & RBAC changes', desc: 'Audit alert when staff roles or passwords are modified.' },
          ].map((item) => (
            <div key={item.key} className="p-5 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{item.title}</p>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">{item.desc}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={prefs[item.key]}
                onClick={() => void togglePref(item.key)}
                className={`relative w-11 h-6 rounded-full shrink-0 transition-colors ${prefs[item.key] ? 'bg-[#5B6BFF]' : 'bg-[#94A3B8]/50'}`}
              >
                <span
                  className={`absolute top-0.5 start-0.5 w-5 h-5 rounded-full bg-white transition-transform ${
                    prefs[item.key] ? 'translate-x-5 rtl:-translate-x-5' : ''
                  }`}
                />
              </button>
            </div>
          ))}
        </section>
      )}
    </div>
  );
};
