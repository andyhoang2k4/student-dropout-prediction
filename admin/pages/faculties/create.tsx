import React, { useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import {
  ArrowLeft, Save, GraduationCap, FileText,
  AlertCircle, CheckCircle2, Loader2, Info
} from 'lucide-react';
import { facultyService } from '@services/academic.service';
import { SelectField } from '@components/ui';

/* ── Shared UI ── */
const inputClass =
  'w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300 focus:border-blue-400 transition-colors bg-white';
const errorInputClass = 'border-red-400 focus:ring-red-300 focus:border-red-400';

function Field({
  label, required, hint, error, children
}: {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1.5">
        {label}
        {required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {children}
      {hint && !error && (
        <p className="flex items-center gap-1 text-xs text-gray-400 mt-1">
          <Info className="w-3 h-3 flex-shrink-0" />{hint}
        </p>
      )}
      {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
    </div>
  );
}

interface FormData {
  code: string;
  name: string;
  description: string;
  status: 'active' | 'inactive';
}

type FormErrors = Partial<Record<keyof FormData, string>>;

export default function CreateFacultyPage() {
  const router = useRouter();

  const [form, setForm] = useState<FormData>({
    code: '',
    name: '',
    description: '',
    status: 'active',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [success, setSuccess] = useState(false);

  const set = <K extends keyof FormData>(key: K, value: FormData[K]) => {
    setForm(prev => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors(prev => ({ ...prev, [key]: undefined }));
  };

  const validate = (): boolean => {
    const errs: FormErrors = {};
    if (!form.code.trim()) {
      errs.code = 'Vui lòng nhập mã khoa';
    } else if (!/^[A-Za-z0-9_-]+$/.test(form.code.trim())) {
      errs.code = 'Mã khoa chỉ được chứa chữ, số, dấu - hoặc _';
    }
    if (!form.name.trim()) errs.name = 'Vui lòng nhập tên khoa';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    setSubmitError('');
    try {
      await facultyService.create({
        code: form.code.trim().toUpperCase(),
        name: form.name.trim(),
        description: form.description.trim() || undefined,
        status: form.status,
      });
      setSuccess(true);
      setTimeout(() => router.push('/faculties'), 1400);
    } catch (err: any) {
      setSubmitError(err?.message || 'Có lỗi xảy ra, vui lòng thử lại');
    } finally {
      setSubmitting(false);
    }
  };

  /* ── Success ── */
  if (success) {
    return (
      <div className="flex flex-col items-center justify-center h-96 gap-3">
        <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center">
          <CheckCircle2 className="w-8 h-8 text-green-600" />
        </div>
        <p className="text-lg font-semibold text-green-700">Tạo khoa thành công!</p>
        <p className="text-sm text-gray-500">Đang chuyển về danh sách khoa & ngành...</p>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-2xl mx-auto">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 mb-6 text-sm">
        <Link
          href="/faculties"
          className="flex items-center gap-1.5 text-gray-500 hover:text-gray-700 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Quản lý Khoa & Ngành
        </Link>
        <span className="text-gray-300">/</span>
        <span className="text-gray-900 font-medium">Thêm khoa mới</span>
      </div>

      {/* Page title */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <GraduationCap className="w-6 h-6 text-blue-600" />
          Thêm khoa mới
        </h1>
        <p className="text-gray-500 mt-1 text-sm">
          Tạo khoa mới để quản lý các ngành học và sinh viên trong hệ thống
        </p>
      </div>

      {/* Global error */}
      {submitError && (
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 mb-5 text-sm">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          {submitError}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {/* Card: Thông tin khoa */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-sm font-semibold text-gray-900 flex items-center gap-2 mb-5 pb-3 border-b border-gray-100">
            <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-blue-50 text-blue-600">
              <GraduationCap className="w-4 h-4" />
            </span>
            Thông tin khoa
          </h2>

          <div className="space-y-4">
            {/* Mã khoa + Tên khoa side-by-side */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field
                label="Mã khoa"
                required
                error={errors.code}
                hint="Chỉ chữ, số, dấu - hoặc _ (VD: CNTT, QTKD)"
              >
                <input
                  id="code"
                  type="text"
                  placeholder="VD: CNTT"
                  value={form.code}
                  onChange={e => set('code', e.target.value.toUpperCase())}
                  className={`${inputClass} font-mono tracking-wide ${errors.code ? errorInputClass : ''}`}
                  maxLength={20}
                />
              </Field>

              <Field label="Trạng thái">
                <SelectField
                  id="status"
                  value={form.status}
                  onChange={(v) => set('status', v as FormData['status'])}
                  options={[
                    { value: 'active', label: 'Đang hoạt động' },
                    { value: 'inactive', label: 'Ngừng hoạt động' },
                  ]}
                />
              </Field>
            </div>

            <Field label="Tên khoa" required error={errors.name}>
              <input
                id="name"
                type="text"
                placeholder="VD: Công nghệ thông tin"
                value={form.name}
                onChange={e => set('name', e.target.value)}
                className={`${inputClass} ${errors.name ? errorInputClass : ''}`}
              />
            </Field>
          </div>
        </div>

        {/* Card: Mô tả */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-sm font-semibold text-gray-900 flex items-center gap-2 mb-5 pb-3 border-b border-gray-100">
            <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-gray-50 text-gray-500">
              <FileText className="w-4 h-4" />
            </span>
            Mô tả <span className="text-gray-400 font-normal">(tuỳ chọn)</span>
          </h2>

          <Field label="Mô tả về khoa">
            <textarea
              id="description"
              rows={4}
              placeholder="Nhập mô tả ngắn gọn về khoa, chuyên ngành đào tạo, định hướng..."
              value={form.description}
              onChange={e => set('description', e.target.value)}
              className={`${inputClass} resize-none`}
            />
          </Field>
        </div>

        {/* Preview card */}
        {(form.code || form.name) && (
          <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
            <p className="text-xs font-semibold text-blue-500 uppercase tracking-wide mb-2">Xem trước</p>
            <div className="flex items-center gap-3">
              <span className="font-mono text-sm bg-blue-100 text-blue-700 px-2 py-1 rounded font-semibold min-w-[3rem] text-center">
                {form.code || '???'}
              </span>
              <div>
                <p className="font-semibold text-gray-900 text-sm">{form.name || 'Tên khoa...'}</p>
                {form.description && (
                  <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">{form.description}</p>
                )}
              </div>
              <span className={`ml-auto text-xs px-2 py-0.5 rounded-full font-medium ${
                form.status === 'active'
                  ? 'bg-green-100 text-green-700'
                  : 'bg-gray-100 text-gray-500'
              }`}>
                {form.status === 'active' ? 'Hoạt động' : 'Ngừng HĐ'}
              </span>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-1 pb-8">
          <Link
            href="/faculties"
            className="px-5 py-2.5 border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 text-sm font-medium transition-colors"
          >
            Hủy
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed text-sm font-medium transition-colors shadow-sm"
          >
            {submitting ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Đang tạo...</>
            ) : (
              <><Save className="w-4 h-4" /> Tạo khoa</>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
