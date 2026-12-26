import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Power } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAdmin } from '../core/AdminContext';
import { adminApi, type CursorEnvelope } from '../core/apiClient';
import { formatNum } from '../core/i18n';
import { ConfirmDialog, Modal } from '../components/AdminPrimitives';

interface InterestItem {
  id: string;
  name: string;
  category: string;
  usageCount: number;
  usagePercent: number;
  active: boolean;
}

const formSchema = z.object({
  name: z.string().trim().min(2, 'Minimum 2 characters').max(40),
  category: z.string().trim().min(2, 'Category is required').max(32),
  active: z.boolean(),
});

type FormValues = z.infer<typeof formSchema>;

export const InterestsPage: React.FC = () => {
  const { role, locale, t, pushToast } = useAdmin();
  const canEdit = role === 'super_admin' || role === 'moderator';
  const [items, setItems] = useState<InterestItem[]>([]);
  const [tab, setTab] = useState<'all' | 'active' | 'inactive'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<InterestItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<InterestItem | null>(null);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { name: '', category: 'Lifestyle', active: true },
  });

  const loadInterests = useCallback(async () => {
    try {
      const res = await adminApi<CursorEnvelope<InterestItem>>('/interests');
      setItems(res.data);
    } catch (err) {
      pushToast((err as Error).message, 'error');
    }
  }, [pushToast]);

  useEffect(() => {
    void loadInterests();
  }, [loadInterests]);

  const openCreate = () => {
    setEditing(null);
    reset({ name: '', category: 'Lifestyle', active: true });
    setModalOpen(true);
  };

  const openEdit = (item: InterestItem) => {
    setEditing(item);
    reset({ name: item.name, category: item.category, active: item.active });
    setModalOpen(true);
  };

  const onSubmit = async (values: FormValues) => {
    try {
      if (editing) {
        await adminApi(`/interests/${editing.id}`, { method: 'PATCH', body: values });
        pushToast(`Updated "${values.name}".`, 'success');
      } else {
        await adminApi('/interests', { method: 'POST', body: values });
        pushToast(`Created "${values.name}".`, 'success');
      }
      setModalOpen(false);
      void loadInterests();
    } catch (err) {
      pushToast((err as Error).message, 'error');
    }
  };

  const toggleActive = async (item: InterestItem) => {
    try {
      await adminApi(`/interests/${item.id}`, { method: 'PATCH', body: { active: !item.active } });
      pushToast(`${item.name} is now ${!item.active ? 'active' : 'inactive'}.`, 'success');
      void loadInterests();
    } catch (err) {
      pushToast((err as Error).message, 'error');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await adminApi(`/interests/${deleteTarget.id}`, { method: 'DELETE' });
      pushToast(`Deleted "${deleteTarget.name}".`, 'success');
      setDeleteTarget(null);
      void loadInterests();
    } catch (err) {
      pushToast((err as Error).message, 'error');
    }
  };

  const activeItems = items.filter((i) => i.active);
  const inactiveItems = items.filter((i) => !i.active);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">{t('nav_interests')}</h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
            Manage discovery interest tags and track usage share across profiles{!canEdit ? ' · Read-only' : ''}
          </p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#5B6BFF] to-[#6366F1] text-white text-xs font-semibold hover:opacity-95 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Interest</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: All Tags */}
        <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#131A2A] border border-[#E5E7EB] dark:border-[#243047] p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">All Tags</h2>
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F4F6FB] dark:bg-[#0B0F19]">
              {[
                { id: 'all' as const, label: `All` },
                { id: 'active' as const, label: `Active • ${activeItems.length}` },
                { id: 'inactive' as const, label: `Inactive • ${inactiveItems.length}` },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTab(opt.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    tab === opt.id ? 'bg-white dark:bg-[#131A2A] text-[#5B6BFF] shadow-sm' : 'text-[#64748B]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {(tab === 'all' || tab === 'active') && (
            <div className="space-y-2.5">
              <p className="text-[11px] font-bold tracking-wider text-[#5B6BFF] uppercase">Active</p>
              <div className="flex flex-wrap gap-2">
                {activeItems.map((item) => (
                  <div
                    key={item.id}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#5B6BFF]/10 border border-[#5B6BFF]/25 text-xs font-medium text-[#3730A3] dark:text-[#C7D2FE]"
                  >
                    <span>{item.name}</span>
                    {canEdit && (
                      <>
                        <button type="button" onClick={() => void toggleActive(item)} title="Deactivate" className="opacity-70 hover:opacity-100">
                          <Power className="w-3 h-3" />
                        </button>
                        <button type="button" onClick={() => openEdit(item)} title="Edit" className="opacity-70 hover:opacity-100">
                          <Pencil className="w-3 h-3" />
                        </button>
                        <button type="button" onClick={() => setDeleteTarget(item)} title="Delete" className="text-[#EF4444] opacity-80 hover:opacity-100">
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {(tab === 'all' || tab === 'inactive') && (
            <div className="space-y-2.5 pt-2 border-t border-[#E5E7EB] dark:border-[#243047]">
              <p className="text-[11px] font-bold tracking-wider text-[#64748B] uppercase">Inactive</p>
              <div className="flex flex-wrap gap-2">
                {inactiveItems.map((item) => (
                  <div
                    key={item.id}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#F4F6FB] dark:bg-[#0B0F19] border border-[#E5E7EB] dark:border-[#243047] text-xs font-medium text-[#64748B] dark:text-[#94A3B8]"
                  >
                    <span>{item.name}</span>
                    {canEdit && (
                      <>
                        <button type="button" onClick={() => void toggleActive(item)} title="Activate" className="text-[#16A34A]">
                          <Power className="w-3 h-3" />
                        </button>
                        <button type="button" onClick={() => openEdit(item)} title="Edit">
                          <Pencil className="w-3 h-3" />
                        </button>
                        <button type="button" onClick={() => setDeleteTarget(item)} title="Delete" className="text-[#EF4444]">
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Right: Interest Stats */}
        <section className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#131A2A] border border-[#E5E7EB] dark:border-[#243047] p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] mb-4">Interest Stats</h2>
            <div className="space-y-3">
              {items.slice(0, 8).map((item, idx) => (
                <div key={item.id} className="flex items-center gap-3">
                  <span className="w-5 text-xs font-bold text-[#94A3B8] tabular-nums">{idx + 1}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-medium text-[#0F172A] dark:text-[#F8FAFC] truncate">{item.name}</span>
                      <span className="text-[#64748B] tabular-nums shrink-0">
                        {formatNum(item.usageCount, locale)} · {item.usagePercent}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#F4F6FB] dark:bg-[#0B0F19] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#5B6BFF] to-[#6366F1]"
                        style={{ width: `${Math.min(100, item.usagePercent * 4)}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <p className="mt-5 pt-3 border-t border-[#E5E7EB] dark:border-[#243047] text-xs text-[#64748B] tabular-nums">
            {activeItems.length} active · {inactiveItems.length} inactive
          </p>
        </section>
      </div>

      {/* Create / Edit Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Interest Tag' : 'Add Interest Tag'}>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] mb-1.5">Tag Name</label>
            <input
              {...register('name')}
              className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#243047] bg-[#F4F6FB] dark:bg-[#0B0F19] text-sm outline-none focus:border-[#5B6BFF]"
              placeholder="e.g. Travel Photography"
            />
            {errors.name && <p className="text-xs text-[#EF4444] mt-1">{errors.name.message}</p>}
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] mb-1.5">Category</label>
            <select
              {...register('category')}
              className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#243047] bg-[#F4F6FB] dark:bg-[#0B0F19] text-sm"
            >
              <option value="Lifestyle">Lifestyle</option>
              <option value="Media">Media</option>
              <option value="Entertainment">Entertainment</option>
              <option value="Creative">Creative</option>
              <option value="Tech">Tech</option>
              <option value="Health">Health</option>
              <option value="Finance">Finance</option>
            </select>
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC]">
            <input type="checkbox" {...register('active')} className="accent-[#5B6BFF]" />
            Active for user profiles & discovery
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
        title="Delete Interest Tag"
        message={`Delete "${deleteTarget?.name}"? Existing profiles keep historical stats.`}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
