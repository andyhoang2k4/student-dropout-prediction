import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import {
  ArrowLeft, Save, User, BookOpen, CreditCard,
  AlertCircle, CheckCircle2, Loader2
} from 'lucide-react';
import { studentService } from '@services/student.service';
import {
  facultyService, majorService, classService,
  Faculty, Major, ClassRoom
} from '@services/academic.service';
import { SelectField } from '@components/ui';

interface FormData {
  studentCode: string;
  fullName: string;
  gender: 'male' | 'female' | 'other';
  dateOfBirth: string;
  phone: string;
  email: string;
  facultyId: string;
  majorId: string;
  classId: string;
  enrollmentYear: number;
  residenceType: 'urban' | 'rural' | 'remote';
  status: 'studying' | 'graduated' | 'dropped_out' | 'suspended' | 'transferred' | 'deferred';
  gpa: number;
  gpaSemester1: number;
  gpaSemester2: number;
  totalCreditsEarned: number;
  totalCreditsRequired: number;
  failedSubjects: number;
  retakeSubjects: number;
  absentSessions: number;
  warningCount: number;
  hasScholarship: boolean;
  tuitionDebt: boolean;
  tuitionDebtAmount: number;
  isPolicyStudent: boolean;
  isInPovertyHousehold: boolean;
}

function FormSection({
  title, icon, children
}: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <h2 className="text-base font-semibold text-gray-900 flex items-center gap-2 mb-5">
        {icon}{title}
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {children}
      </div>
    </div>
  );
}

function Field({
  label, required, children, colSpan, hint
}: {
  label: string; required?: boolean;
  children: React.ReactNode; colSpan?: boolean; hint?: string;
}) {
  return (
    <div className={colSpan ? 'md:col-span-2' : ''}>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label}
        {required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {children}
      {hint && <p className="text-xs text-gray-400 mt-1">{hint}</p>}
    </div>
  );
}

const inputClass =
  'w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300 focus:border-blue-400 transition-colors bg-white';

