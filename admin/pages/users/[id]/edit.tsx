import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import useSWR from 'swr';
import type { GetStaticProps, GetStaticPaths } from 'next';
import {
  ArrowLeft, User, Shield, Lock, Save, Loader2,
  Eye, EyeOff, CheckCircle2, AlertCircle
} from 'lucide-react';
import { userService } from '@services/user.service';
import { toast } from '@lib/toast';
import type { IUser } from '@interfaces/user';
import { SelectField } from '@components/ui';

/* ─── Shared styling ─────────────────────────────────────────── */
const inputCls =
  'w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300 focus:border-blue-400 bg-white transition-colors';
const errCls = 'border-red-400 focus:ring-red-300 focus:border-red-400';

function Section({ icon, title, children }: {
  icon: React.ReactNode; title: string; children: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <div className="flex items-center gap-3 px-6 py-4 border-b border-gray-100">
        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-blue-50 text-blue-600">
          {icon}
        </div>
        <h2 className="text-sm font-semibold text-gray-900">{title}</h2>
      </div>
      <div className="px-6 py-5">{children}</div>
    </div>
  );
}

function Field({ label, required, error, children }: {
  label: string; required?: boolean; error?: string; children: React.ReactNode;
}) {
  return (
    <div>
      <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {children}
      {error && <p className="text-xs text-red-500 mt-1.5">{error}</p>}
    </div>
  );
}

/* ─── Static paths ───────────────────────────────────────────── */
export const getStaticPaths: GetStaticPaths = async () => ({ paths: [], fallback: 'blocking' });
export const getStaticProps: GetStaticProps<{ userId: string }> = async ({ params }) => {
  const id = params?.id;
  if (typeof id !== 'string' || !id) return { notFound: true };
  return { props: { userId: id } };
};

