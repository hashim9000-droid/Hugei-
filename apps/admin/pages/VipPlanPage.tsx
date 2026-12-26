import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Crown, TrendingUp, DollarSign, Sparkles, Search, Pencil, Trash2, Filter } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAdmin } from '../core/AdminContext';
import { adminApi, type CursorEnvelope } from '../core/apiClient';
import { formatNum, formatUsd } from '../core/i18n';
import { ConfirmDialog, KpiCard, Modal } from '../components/AdminPrimitives';

type Tone = 'sky' | 'indigo' | 'amber' | 'violet' | 'emerald' | 'rose' | 'cyan' | 'orange' | 'slate' | 'fuchsia';

interface VipPlan {
  id: string;
  name: string;
  durationLabel: string;
  durationMonths: number;
  priceUsd: number;
  coinBonus: number;
  description: string;
  tone: Tone;
  active: boolean;
  soldCount: number;
  createdAt: string;
}

const CARD_TONE: Record<Tone, { bg: string; iconBg: string; border: string }> = {
  sky: { bg: 'bg-sky-50/80 dark:bg-sky-950/30', iconBg: 'bg-sky-500', border: 'border-sky-200/70 dark:border-sky-800/60' },
  indigo: { bg: 'bg-indigo-50/80 dark:bg-indigo-950/30', iconBg: 'bg-indigo-500', border: 'border-indigo-200/70 dark:border-indigo-800/60' },
  amber: { bg: 'bg-amber-50/80 dark:bg-amber-950/30', iconBg: 'bg-amber-500', border: 'border-amber-200/70 dark:border-amber-800/60' },
  violet: { bg: 'bg-violet-50/80 dark:bg-violet-950/30', iconBg: 'bg-violet-500', border: 'border-violet-200/70 dark:border-violet-800/60' },
  emerald: { bg: 'bg-emerald-50/80 dark:bg-emerald-950/30', iconBg: 'bg-emerald-500', border: 'border-emerald-200/70 dark:border-emerald-800/60' },
  rose: { bg: 'bg-rose-50/80 dark:bg-rose-950/30', iconBg: 'bg-rose-500', border: 'border-rose-200/70 dark:border-rose-800/60' },
  cyan: { bg: 'bg-cyan-50/80 dark:bg-cyan-950/30', iconBg: 'bg-cyan-500', border: 'border-cyan-200/70 dark:border-cyan-800/60' },
  orange: { bg: 'bg-orange-50/80 dark:bg-orange-950/30', iconBg: 'bg-orange-500', border: 'border-orange-200/70 dark:border-orange-800/60' },
  slate: { bg: 'bg-slate-100/80 dark:bg-slate-800/40', iconBg: 'bg-slate-600', border: 'border-slate-200 dark:border-slate-700' },
  fuchsia: { bg: 'bg-fuchsia-50/80 dark:bg-fuchsia-950/30', iconBg: 'bg-fuchsia-500', border: 'border-fuchsia-200/70 dark:border-fuchsia-800/60' },
};

const planSchema = z.object({
  name: z.string().trim().min(2).max(40),
  durationLabel: z.string().trim().min(2).max(32),
  durationMonths: z.coerce.number().int().min(0).max(120),
  priceUsd: z.coerce.number().positive().max(10000),
  coinBonus: z.coerce.number().int().min(0).max(1000000),
  description: z.string().trim().min(4).max(180),
  tone: z.enum(['sky', 'indigo', 'amber', 'violet', 'emerald', 'rose', 'cyan', 'orange', 'slate', 'fuchsia']),
  active: z.boolean(),
});

type PlanFormValues = z.infer<typeof planSchema>;

