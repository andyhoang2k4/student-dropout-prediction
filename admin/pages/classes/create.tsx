import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import {
  ArrowLeft, Save, School, BookOpen, Calendar,
  AlertCircle, CheckCircle2, Loader2, Info
} from 'lucide-react';
import {
  classService, facultyService, majorService,
  Faculty, Major
} from '@services/academic.service';
import { SelectField } from '@components/ui';

/* ── Helpers ── */
const inputClass =
  'w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300 focus:border-blue-400 transition-colors bg-white';

const errorInputClass = 'border-red-400 focus:ring-red-300 focus:border-red-400';

function Field({
  label, required, hint, error, children, colSpan
}: {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: React.ReactNode;
  colSpan?: boolean;
}) {
  return (
    <div className={colSpan ? 'md:col-span-2' : ''}>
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

function SectionCard({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <h2 className="text-sm font-semibold text-gray-900 flex items-center gap-2 mb-5 pb-3 border-b border-gray-100">
        <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-blue-50 text-blue-600">
          {icon}
        </span>
        {title}
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {children}
      </div>
    </div>
  );
}

interface FormData {
  code: string;
  name: string;
  facultyId: string;
  majorId: string;
  academicYear: string;
  startYear: number;
  status: 'active' | 'graduated' | 'inactive';
}

type FormErrors = Partial<Record<keyof FormData, string>>;

const currentYear = new Date().getFullYear();

const INITIAL_FORM: FormData = {
  code: '',
  name: '',
  facultyId: '',
  majorId: '',
  academicYear: `${currentYear}-${currentYear + 1}`,
  startYear: currentYear,
  status: 'active',
};

export default function CreateClassPage() {
  const router = useRouter();

  const [form, setForm] = useState<FormData>(INITIAL_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [success, setSuccess] = useState(false);

  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [majors, setMajors] = useState<Major[]>([]);
  const [loadingMajors, setLoadingMajors] = useState(false);

  /* Load faculties on mount */
  useEffect(() => {
    facultyService.list({ status: 'active', limit: 200 })
      .then((res: any) => setFaculties(res?.data || res || []))
      .catch(() => setFaculties([]));
  }, []);

  /* Cascade: load majors when faculty changes */
  useEffect(() => {
    if (!form.facultyId) { setMajors([]); return; }
    setLoadingMajors(true);
    majorService.list({ facultyId: form.facultyId, status: 'active', limit: 200 })
      .then((res: any) => setMajors(res?.data || res || []))
      .catch(() => setMajors([]))
      .finally(() => setLoadingMajors(false));
  }, [form.facultyId]);

  const set = <K extends keyof FormData>(key: K, value: FormData[K]) => {
    setForm(prev => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors(prev => ({ ...prev, [key]: undefined }));
  };

  const validate = (): boolean => {
    const errs: FormErrors = {};
    if (!form.code.trim()) errs.code = 'Vui lòng nhập mã lớp';
    else if (!/^[A-Za-z0-9_-]+$/.test(form.code.trim())) errs.code = 'Mã lớp chỉ được chứa chữ, số, dấu - hoặc _';
    if (!form.name.trim()) errs.name = 'Vui lòng nhập tên lớp';
    if (!form.facultyId) errs.facultyId = 'Vui lòng chọn khoa';
    if (!form.majorId) errs.majorId = 'Vui lòng chọn ngành';
    if (!form.academicYear.trim()) errs.academicYear = 'Vui lòng nhập năm học';
    else if (!/^\d{4}-\d{4}$/.test(form.academicYear.trim())) errs.academicYear = 'Định dạng: YYYY-YYYY (vd: 2024-2025)';
    if (!form.startYear || form.startYear < 2000 || form.startYear > currentYear + 5)
      errs.startYear = `Năm nhập học phải từ 2000 đến ${currentYear + 5}`;
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    setSubmitError('');
    try {
      await classService.create({ ...form, code: form.code.trim(), name: form.name.trim() });
      setSuccess(true);
      setTimeout(() => router.push('/classes'), 1400);
    } catch (err: any) {
      setSubmitError(err?.message || 'Có lỗi xảy ra, vui lòng thử lại');
    } finally {
      setSubmitting(false);
    }
  };

  /* ── Success state ── */
  if (success) {
    return (
      <div className="flex flex-col items-center justify-center h-96 gap-3">
        <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center">
          <CheckCircle2 className="w-8 h-8 text-green-600" />
        </div>
        <p className="text-lg font-semibold text-green-700">Tạo lớp học thành công!</p>
        <p className="text-sm text-gray-500">Đang chuyển về danh sách lớp...</p>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-3xl mx-auto">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 mb-6 text-sm">
        <Link href="/classes" className="flex items-center gap-1.5 text-gray-500 hover:text-gray-700 transition-colors">
          <ArrowLeft className="w-4 h-4" />
          Quản lý lớp học
        </Link>
        <span className="text-gray-300">/</span>
        <span className="text-gray-900 font-medium">Thêm lớp mới</span>
      </div>

      {/* Page title */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <School className="w-6 h-6 text-blue-600" />
          Thêm lớp học mới
        </h1>
        <p className="text-gray-500 mt-1 text-sm">Điền đầy đủ thông tin để tạo lớp học mới trong hệ thống</p>
      </div>

      {/* Global error */}
      {submitError && (
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 mb-5 text-sm">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          {submitError}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {/* Section 1: Thông tin lớp học */}
        <SectionCard title="Thông tin lớp học" icon={<School className="w-4 h-4" />}>
          <Field label="Mã lớp" required error={errors.code} hint="Chỉ chữ, số, dấu - hoặc _ (VD: CNTT01K22)">
            <input
              id="code"
              type="text"
              placeholder="VD: CNTT01K22"
              value={form.code}
              onChange={e => set('code', e.target.value.toUpperCase())}
              className={`${inputClass} font-mono ${errors.code ? errorInputClass : ''}`}
            />
          </Field>

          <Field label="Tên lớp" required error={errors.name}>
            <input
              id="name"
              type="text"
              placeholder="VD: Lớp CNTT K22A"
              value={form.name}
              onChange={e => set('name', e.target.value)}
              className={`${inputClass} ${errors.name ? errorInputClass : ''}`}
            />
          </Field>

          <Field label="Trạng thái">
            <SelectField
              id="status"
              value={form.status}
              onChange={(v) => set('status', v as FormData['status'])}
              options={[
                { value: 'active', label: 'Đang học' },
                { value: 'graduated', label: 'Tốt nghiệp' },
                { value: 'inactive', label: 'Ngừng hoạt động' },
              ]}
            />
          </Field>
        </SectionCard>

        {/* Section 2: Khoa & Ngành */}
        <SectionCard title="Khoa & Ngành học" icon={<BookOpen className="w-4 h-4" />}>
          <Field label="Khoa" required error={errors.facultyId}>
            <SelectField
              id="facultyId"
              value={form.facultyId}
              onChange={(v) => {
                set('facultyId', v);
                set('majorId', '');
              }}
              placeholder="-- Chọn khoa --"
              hasError={!!errors.facultyId}
              options={[
                { value: '', label: '-- Chọn khoa --' },
                ...faculties.map(f => ({ value: f._id, label: f.name }))
              ]}
            />
          </Field>

          <Field label="Ngành" required error={errors.majorId}>
            <SelectField
              id="majorId"
              value={form.majorId}
              onChange={(v) => set('majorId', v)}
              placeholder={loadingMajors ? 'Đang tải...' : '-- Chọn ngành --'}
              disabled={!form.facultyId || loadingMajors}
              hasError={!!errors.majorId}
              options={[
                { value: '', label: loadingMajors ? 'Đang tải...' : '-- Chọn ngành --' },
                ...majors.map(m => ({ value: m._id, label: m.name }))
              ]}
            />
            {!form.facultyId && (
              <p className="text-xs text-amber-600 mt-1">⚠ Vui lòng chọn khoa trước</p>
            )}
          </Field>
        </SectionCard>

        {/* Section 3: Năm học */}
        <SectionCard title="Năm học" icon={<Calendar className="w-4 h-4" />}>
          <Field
            label="Năm học (Academic Year)"
            required
            error={errors.academicYear}
            hint="Định dạng YYYY-YYYY, vd: 2024-2025"
          >
            <input
              id="academicYear"
              type="text"
              placeholder="VD: 2024-2025"
              value={form.academicYear}
              onChange={e => set('academicYear', e.target.value)}
              className={`${inputClass} ${errors.academicYear ? errorInputClass : ''}`}
            />
          </Field>

          <Field label="Năm nhập học (Start Year)" required error={errors.startYear}>
            <input
              id="startYear"
              type="number"
              min={2000}
              max={currentYear + 5}
              value={form.startYear}
              onChange={e => set('startYear', Number(e.target.value))}
              className={`${inputClass} ${errors.startYear ? errorInputClass : ''}`}
            />
          </Field>
        </SectionCard>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-1 pb-8">
          <Link
            href="/classes"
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
              <><Save className="w-4 h-4" /> Tạo lớp học</>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