/* ─── Page ───────────────────────────────────────────────────── */
export default function EditUserPage({ userId }: { userId: string }) {
  const router = useRouter();
  const { data: user, error, isLoading, mutate } = useSWR<IUser>(
    userId ? ['admin-user', userId] : null,
    () => userService.findById(userId)
  );

  /* ── Info form ── */
  const [info, setInfo] = useState({ name: '', username: '', email: '', status: 'active' });
  const [savingInfo, setSavingInfo] = useState(false);
  const [infoErrors, setInfoErrors] = useState<{ name?: string; email?: string; username?: string }>({});

  /* ── Password form ── */
  const [pwForm, setPwForm] = useState({ password: '', confirm: '' });
  const [showPw, setShowPw] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const [pwErrors, setPwErrors] = useState<{ password?: string; confirm?: string }>({});

  /* ── Success flash ── */
  const [infoSaved, setInfoSaved] = useState(false);
  const [pwSaved, setPwSaved]     = useState(false);

  /* Populate form when user loads */
  const populated = useMemo(() => {
    if (!user) return false;
    setInfo({ name: user.name, username: user.username ?? '', email: user.email, status: user.status });
    return true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?._id]);

  /* ── Submit info ── */
  const handleSaveInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: typeof infoErrors = {};
    if (!info.name.trim())     errs.name  = 'Vui lòng nhập tên';
    if (!info.email.trim())    errs.email = 'Vui lòng nhập email';
    if (!info.username.trim()) errs.username = 'Vui lòng nhập username';
    setInfoErrors(errs);
    if (Object.keys(errs).length) return;

    setSavingInfo(true);
    try {
      await userService.update(userId, { name: info.name, email: info.email, username: info.username, status: info.status });
      await mutate();
      setInfoSaved(true);
      toast.success('Đã cập nhật thông tin');
      setTimeout(() => setInfoSaved(false), 3000);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Cập nhật thất bại');
    } finally {
      setSavingInfo(false);
    }
  };

  /* ── Submit password ── */
  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: typeof pwErrors = {};
    if (!pwForm.password || pwForm.password.length < 6) errs.password = 'Mật khẩu tối thiểu 6 ký tự';
    if (pwForm.password !== pwForm.confirm)             errs.confirm  = 'Xác nhận mật khẩu không khớp';
    setPwErrors(errs);
    if (Object.keys(errs).length) return;

    setSavingPw(true);
    try {
      await userService.changePassword(userId, pwForm.password);
      setPwForm({ password: '', confirm: '' });
      setPwSaved(true);
      toast.success('Đã cập nhật mật khẩu');
      setTimeout(() => setPwSaved(false), 3000);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Cập nhật mật khẩu thất bại');
    } finally {
      setSavingPw(false);
    }
  };

  const errorMessage = error instanceof Error ? error.message : error ? String(error) : null;

  return (
    <div className="p-6 max-w-2xl mx-auto">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 mb-6 text-sm">
        <Link href="/users" className="flex items-center gap-1.5 text-gray-500 hover:text-gray-700 transition-colors">
          <ArrowLeft className="w-4 h-4" />Người dùng
        </Link>
        <span className="text-gray-300">/</span>
        <span className="text-gray-900 font-medium">Chỉnh sửa tài khoản</span>
      </div>

      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-blue-600 text-white shadow-sm">
          <User className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-gray-900">Chỉnh sửa tài khoản</h1>
          {user && <p className="text-sm text-gray-500 mt-0.5">{user.email}</p>}
        </div>
      </div>

      {/* Loading skeleton */}
      {isLoading && (
        <div className="space-y-4">
          {[80, 60, 80].map((h, i) => (
            <div key={i} className="bg-white rounded-xl border border-gray-200 p-6">
              <div className={`h-${h <= 60 ? 12 : 20} bg-gray-100 rounded-lg animate-pulse`} style={{ height: h }} />
            </div>
          ))}
        </div>
      )}

      {/* Error */}
      {errorMessage && (
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />{errorMessage}
        </div>
      )}

      {!isLoading && !error && user && (
        <div className="space-y-4">

          {/* ── Section 1: Thông tin cơ bản ── */}
          <Section icon={<User className="w-4 h-4" />} title="Thông tin tài khoản">
            <form onSubmit={handleSaveInfo} noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Họ và tên" required error={infoErrors.name}>
                  <input type="text" value={info.name}
                    onChange={e => { setInfo(p => ({ ...p, name: e.target.value })); setInfoErrors(p => ({ ...p, name: undefined })); }}
                    className={`${inputCls} ${infoErrors.name ? errCls : ''}`}
                    placeholder="Nguyễn Văn A" />
                </Field>

                <Field label="Username" required error={infoErrors.username}>
                  <input type="text" value={info.username}
                    onChange={e => { setInfo(p => ({ ...p, username: e.target.value })); setInfoErrors(p => ({ ...p, username: undefined })); }}
                    className={`${inputCls} ${infoErrors.username ? errCls : ''}`}
                    placeholder="nguyen_van_a" />
                </Field>

                <Field label="Email" required error={infoErrors.email}>
                  <input type="email" value={info.email}
                    onChange={e => { setInfo(p => ({ ...p, email: e.target.value })); setInfoErrors(p => ({ ...p, email: undefined })); }}
                    className={`${inputCls} sm:col-span-2 ${infoErrors.email ? errCls : ''}`} />
                </Field>

                <Field label="Vai trò">
                  <div className={`${inputCls} bg-gray-50 text-gray-500 cursor-not-allowed flex items-center gap-2`}>
                    <Shield className="w-3.5 h-3.5" />
                    {user.role === 'admin' ? 'Quản trị viên' : user.role === 'student' ? 'Sinh viên' : user.role}
                    <span className="ml-auto text-xs text-gray-400">(không thể thay đổi)</span>
                  </div>
                </Field>

                <Field label="Trạng thái">
                  {user.role !== 'admin' ? (
                    <SelectField id="edit-status" value={info.status}
                      onChange={v => setInfo(p => ({ ...p, status: v }))}
                      options={[
                        { value: 'active',   label: 'Hoạt động' },
                        { value: 'inactive', label: 'Không hoạt động' },
                      ]} />
                  ) : (
                    <div className={`${inputCls} bg-gray-50 text-gray-500 cursor-not-allowed`}>
                      Hoạt động (luôn luôn)
                    </div>
                  )}
                </Field>
              </div>

              <div className="flex items-center justify-between mt-5 pt-4 border-t border-gray-100">
                {infoSaved ? (
                  <div className="flex items-center gap-1.5 text-green-600 text-sm">
                    <CheckCircle2 className="w-4 h-4" /> Đã lưu thành công
                  </div>
                ) : <div />}
                <div className="flex items-center gap-3">
                  <Link href="/users" className="px-4 py-2 border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 text-sm font-medium transition-colors">
                    Hủy
                  </Link>
                  <button type="submit" disabled={savingInfo}
                    className="flex items-center gap-2 px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-60 text-sm font-medium transition-colors shadow-sm">
                    {savingInfo ? <><Loader2 className="w-4 h-4 animate-spin" /> Đang lưu...</> : <><Save className="w-4 h-4" /> Lưu thông tin</>}
                  </button>
                </div>
              </div>
            </form>
          </Section>

          {/* ── Section 2: Đổi mật khẩu ── */}
          <Section icon={<Lock className="w-4 h-4" />} title="Cập nhật mật khẩu">
            <form onSubmit={handleSavePassword} noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Mật khẩu mới" required error={pwErrors.password}>
                  <div className="relative">
                    <input type={showPw ? 'text' : 'password'} value={pwForm.password}
                      onChange={e => { setPwForm(p => ({ ...p, password: e.target.value })); setPwErrors(p => ({ ...p, password: undefined })); }}
                      className={`${inputCls} pr-10 ${pwErrors.password ? errCls : ''}`}
                      placeholder="Ít nhất 6 ký tự"
                      autoComplete="new-password" />
                    <button type="button" onClick={() => setShowPw(v => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                      {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </Field>

                <Field label="Xác nhận mật khẩu" required error={pwErrors.confirm}>
                  <input type={showPw ? 'text' : 'password'} value={pwForm.confirm}
                    onChange={e => { setPwForm(p => ({ ...p, confirm: e.target.value })); setPwErrors(p => ({ ...p, confirm: undefined })); }}
                    className={`${inputCls} ${pwErrors.confirm ? errCls : ''}`}
                    placeholder="Nhập lại mật khẩu"
                    autoComplete="new-password" />
                </Field>
              </div>

              <div className="flex items-center justify-between mt-5 pt-4 border-t border-gray-100">
                {pwSaved ? (
                  <div className="flex items-center gap-1.5 text-green-600 text-sm">
                    <CheckCircle2 className="w-4 h-4" /> Mật khẩu đã được cập nhật
                  </div>
                ) : (
                  <p className="text-xs text-gray-400">Mật khẩu cũ sẽ bị ghi đè ngay lập tức</p>
                )}
                <button type="submit" disabled={savingPw || !pwForm.password}
                  className="flex items-center gap-2 px-5 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 disabled:opacity-50 text-sm font-medium transition-colors shadow-sm">
                  {savingPw ? <><Loader2 className="w-4 h-4 animate-spin" /> Đang lưu...</> : <><Lock className="w-4 h-4" /> Cập nhật mật khẩu</>}
                </button>
              </div>
            </form>
          </Section>

        </div>
      )}
    </div>
  );
}