export const VipPlanPage: React.FC = () => {
  const { role, locale, t, pushToast } = useAdmin();
  const canEdit = role === 'super_admin' || role === 'finance';
  const [data, setData] = useState<
    CursorEnvelope<VipPlan, { totalSold: number; soldToday: number; totalEarned: number; earnedToday: number }> | null
  >(null);
  const [search, setSearch] = useState('');
  const [activeOnly, setActiveOnly] = useState(false);
  const [pageSize, setPageSize] = useState(10);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<VipPlan | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<VipPlan | null>(null);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<PlanFormValues>({
    resolver: zodResolver(planSchema) as never,
    defaultValues: { name: '', durationLabel: '3 Month', durationMonths: 3, priceUsd: 19.99, coinBonus: 1000, description: '', tone: 'indigo', active: true },
  });

  const loadPlans = useCallback(async () => {
    try {
      const p = new URLSearchParams();
      if (search.trim()) p.set('q', search.trim());
      if (activeOnly) p.set('active', 'true');
      const res = await adminApi<
        CursorEnvelope<VipPlan, { totalSold: number; soldToday: number; totalEarned: number; earnedToday: number }>
      >(`/monetization/vip-plans?${p.toString()}`);
      setData(res);
    } catch (err) {
      pushToast((err as Error).message, 'error');
    }
  }, [search, activeOnly, pushToast]);

  useEffect(() => {
    const id = window.setTimeout(() => void loadPlans(), 160);
    return () => window.clearTimeout(id);
  }, [loadPlans]);

  const openCreate = () => {
    setEditing(null);
    reset({ name: '', durationLabel: '3 Month', durationMonths: 3, priceUsd: 19.99, coinBonus: 1000, description: '', tone: 'indigo', active: true });
    setModalOpen(true);
  };

  const openEdit = (plan: VipPlan) => {
    setEditing(plan);
    reset({
      name: plan.name,
      durationLabel: plan.durationLabel,
      durationMonths: plan.durationMonths,
      priceUsd: plan.priceUsd,
      coinBonus: plan.coinBonus,
      description: plan.description,
      tone: plan.tone,
      active: plan.active,
    });
    setModalOpen(true);
  };

  const onSubmit = async (values: PlanFormValues) => {
    try {
      if (editing) {
        await adminApi(`/monetization/vip-plans/${editing.id}`, { method: 'PATCH', body: values });
        pushToast(`Updated VIP Plan "${values.name}".`, 'success');
      } else {
        await adminApi('/monetization/vip-plans', { method: 'POST', body: values });
        pushToast(`Created VIP Plan "${values.name}".`, 'success');
      }
      setModalOpen(false);
      void loadPlans();
    } catch (err) {
      pushToast((err as Error).message, 'error');
    }
  };

  const toggleActive = async (plan: VipPlan) => {
    try {
      await adminApi(`/monetization/vip-plans/${plan.id}`, { method: 'PATCH', body: { active: !plan.active } });
      pushToast(`${plan.name} ${!plan.active ? 'activated' : 'paused'}.`, 'success');
      void loadPlans();
    } catch (err) {
      pushToast((err as Error).message, 'error');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await adminApi(`/monetization/vip-plans/${deleteTarget.id}`, { method: 'DELETE' });
      pushToast(`Deleted VIP Plan "${deleteTarget.name}".`, 'success');
      setDeleteTarget(null);
      void loadPlans();
    } catch (err) {
      pushToast((err as Error).message, 'error');
    }
  };

  const visiblePlans = (data?.data || []).slice(0, pageSize);
  const vk = data?.meta.kpis;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">{t('nav_vip_plan')}</h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
            Configure tiered membership plans, pricing, bonus coins, and live availability{!canEdit ? ' · Read-only' : ''}
          </p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#5B6BFF] to-[#6366F1] text-white text-xs font-semibold hover:opacity-95 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add VIP Plan</span>
          </button>
        )}
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard label="Total VIP plan sold" value={vk ? formatNum(vk.totalSold, locale) : '—'} icon={<Crown className="w-4 h-4" />} iconTone="indigo" />
        <KpiCard label="VIP plan sold today" value={vk ? formatNum(vk.soldToday, locale) : '—'} icon={<TrendingUp className="w-4 h-4" />} iconTone="cyan" />
        <KpiCard label="Total earned" value={vk ? formatUsd(vk.totalEarned, locale) : '—'} icon={<DollarSign className="w-4 h-4" />} iconTone="emerald" />
        <KpiCard label="Earned today" value={vk ? formatUsd(vk.earnedToday, locale) : '—'} icon={<Sparkles className="w-4 h-4" />} iconTone="amber" />
      </div>

      {/* Toolbar */}
      <div className="rounded-2xl bg-white dark:bg-[#131A2A] border border-[#E5E7EB] dark:border-[#243047] p-4 flex flex-wrap items-center gap-3">
        <select
          value={pageSize}
          onChange={(e) => setPageSize(Number(e.target.value))}
          className="px-3 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#243047] bg-[#F4F6FB] dark:bg-[#0B0F19] text-xs font-medium tabular-nums"
        >
          <option value={10}>10</option>
          <option value={20}>20</option>
        </select>

        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-[#94A3B8] absolute start-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by VIP plan"
            className="w-full ps-9 pe-3 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#243047] bg-[#F4F6FB] dark:bg-[#0B0F19] text-xs outline-none focus:border-[#5B6BFF]"
          />
        </div>

        <button
          type="button"
          onClick={() => setActiveOnly((a) => !a)}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium transition-colors ${
            activeOnly
              ? 'border-[#5B6BFF] bg-[#5B6BFF]/10 text-[#5B6BFF]'
              : 'border-[#E5E7EB] dark:border-[#243047] text-[#64748B]'
          }`}
        >
          <Filter className="w-3.5 h-3.5" />
          <span>Active only</span>
        </button>
      </div>

      {/* 5-Column Pastel Card Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
        {visiblePlans.map((plan) => {
          const style = CARD_TONE[plan.tone] || CARD_TONE.indigo;
          return (
            <div
              key={plan.id}
              className={`rounded-2xl border p-4 flex flex-col justify-between transition-all ${style.bg} ${style.border} ${
                !plan.active ? 'opacity-70' : ''
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className={`w-10 h-10 rounded-xl ${style.iconBg} text-white flex items-center justify-center shadow-sm`}>
                    <Crown className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1] whitespace-nowrap">
                    {plan.durationLabel}
                  </span>
                </div>

                <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate">{plan.name}</h3>
                <div className="mt-1.5 flex items-center gap-2">
                  <span className="text-sm font-extrabold text-[#D97706] dark:text-[#F59E0B] tabular-nums">
                    {formatUsd(plan.priceUsd, locale)}
                  </span>
                  <span className="text-[11px] text-[#64748B] tabular-nums">· +{formatNum(plan.coinBonus, locale)} coins</span>
                </div>

                <p className="mt-2 text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed line-clamp-2 min-h-[2.5rem]">
                  {plan.description}
                </p>

                <p className="mt-2 text-[10px] text-[#64748B] tabular-nums">
                  {new Date(plan.createdAt).toLocaleDateString()} · {formatNum(plan.soldCount, locale)} sold
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-black/10 dark:border-white/10 flex items-center justify-between">
                {canEdit ? (
                  <>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={plan.active}
                      onClick={() => void toggleActive(plan)}
                      className={`relative w-10 h-5 rounded-full transition-colors ${plan.active ? 'bg-[#16A34A]' : 'bg-[#94A3B8]/50'}`}
                    >
                      <span
                        className={`absolute top-0.5 start-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                          plan.active ? 'translate-x-5 rtl:-translate-x-5' : ''
                        }`}
                      />
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(plan)}
                        title={t('edit')}
                        className="p-1.5 rounded-lg text-[#475569] dark:text-[#CBD5E1] hover:bg-black/5 dark:hover:bg-white/10"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(plan)}
                        title={t('delete')}
                        className="p-1.5 rounded-lg text-[#EF4444] hover:bg-[#EF4444]/10"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <span className={`text-[11px] font-semibold ${plan.active ? 'text-[#16A34A]' : 'text-[#64748B]'}`}>
                      {plan.active ? 'Active' : 'Paused'}
                    </span>
                    <span className="text-[11px] text-[#94A3B8]">Read-only</span>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Create/Edit Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit VIP Plan' : 'Add VIP Plan'}>
        <form onSubmit={handleSubmit(onSubmit as never)} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Plan Name</label>
              <input {...register('name')} className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#243047] bg-[#F4F6FB] dark:bg-[#0B0F19] text-sm" />
              {errors.name && <p className="text-[11px] text-[#EF4444] mt-0.5">{errors.name.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Duration Label</label>
              <input {...register('durationLabel')} className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#243047] bg-[#F4F6FB] dark:bg-[#0B0F19] text-sm" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Price (USD)</label>
              <input type="number" step="0.01" {...register('priceUsd')} className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#243047] bg-[#F4F6FB] dark:bg-[#0B0F19] text-sm tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Coin Bonus</label>
              <input type="number" {...register('coinBonus')} className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#243047] bg-[#F4F6FB] dark:bg-[#0B0F19] text-sm tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Theme Tone</label>
              <select {...register('tone')} className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#243047] bg-[#F4F6FB] dark:bg-[#0B0F19] text-sm">
                {Object.keys(CARD_TONE).map((tone) => (
                  <option key={tone} value={tone}>{tone}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Description</label>
            <textarea rows={2} {...register('description')} className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#243047] bg-[#F4F6FB] dark:bg-[#0B0F19] text-sm" />
            {errors.description && <p className="text-[11px] text-[#EF4444] mt-0.5">{errors.description.message}</p>}
          </div>
          <label className="flex items-center gap-2 text-xs font-medium">
            <input type="checkbox" {...register('active')} className="accent-[#5B6BFF]" />
            Active and purchasable in hugei app
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#243047] text-xs font-semibold">
              {t('cancel')}
            </button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#5B6BFF] to-[#6366F1] text-white text-xs font-semibold">
              {t('save')}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete VIP Plan"
        message={`Delete "${deleteTarget?.name}"? Existing subscribers remain active until expiry.`}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
