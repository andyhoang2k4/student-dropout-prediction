import React, { useState, useEffect, useRef } from 'react';
import { Check, ChevronDown, Image as ImageIcon } from 'lucide-react';
import { toast } from '@lib/toast';
import { fileService } from '@services/file.service';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@components/ui/dropdown-menu';
import type { IUserCreatePayload, IUserUpdatePayload } from '@interfaces/user';

const STATUSES = [
  { value: 'active', label: 'Hoạt động' },
  { value: 'inactive', label: 'Không hoạt động' }
];

export type UserFormInitial = IUserCreatePayload & {
  password?: string;
  avatarPreviewUrl?: string;
};

type Props = {
  mode: 'create' | 'edit';
  initial: UserFormInitial;
  saving: boolean;
  onCancel: () => void;
  onSubmit: (payload: IUserCreatePayload | IUserUpdatePayload) => void;
};

export function UserForm({ mode, initial, saving, onCancel, onSubmit }: Props) {
  const [form, setForm] = useState(initial);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setForm(initial);
  }, [initial]);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) {
      toast.error('Vui lòng chọn file ảnh');
      return;
    }
    setUploadingAvatar(true);
    try {
      const res = (await fileService.upload(file, 'avatar')) as {
        data?: { _id?: string; url?: string };
        _id?: string;
        url?: string;
      };
      const data = res?.data ?? res;
      const fileId = data?._id ?? (res as { _id?: string })?._id;
      const url = data?.url ?? (res as { url?: string })?.url;
      if (fileId) {
        setForm((f) => ({ ...f, avatarId: String(fileId), avatarPreviewUrl: url ?? undefined }));
      } else {
        toast.error('Tải ảnh thất bại');
      }
    } catch {
      toast.error('Tải ảnh thất bại');
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'create') {
      const payload: IUserCreatePayload = {
        name: form.name.trim(),
        username: form.username.trim(),
        email: form.email.trim(),
        role: 'user',
        status: 'active'
      };
      if (form.password?.trim()) payload.password = form.password.trim();
      if (form.avatarId?.trim()) payload.avatarId = form.avatarId.trim();
      onSubmit(payload);
    } else {
      const payload: IUserUpdatePayload = {
        name: form.name.trim(),
        username: form.username.trim(),
        email: form.email.trim(),
        status: form.status
      };
      if (form.avatarId !== undefined) payload.avatarId = form.avatarId?.trim() ?? '';
      onSubmit(payload);
    }
  };

  const fieldClass =
    'w-full rounded-xl border border-slate-200 bg-white py-2.5 px-3.5 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20';

  const labelClass = 'mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500';

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-x-8 lg:gap-y-6">
      <div className="lg:col-span-6">
        <label htmlFor="user-name" className={labelClass}>
          Tên
        </label>
        <input
          id="user-name"
          type="text"
          value={form.name}
          onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          className={fieldClass}
          required
        />
      </div>
      <div className="lg:col-span-6">
        <label htmlFor="user-username" className={labelClass}>
          Username
        </label>
        <input
          id="user-username"
          type="text"
          value={form.username}
          onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))}
          className={fieldClass}
          placeholder="a-z, 0-9, _"
          required
          minLength={3}
          maxLength={30}
        />
      </div>
      <div className="lg:col-span-12">
        <label htmlFor="user-email" className={labelClass}>
          Email
        </label>
        <input
          id="user-email"
          type="email"
          value={form.email}
          onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
          className={fieldClass}
          required
        />
      </div>
      {mode === 'create' && (
        <div className="lg:col-span-12">
          <label htmlFor="user-password" className={labelClass}>
            Mật khẩu (tùy chọn)
          </label>
          <input
            id="user-password"
            type="password"
            value={form.password ?? ''}
            onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
            className={fieldClass}
            placeholder="Ít nhất 6 ký tự"
            minLength={6}
            autoComplete="new-password"
          />
        </div>
      )}
      <div className="lg:col-span-12">
        <span className={labelClass}>Avatar (tùy chọn)</span>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleAvatarChange}
        />
        <div className="rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/50 p-4 sm:p-5">
          <div className="flex flex-col items-stretch gap-4 sm:flex-row sm:items-center">
            {form.avatarId || form.avatarPreviewUrl ? (
              <>
                <img
                  src={form.avatarPreviewUrl ?? ''}
                  alt=""
                  className="h-20 w-20 shrink-0 rounded-2xl border border-slate-200 object-cover shadow-sm"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingAvatar}
                    className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50 disabled:opacity-50"
                  >
                    {uploadingAvatar ? 'Đang tải...' : 'Đổi ảnh'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((f) => ({ ...f, avatarId: '', avatarPreviewUrl: undefined }))
                    }
                    className="inline-flex items-center justify-center rounded-xl border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-700 shadow-sm transition-colors hover:bg-red-50"
                  >
                    Xóa
                  </button>
                </div>
              </>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingAvatar}
                className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-slate-200/80 bg-white py-8 text-sm text-slate-600 transition-colors hover:border-indigo-300 hover:bg-indigo-50/30 disabled:opacity-50 sm:flex-row sm:py-6"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                  <ImageIcon className="h-5 w-5" aria-hidden />
                </span>
                <span className="font-medium text-slate-700">
                  {uploadingAvatar ? 'Đang tải...' : 'Bấm để chọn ảnh'}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
      {mode === 'edit' && (
        <div className="lg:col-span-6">
          <span className={labelClass} id="user-status-label">
            Trạng thái
          </span>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                id="user-status"
                aria-labelledby="user-status-label"
                className={`${fieldClass} flex w-full cursor-pointer items-center justify-between gap-2 text-left`}
              >
                <span className="truncate">
                  {STATUSES.find((s) => s.value === (form.status ?? 'active'))?.label ?? '—'}
                </span>
                <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="start"
              className="min-w-[var(--radix-dropdown-menu-trigger-width)]"
            >
              {STATUSES.map((s) => (
                <DropdownMenuItem
                  key={s.value}
                  className="flex cursor-pointer items-center gap-3"
                  onSelect={() => setForm((f) => ({ ...f, status: s.value }))}
                >
                  <span className="flex-1">{s.label}</span>
                  {(form.status ?? 'active') === s.value ? (
                    <Check className="h-4 w-4 shrink-0 text-indigo-600" aria-hidden />
                  ) : null}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}
      <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:justify-end lg:col-span-12">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-50 sm:min-w-[7.5rem]"
        >
          Hủy
        </button>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/25 transition-colors hover:bg-indigo-700 disabled:opacity-50 sm:min-w-[7.5rem]"
        >
          {saving ? 'Đang lưu...' : 'Lưu'}
        </button>
      </div>
    </form>
  );
}