export default function EditStudentPage() {
  const router = useRouter();
  const id = router.query.id as string;

  const [form, setForm] = useState<FormData | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [success, setSuccess] = useState(false);

  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [majors, setMajors] = useState<Major[]>([]);
  const [classes, setClasses] = useState<ClassRoom[]>([]);

  // Load student data
  useEffect(() => {
    if (!id) return;
    setLoading(true);
    studentService.getById(id)
      .then((student) => {
        const fId =
          typeof student.facultyId === 'object'
            ? (student.facultyId as any)._id
            : student.facultyId ?? '';
        const mId =
          typeof student.majorId === 'object'
            ? (student.majorId as any)._id
            : student.majorId ?? '';
        const cId =
          typeof student.classId === 'object'
            ? (student.classId as any)._id
            : student.classId ?? '';

        setForm({
          studentCode: student.studentCode ?? '',
          fullName: student.fullName ?? '',
          gender: student.gender ?? 'male',
          dateOfBirth: student.dateOfBirth
            ? student.dateOfBirth.substring(0, 10)
            : '',
          phone: student.phone ?? '',
          email: student.email ?? '',
          facultyId: fId,
          majorId: mId,
          classId: cId,
          enrollmentYear: student.enrollmentYear ?? new Date().getFullYear(),
          residenceType: student.residenceType ?? 'urban',
          status: student.status ?? 'studying',
          gpa: student.gpa ?? 0,
          gpaSemester1: student.gpaSemester1 ?? 0,
          gpaSemester2: student.gpaSemester2 ?? 0,
          totalCreditsEarned: student.totalCreditsEarned ?? 0,
          totalCreditsRequired: student.totalCreditsRequired ?? 130,
          failedSubjects: student.failedSubjects ?? 0,
          retakeSubjects: student.retakeSubjects ?? 0,
          absentSessions: student.absentSessions ?? 0,
          warningCount: student.warningCount ?? 0,
          hasScholarship: student.hasScholarship ?? false,
          tuitionDebt: student.tuitionDebt ?? false,
          tuitionDebtAmount: student.tuitionDebtAmount ?? 0,
          isPolicyStudent: student.isPolicyStudent ?? false,
          isInPovertyHousehold: student.isInPovertyHousehold ?? false,
        });
      })
      .catch(() => setSubmitError('Không thể tải thông tin sinh viên'))
      .finally(() => setLoading(false));
  }, [id]);

  // Load faculties once
  useEffect(() => {
    facultyService.list({ limit: 200, status: 'active' })
      .then((res: any) => setFaculties(res?.data || res || []))
      .catch(() => setFaculties([]));
  }, []);

  // Load majors when facultyId changes
  useEffect(() => {
    if (!form?.facultyId) { setMajors([]); return; }
    majorService.list({ facultyId: form.facultyId, limit: 200, status: 'active' })
      .then((res: any) => setMajors(res?.data || res || []))
      .catch(() => setMajors([]));
  }, [form?.facultyId]);

  // Load classes when majorId changes
  useEffect(() => {
    if (!form?.majorId) { setClasses([]); return; }
    classService.list({ majorId: form.majorId, limit: 200, status: 'active' })
      .then((res: any) => setClasses(res?.data || res || []))
      .catch(() => setClasses([]));
  }, [form?.majorId]);

  const set = (key: keyof FormData, value: any) => {
    setForm(prev => prev ? { ...prev, [key]: value } : prev);
    if (errors[key]) setErrors(prev => ({ ...prev, [key]: undefined }));
  };

  const validate = (): boolean => {
    if (!form) return false;
    const errs: Partial<Record<keyof FormData, string>> = {};
    if (!form.studentCode.trim()) errs.studentCode = 'Vui lòng nhập mã sinh viên';
    if (!form.fullName.trim()) errs.fullName = 'Vui lòng nhập họ tên';
    if (!form.email.trim()) errs.email = 'Vui lòng nhập email';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = 'Email không hợp lệ';
    if (!form.facultyId) errs.facultyId = 'Vui lòng chọn khoa';
    if (!form.majorId) errs.majorId = 'Vui lòng chọn ngành';
    if (!form.classId) errs.classId = 'Vui lòng chọn lớp';
    if (form.gpa < 0 || form.gpa > 4) errs.gpa = 'GPA phải từ 0 đến 4';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form || !validate()) return;
    setSubmitting(true);
    setSubmitError('');
    try {
      const payload: any = { ...form };
      if (!payload.dateOfBirth) delete payload.dateOfBirth;
      if (!payload.phone) delete payload.phone;
      if (!payload.tuitionDebt) payload.tuitionDebtAmount = 0;
      await studentService.update(id, payload);
      setSuccess(true);
      setTimeout(() => router.push(`/students/${id}`), 1200);
    } catch (err: any) {
      setSubmitError(err?.message || 'Có lỗi xảy ra, vui lòng thử lại');
    } finally {
      setSubmitting(false);
    }
  };

  /* ── States ── */
  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (!form) {
    return (
      <div className="p-6 text-center text-gray-500">
        Không tìm thấy sinh viên.
        <Link href="/students" className="ml-2 text-blue-600 hover:underline">Quay lại</Link>
      </div>
    );
  }

  if (success) {
    return (
      <div className="flex flex-col items-center justify-center h-96 gap-3">
        <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center">
          <CheckCircle2 className="w-8 h-8 text-green-600" />
        </div>
        <p className="text-lg font-semibold text-green-700">Cập nhật thành công!</p>
        <p className="text-sm text-gray-500">Đang chuyển đến trang chi tiết...</p>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <div className="flex items-center gap-3">
          <Link
            href={`/students/${id}`}
            className="flex items-center gap-1.5 text-gray-500 hover:text-gray-700 text-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            Chi tiết sinh viên
          </Link>
          <span className="text-gray-300">/</span>
          <span className="text-sm text-gray-900 font-medium">Chỉnh sửa</span>
        </div>
      </div>

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Chỉnh sửa sinh viên</h1>
        <p className="text-gray-500 mt-1 text-sm">
          Cập nhật thông tin hồ sơ cho{' '}
          <span className="font-medium text-gray-700">{form.fullName}</span>
          {' '}
          <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs">{form.studentCode}</code>
        </p>
      </div>

      {submitError && (
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 mb-5 text-sm">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          {submitError}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Thông tin cá nhân */}
        <FormSection title="Thông tin cá nhân" icon={<User className="w-4 h-4 text-blue-500" />}>
          <Field label="Mã sinh viên" required>
            <input
              id="studentCode"
              type="text"
              value={form.studentCode}
              onChange={e => set('studentCode', e.target.value)}
              className={`${inputClass} ${errors.studentCode ? 'border-red-400 focus:ring-red-300' : ''}`}
            />
            {errors.studentCode && <p className="text-xs text-red-500 mt-1">{errors.studentCode}</p>}
          </Field>

          <Field label="Họ và tên" required>
            <input
              id="fullName"
              type="text"
              value={form.fullName}
              onChange={e => set('fullName', e.target.value)}
              className={`${inputClass} ${errors.fullName ? 'border-red-400 focus:ring-red-300' : ''}`}
            />
            {errors.fullName && <p className="text-xs text-red-500 mt-1">{errors.fullName}</p>}
          </Field>

          <Field label="Giới tính">
            <SelectField
              id="gender"
              value={form.gender}
              onChange={(v) => set('gender', v)}
              options={[
                { value: 'male', label: 'Nam' },
                { value: 'female', label: 'Nữ' },
                { value: 'other', label: 'Khác' },
              ]}
            />
          </Field>

          <Field label="Ngày sinh">
            <input
              id="dateOfBirth"
              type="date"
              value={form.dateOfBirth}
              onChange={e => set('dateOfBirth', e.target.value)}
              className={inputClass}
            />
          </Field>

          <Field label="Email" required>
            <input
              id="email"
              type="email"
              value={form.email}
              onChange={e => set('email', e.target.value)}
              className={`${inputClass} ${errors.email ? 'border-red-400 focus:ring-red-300' : ''}`}
            />
            {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
          </Field>

          <Field label="Số điện thoại">
            <input
              id="phone"
              type="tel"
              value={form.phone}
              onChange={e => set('phone', e.target.value)}
              className={inputClass}
            />
          </Field>

          <Field label="Khu vực cư trú">
            <SelectField
              id="residenceType"
              value={form.residenceType}
              onChange={(v) => set('residenceType', v)}
              options={[
                { value: 'urban', label: 'Thành thị' },
                { value: 'rural', label: 'Nông thôn' },
                { value: 'remote', label: 'Vùng xa' },
              ]}
            />
          </Field>

          <Field label="Trạng thái">
            <SelectField
              id="status"
              value={form.status}
              onChange={(v) => set('status', v)}
              options={[
                { value: 'studying', label: 'Đang học' },
                { value: 'graduated', label: 'Tốt nghiệp' },
                { value: 'dropped_out', label: 'Bỏ học' },
                { value: 'suspended', label: 'Đình chỉ' },
                { value: 'transferred', label: 'Chuyển trường' },
                { value: 'deferred', label: 'Bảo lưu' },
              ]}
            />
          </Field>
        </FormSection>

        {/* Thông tin học thuật */}
        <FormSection title="Thông tin học thuật" icon={<BookOpen className="w-4 h-4 text-green-500" />}>
          <Field label="Khoa" required>
            <SelectField
              id="facultyId"
              value={form.facultyId}
              onChange={(v) => {
                set('facultyId', v);
                set('majorId', '');
                set('classId', '');
              }}
              placeholder="-- Chọn khoa --"
              hasError={!!errors.facultyId}
              options={faculties.map(f => ({ value: f._id, label: f.name }))}
            />
            {errors.facultyId && <p className="text-xs text-red-500 mt-1">{errors.facultyId}</p>}
          </Field>

          <Field label="Ngành" required>
            <SelectField
              id="majorId"
              value={form.majorId}
              onChange={(v) => {
                set('majorId', v);
                set('classId', '');
              }}
              placeholder="-- Chọn ngành --"
              disabled={!form.facultyId}
              hasError={!!errors.majorId}
              options={majors.map(m => ({ value: m._id, label: m.name }))}
            />
            {errors.majorId && <p className="text-xs text-red-500 mt-1">{errors.majorId}</p>}
          </Field>

          <Field label="Lớp" required>
            <SelectField
              id="classId"
              value={form.classId}
              onChange={(v) => set('classId', v)}
              placeholder="-- Chọn lớp --"
              disabled={!form.majorId}
              hasError={!!errors.classId}
              options={classes.map(c => ({ value: c._id, label: `${c.name} (${c.code})` }))}
            />
            {errors.classId && <p className="text-xs text-red-500 mt-1">{errors.classId}</p>}
          </Field>

          <Field label="Năm nhập học">
            <input
              id="enrollmentYear"
              type="number"
              min={2000}
              max={new Date().getFullYear() + 1}
              value={form.enrollmentYear}
              onChange={e => set('enrollmentYear', Number(e.target.value))}
              className={inputClass}
            />
          </Field>

          <Field label="GPA tổng" hint="Thang điểm 0 – 4.0">
            <input
              id="gpa"
              type="number"
              step="0.01"
              min={0}
              max={4}
              value={form.gpa}
              onChange={e => set('gpa', Number(e.target.value))}
              className={`${inputClass} ${errors.gpa ? 'border-red-400 focus:ring-red-300' : ''}`}
            />
            {errors.gpa && <p className="text-xs text-red-500 mt-1">{errors.gpa}</p>}
          </Field>

          <Field label="GPA kỳ 1">
            <input id="gpaSemester1" type="number" step="0.01" min={0} max={4}
              value={form.gpaSemester1} onChange={e => set('gpaSemester1', Number(e.target.value))} className={inputClass} />
          </Field>

          <Field label="GPA kỳ 2">
            <input id="gpaSemester2" type="number" step="0.01" min={0} max={4}
              value={form.gpaSemester2} onChange={e => set('gpaSemester2', Number(e.target.value))} className={inputClass} />
          </Field>

          <Field label="Tín chỉ tích lũy">
            <input id="totalCreditsEarned" type="number" min={0}
              value={form.totalCreditsEarned} onChange={e => set('totalCreditsEarned', Number(e.target.value))} className={inputClass} />
          </Field>

          <Field label="Tín chỉ yêu cầu">
            <input id="totalCreditsRequired" type="number" min={0}
              value={form.totalCreditsRequired} onChange={e => set('totalCreditsRequired', Number(e.target.value))} className={inputClass} />
          </Field>

          <Field label="Môn không qua">
            <input id="failedSubjects" type="number" min={0}
              value={form.failedSubjects} onChange={e => set('failedSubjects', Number(e.target.value))} className={inputClass} />
          </Field>

          <Field label="Môn thi lại">
            <input id="retakeSubjects" type="number" min={0}
              value={form.retakeSubjects} onChange={e => set('retakeSubjects', Number(e.target.value))} className={inputClass} />
          </Field>

          <Field label="Buổi vắng học">
            <input id="absentSessions" type="number" min={0}
              value={form.absentSessions} onChange={e => set('absentSessions', Number(e.target.value))} className={inputClass} />
          </Field>

          <Field label="Số lần cảnh báo học vụ" hint="Tối đa 3 lần — 3 lần sẽ buộc thôi học">
            <SelectField
              id="warningCount"
              value={String(form.warningCount)}
              onChange={(v) => set('warningCount', Number(v))}
              options={[
                { value: '0', label: '0' },
                { value: '1', label: '1' },
                { value: '2', label: '2' },
                { value: '3', label: '3' },
              ]}
            />
          </Field>
        </FormSection>

        {/* Tài chính & Hoàn cảnh */}
        <FormSection title="Tài chính & Hoàn cảnh" icon={<CreditCard className="w-4 h-4 text-yellow-500" />}>
          <Field label="Có học bổng">
            <label className="flex items-center gap-2 cursor-pointer mt-1">
              <input
                id="hasScholarship"
                type="checkbox"
                checked={form.hasScholarship}
                onChange={e => set('hasScholarship', e.target.checked)}
                className="w-4 h-4 accent-blue-600"
              />
              <span className="text-sm text-gray-700">Có học bổng</span>
            </label>
          </Field>

          <Field label="Đối tượng chính sách">
            <label className="flex items-center gap-2 cursor-pointer mt-1">
              <input
                id="isPolicyStudent"
                type="checkbox"
                checked={form.isPolicyStudent}
                onChange={e => set('isPolicyStudent', e.target.checked)}
                className="w-4 h-4 accent-blue-600"
              />
              <span className="text-sm text-gray-700">Là đối tượng chính sách</span>
            </label>
          </Field>

          <Field label="Hộ nghèo / Cận nghèo">
            <label className="flex items-center gap-2 cursor-pointer mt-1">
              <input
                id="isInPovertyHousehold"
                type="checkbox"
                checked={form.isInPovertyHousehold}
                onChange={e => set('isInPovertyHousehold', e.target.checked)}
                className="w-4 h-4 accent-blue-600"
              />
              <span className="text-sm text-gray-700">Thuộc hộ nghèo / cận nghèo</span>
            </label>
          </Field>

          <Field label="Nợ học phí">
            <label className="flex items-center gap-2 cursor-pointer mt-1">
              <input
                id="tuitionDebt"
                type="checkbox"
                checked={form.tuitionDebt}
                onChange={e => set('tuitionDebt', e.target.checked)}
                className="w-4 h-4 accent-red-500"
              />
              <span className="text-sm text-gray-700">Có nợ học phí</span>
            </label>
          </Field>

          {form.tuitionDebt && (
            <Field label="Số tiền nợ (VNĐ)">
              <input
                id="tuitionDebtAmount"
                type="number"
                min={0}
                step={100000}
                value={form.tuitionDebtAmount}
                onChange={e => set('tuitionDebtAmount', Number(e.target.value))}
                placeholder="VD: 5000000"
                className={inputClass}
              />
            </Field>
          )}
        </FormSection>

        {/* Submit */}
        <div className="flex items-center justify-end gap-3 pt-2 pb-8">
          <Link
            href={`/students/${id}`}
            className="px-5 py-2.5 border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 text-sm font-medium transition-colors"
          >
            Hủy
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed text-sm font-medium transition-colors"
          >
            {submitting ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Đang lưu...</>
            ) : (
              <><Save className="w-4 h-4" /> Lưu thay đổi</>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
