import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { ArrowLeft, UserPlus } from 'lucide-react';
import { UserForm, type UserFormInitial } from '@components/users';
import { userService } from '@services/user.service';
import { toast } from '@lib/toast';
import type { IUserCreatePayload } from '@interfaces/user';

const emptyCreateForm: UserFormInitial = {
  name: '',
  username: '',
  email: '',
  password: '',
  status: 'active',
  avatarId: undefined,
  avatarPreviewUrl: undefined
};

export default function CreateUserPage() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);

  const handleCreate = async (payload: IUserCreatePayload) => {
    setSaving(true);
    try {
      await userService.create(payload);
      toast.success('Đã tạo tài khoản');
      await router.push('/users');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Tạo tài khoản thất bại');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col bg-gradient-to-br from-slate-50 via-white to-indigo-50/50">
      <div className="shrink-0 border-b border-slate-200/80 bg-white/80 backdrop-blur-md supports-[backdrop-filter]:bg-white/70">
        <div className="mx-auto w-full max-w-6xl px-5 py-6 sm:px-8 lg:px-10">
          <Link
            href="/users"
            className="mb-5 inline-flex w-fit items-center gap-2 text-sm font-medium text-slate-600 transition-colors hover:text-indigo-600"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            Quay lại danh sách
          </Link>
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-500/30">
              <UserPlus className="h-6 w-6" aria-hidden />
            </div>
            <div className="min-w-0">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Tạo tài khoản
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Tài khoản mới sẽ có vai trò Người dùng.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 sm:px-8 lg:px-10">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xl shadow-slate-200/40 sm:p-8 lg:p-10">
          <UserForm
            mode="create"
            initial={emptyCreateForm}
            saving={saving}
            onCancel={() => router.push('/users')}
            onSubmit={handleCreate}
          />
        </div>
      </div>
    </div>
  );
}
