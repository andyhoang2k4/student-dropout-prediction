import React, { useState } from 'react';
import { Eye, EyeOff, Lock, User, Save, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { useCurrentUserStore } from 'src/stores';
import { profileService } from '@services/profile.service';
import { toast } from '@lib/toast';

const inputCls = 'w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300 focus:border-blue-400 bg-white transition-colors';
const errCls = 'border-red-400 focus:ring-red-300 focus:border-red-400';

function Section({ icon, title, description, children }: {
  icon: React.ReactNode; title: string; description?: string; children: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-xl border border-gray-200">
      <div className="px-6 py-4 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-blue-50 text-blue-600">
            {icon}
          </div>
          <div>
            <h2 className="text-sm font-semibold text-gray-900">{title}</h2>
            {description && <p className="text-xs text-gray-400 mt-0.5">{description}</p>}
          </div>
        </div>
      </div>
      <div className="px-6 py-5">{children}</div>
    </div>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">{label}</label>
      {children}
      {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
    </div>
  );
}

export default function SettingsPage() {
  const { currentUser, setCurrentUser } = useCurrentUserStore();

  /* ── Profile form ── */
  const [name, setName]           = useState(currentUser?.name || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSaved, setProfileSaved]   = useState(false);

  /* ── Password form ── */
  const [oldPw, setOldPw]         = useState('');
  const [newPw, setNewPw]         = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showPw, setShowPw]       = useState(false);
  const [savingPw, setSavingPw]   = useState(false);
  const [pwSaved, setPwSaved]     = useState(false);
  const [pwErrors, setPwErrors]   = useState<{ old?: string; new?: string; confirm?: string }>({});

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSavingProfile(true);
    try {
      const updated = await profileService.updateMe({ name });
      setCurrentUser({ ...currentUser!, name: updated?.name || name });
      setProfileSaved(true);
      toast.success('Đã cập nhật tên hiển thị');
      setTimeout(() => setProfileSaved(false), 3000);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Cập nhật thất bại');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: typeof pwErrors = {};
    if (!oldPw)                      errs.old     = 'Nhập mật khẩu hiện tại';
    if (newPw.length < 6)            errs.new     = 'Mật khẩu mới tối thiểu 6 ký tự';
    if (newPw !== confirmPw)         errs.confirm = 'Xác nhận không khớp';
    setPwErrors(errs);
    if (Object.keys(errs).length) return;

    setSavingPw(true);
    try {
      await profileService.changePassword({ oldPassword: oldPw, newPassword: newPw });
      setOldPw(''); setNewPw(''); setConfirmPw('');
      setPwSaved(true);
      toast.success('Đã đổi mật khẩu thành công');
      setTimeout(() => setPwSaved(false), 3000);
    } catch (err: any) {
      toast.error(err?.message || 'Đổi mật khẩu thất bại');
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <div className="px-4 py-6 sm:px-6 sm:py-8 max-w-xl mx-auto w-full">
      <div className="mb-6 sm:mb-8">
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Cài đặt tài khoản</h1>
        <p className="text-gray-500 text-sm mt-1">Quản lý thông tin và bảo mật tài khoản của bạn</p>
      </div>

      <div className="space-y-4">
        {/* Thông tin hiển thị */}
        <Section icon={<User className="w-4 h-4" />} title="Thông tin cá nhân" description="Cập nhật tên hiển thị">
          <form onSubmit={handleSaveProfile} noValidate>
            <div className="space-y-4">
              <Field label="Tên hiển thị">
                <input type="text" value={name} onChange={e => setName(e.target.value)}
                  className={inputCls} placeholder="Nguyễn Văn A" />
              </Field>
              <Field label="Email">
                <input type="email" value={currentUser?.email || ''} disabled
                  className={`${inputCls} bg-gray-50 text-gray-400 cursor-not-allowed`} />
              </Field>
              <Field label="Username">
                <input type="text" value={currentUser?.username || ''} disabled
                  className={`${inputCls} bg-gray-50 text-gray-400 cursor-not-allowed`} />
              </Field>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mt-5 pt-4 border-t border-gray-100">
              {profileSaved
                ? <div className="flex items-center gap-1.5 text-green-600 text-sm"><CheckCircle2 className="w-4 h-4" />Đã lưu</div>
                : <span className="text-xs text-gray-400">Email và username không thể thay đổi</span>
              }
              <button type="submit" disabled={savingProfile || !name.trim()}
                className="flex items-center justify-center gap-2 px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 text-sm font-medium transition-colors shadow-sm w-full sm:w-auto">
                {savingProfile ? <><Loader2 className="w-4 h-4 animate-spin" />Đang lưu...</> : <><Save className="w-4 h-4" />Lưu thay đổi</>}
              </button>
            </div>
          </form>
        </Section>

        {/* Đổi mật khẩu */}
        <Section icon={<Lock className="w-4 h-4" />} title="Đổi mật khẩu" description="Cập nhật mật khẩu đăng nhập">
          <form onSubmit={handleSavePassword} noValidate>
            <div className="space-y-4">
              <Field label="Mật khẩu hiện tại" error={pwErrors.old}>
                <div className="relative">
                  <input type={showPw ? 'text' : 'password'} value={oldPw}
                    onChange={e => { setOldPw(e.target.value); setPwErrors(p => ({ ...p, old: undefined })); }}
                    className={`${inputCls} pr-10 ${pwErrors.old ? errCls : ''}`}
                    placeholder="Nhập mật khẩu hiện tại" autoComplete="current-password" />
                  <button type="button" onClick={() => setShowPw(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                    {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </Field>
              <Field label="Mật khẩu mới" error={pwErrors.new}>
                <input type={showPw ? 'text' : 'password'} value={newPw}
                  onChange={e => { setNewPw(e.target.value); setPwErrors(p => ({ ...p, new: undefined })); }}
                  className={`${inputCls} ${pwErrors.new ? errCls : ''}`}
                  placeholder="Ít nhất 6 ký tự" autoComplete="new-password" />
              </Field>
              <Field label="Xác nhận mật khẩu mới" error={pwErrors.confirm}>
                <input type={showPw ? 'text' : 'password'} value={confirmPw}
                  onChange={e => { setConfirmPw(e.target.value); setPwErrors(p => ({ ...p, confirm: undefined })); }}
                  className={`${inputCls} ${pwErrors.confirm ? errCls : ''}`}
                  placeholder="Nhập lại mật khẩu mới" autoComplete="new-password" />
              </Field>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mt-5 pt-4 border-t border-gray-100">
              {pwSaved
                ? <div className="flex items-center gap-1.5 text-green-600 text-sm"><CheckCircle2 className="w-4 h-4" />Mật khẩu đã đổi thành công</div>
                : <p className="text-xs text-gray-400">Mật khẩu cũ sẽ bị vô hiệu hóa ngay lập tức</p>
              }
              <button type="submit" disabled={savingPw}
                className="flex items-center justify-center gap-2 px-5 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 disabled:opacity-50 text-sm font-medium transition-colors shadow-sm w-full sm:w-auto">
                {savingPw ? <><Loader2 className="w-4 h-4 animate-spin" />Đang đổi...</> : <><Lock className="w-4 h-4" />Đổi mật khẩu</>}
              </button>
            </div>
          </form>
        </Section>
      </div>
    </div>
  );
}
