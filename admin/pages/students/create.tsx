import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import {
  ArrowLeft, Save, User, BookOpen, CreditCard, AlertCircle,
  CheckCircle2, Loader2, Wand2, Users, ClipboardList, Zap
} from 'lucide-react';
import { studentService } from '@services/student.service';
import { facultyService, majorService, classService, Faculty, Major, ClassRoom } from '@services/academic.service';
import { SelectField } from '@components/ui';

/* ── Shared styles ── */
const inputCls = 'w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300 focus:border-blue-400 transition-colors bg-white';
const errCls   = 'border-red-400 focus:ring-red-300 focus:border-red-400';

function Field({ label, required, error, hint, children }: {
  label: string; required?: boolean; error?: string; hint?: string; children: React.ReactNode;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1.5">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {children}
      {hint && !error && <p className="text-xs text-gray-400 mt-1">{hint}</p>}
      {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
    </div>
  );
}

function Card({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <h2 className="text-sm font-semibold text-gray-900 flex items-center gap-2 mb-5 pb-3 border-b border-gray-100">
        <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-blue-50 text-blue-600">{icon}</span>
        {title}
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">{children}</div>
    </div>
  );
}

/* ══════════════════ MANUAL FORM ══════════════════ */
interface ManualForm {
  studentCode: string; fullName: string; gender: 'male' | 'female' | 'other';
  dateOfBirth: string; phone: string; email: string;
  facultyId: string; majorId: string; classId: string;
  enrollmentYear: number; residenceType: 'urban' | 'rural' | 'remote';
  status: 'studying' | 'graduated' | 'dropped_out' | 'suspended' | 'transferred' | 'deferred';
  gpa: number; gpaSemester1: number; gpaSemester2: number;
  totalCreditsEarned: number; totalCreditsRequired: number;
  failedSubjects: number; retakeSubjects: number; absentSessions: number; warningCount: number;
  hasScholarship: boolean; tuitionDebt: boolean; tuitionDebtAmount: number;
  isPolicyStudent: boolean; isInPovertyHousehold: boolean;
}

const INIT_MANUAL: ManualForm = {
  studentCode: '', fullName: '', gender: 'male', dateOfBirth: '', phone: '', email: '',
  facultyId: '', majorId: '', classId: '', enrollmentYear: new Date().getFullYear(),
  residenceType: 'urban', status: 'studying',
  gpa: 0, gpaSemester1: 0, gpaSemester2: 0,
  totalCreditsEarned: 0, totalCreditsRequired: 130,
  failedSubjects: 0, retakeSubjects: 0, absentSessions: 0, warningCount: 0,
  hasScholarship: false, tuitionDebt: false, tuitionDebtAmount: 0,
  isPolicyStudent: false, isInPovertyHousehold: false,
};

function ManualCreateForm() {
  const router = useRouter();
  const [form, setForm] = useState<ManualForm>(INIT_MANUAL);
  const [errors, setErrors] = useState<Partial<Record<keyof ManualForm, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [success, setSuccess] = useState(false);

  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [majors, setMajors]       = useState<Major[]>([]);
  const [classes, setClasses]     = useState<ClassRoom[]>([]);
  const [loadingMajors, setLoadingMajors]   = useState(false);
  const [loadingClasses, setLoadingClasses] = useState(false);

  useEffect(() => {
    facultyService.list({ status: 'active', limit: 200 })
      .then((r: any) => setFaculties(r?.data || r || []))
      .catch(() => setFaculties([]));
  }, []);

  useEffect(() => {
    if (!form.facultyId) { setMajors([]); setForm(p => ({ ...p, majorId: '', classId: '' })); return; }
    setLoadingMajors(true);
    majorService.list({ facultyId: form.facultyId, status: 'active', limit: 200 })
      .then((r: any) => setMajors(r?.data || r || []))
      .catch(() => setMajors([]))
      .finally(() => setLoadingMajors(false));
  }, [form.facultyId]);

  useEffect(() => {
    if (!form.majorId) { setClasses([]); setForm(p => ({ ...p, classId: '' })); return; }
    setLoadingClasses(true);
    classService.list({ majorId: form.majorId, limit: 200 })
      .then((r: any) => setClasses(r?.data || r || []))
      .catch(() => setClasses([]))
      .finally(() => setLoadingClasses(false));
  }, [form.majorId]);

  const set = <K extends keyof ManualForm>(k: K, v: ManualForm[K]) => {
    setForm(p => ({ ...p, [k]: v }));
    if (errors[k]) setErrors(p => ({ ...p, [k]: undefined }));
  };

  const validate = () => {
    const e: Partial<Record<keyof ManualForm, string>> = {};
    if (!form.studentCode.trim()) e.studentCode = 'Vui lòng nhập mã sinh viên';
    if (!form.fullName.trim())    e.fullName    = 'Vui lòng nhập họ tên';
    if (!form.facultyId)          e.facultyId   = 'Vui lòng chọn khoa';
    if (!form.majorId)            e.majorId     = 'Vui lòng chọn ngành';
    if (!form.classId)            e.classId     = 'Vui lòng chọn lớp';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true); setSubmitError('');
    try {
      await studentService.create(form as any);
      setSuccess(true);
      setTimeout(() => router.push('/students'), 1400);
    } catch (err: any) {
      setSubmitError(err?.message || 'Có lỗi xảy ra, vui lòng thử lại');
    } finally {
      setSubmitting(false);
    }
  };

  if (success) return (
    <div className="flex flex-col items-center justify-center h-64 gap-3">
      <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center">
        <CheckCircle2 className="w-8 h-8 text-green-600" />
      </div>
      <p className="text-lg font-semibold text-green-700">Thêm sinh viên thành công!</p>
      <p className="text-sm text-gray-500">Tài khoản đã được tạo tự động. Đang chuyển về danh sách...</p>
    </div>
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      {submitError && (
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />{submitError}
        </div>
      )}

      {/* Thông tin cơ bản */}
      <Card title="Thông tin cá nhân" icon={<User className="w-4 h-4" />}>
        <Field label="Mã sinh viên" required error={errors.studentCode} hint="VD: B22DCN001">
          <input id="studentCode" type="text" value={form.studentCode}
            onChange={e => set('studentCode', e.target.value.toUpperCase())}
            className={`${inputCls} font-mono ${errors.studentCode ? errCls : ''}`}
            placeholder="VD: B22DCN001" />
        </Field>

        <Field label="Họ và tên" required error={errors.fullName}>
          <input id="fullName" type="text" value={form.fullName}
            onChange={e => set('fullName', e.target.value)}
            className={`${inputCls} ${errors.fullName ? errCls : ''}`}
            placeholder="Nguyễn Văn A" />
        </Field>

        <Field label="Giới tính">
          <SelectField id="gender" value={form.gender} onChange={v => set('gender', v as any)}
            options={[{ value: 'male', label: 'Nam' }, { value: 'female', label: 'Nữ' }, { value: 'other', label: 'Khác' }]} />
        </Field>

        <Field label="Ngày sinh">
          <input id="dateOfBirth" type="date" value={form.dateOfBirth}
            onChange={e => set('dateOfBirth', e.target.value)}
            className={inputCls} />
        </Field>

        <Field label="Số điện thoại">
          <input id="phone" type="tel" value={form.phone}
            onChange={e => set('phone', e.target.value)}
            className={inputCls} placeholder="0912345678" />
        </Field>

        <Field label="Email" hint="Mặc định: mãsv@sv.vn nếu để trống">
          <input id="email" type="email" value={form.email}
            onChange={e => set('email', e.target.value)}
            className={inputCls} placeholder="b22dcn001@sv.vn" />
        </Field>
      </Card>

      {/* Học vụ */}
      <Card title="Thông tin học vụ" icon={<BookOpen className="w-4 h-4" />}>
        <Field label="Khoa" required error={errors.facultyId}>
          <SelectField id="facultyId" value={form.facultyId} hasError={!!errors.facultyId}
            onChange={v => { set('facultyId', v); set('majorId', ''); set('classId', ''); }}
            placeholder="-- Chọn khoa --"
            options={[{ value: '', label: '-- Chọn khoa --' }, ...faculties.map(f => ({ value: f._id, label: f.name }))]} />
        </Field>

        <Field label="Ngành" required error={errors.majorId}>
          <SelectField id="majorId" value={form.majorId} hasError={!!errors.majorId}
            disabled={!form.facultyId || loadingMajors}
            onChange={v => { set('majorId', v); set('classId', ''); }}
            placeholder={loadingMajors ? 'Đang tải...' : '-- Chọn ngành --'}
            options={[{ value: '', label: loadingMajors ? 'Đang tải...' : '-- Chọn ngành --' },
              ...majors.map(m => ({ value: m._id, label: m.name }))]} />
        </Field>

        <Field label="Lớp" required error={errors.classId}>
          <SelectField id="classId" value={form.classId} hasError={!!errors.classId}
            disabled={!form.majorId || loadingClasses}
            onChange={v => set('classId', v)}
            placeholder={loadingClasses ? 'Đang tải...' : '-- Chọn lớp --'}
            options={[{ value: '', label: loadingClasses ? 'Đang tải...' : '-- Chọn lớp --' },
              ...classes.map(c => ({ value: c._id, label: `${c.code} — ${c.name}` }))]} />
        </Field>

        <Field label="Năm nhập học">
          <input id="enrollmentYear" type="number" min={2000} max={2030} value={form.enrollmentYear}
            onChange={e => set('enrollmentYear', Number(e.target.value))}
            className={inputCls} />
        </Field>

        <Field label="Nơi cư trú">
          <SelectField id="residenceType" value={form.residenceType} onChange={v => set('residenceType', v as any)}
            options={[{ value: 'urban', label: 'Thành thị' }, { value: 'rural', label: 'Nông thôn' }, { value: 'remote', label: 'Vùng sâu / xa' }]} />
        </Field>

        <Field label="Trạng thái">
          <SelectField id="status" value={form.status} onChange={v => set('status', v as any)}
            options={[
              { value: 'studying', label: 'Đang học' }, { value: 'graduated', label: 'Tốt nghiệp' },
              { value: 'dropped_out', label: 'Bỏ học' }, { value: 'suspended', label: 'Đình chỉ' },
              { value: 'deferred', label: 'Bảo lưu' },
            ]} />
        </Field>
      </Card>

      {/* Học lực */}
      <Card title="Kết quả học tập" icon={<CreditCard className="w-4 h-4" />}>
        {[
          { key: 'gpa' as const, label: 'GPA (thang 4)', min: 0, max: 4, step: 0.01 },
          { key: 'gpaSemester1' as const, label: 'GPA kỳ 1 (thang 10)', min: 0, max: 10, step: 0.1 },
          { key: 'gpaSemester2' as const, label: 'GPA kỳ 2 (thang 10)', min: 0, max: 10, step: 0.1 },
          { key: 'totalCreditsEarned' as const, label: 'Số tín chỉ đã tích lũy', min: 0, max: 260, step: 1 },
          { key: 'totalCreditsRequired' as const, label: 'Tổng tín chỉ yêu cầu', min: 100, max: 260, step: 1 },
          { key: 'failedSubjects' as const, label: 'Môn không đạt', min: 0, max: 30, step: 1 },
          { key: 'absentSessions' as const, label: 'Số buổi vắng', min: 0, max: 100, step: 1 },
          { key: 'warningCount' as const, label: 'Số lần cảnh báo học vụ', min: 0, max: 3, step: 1 },
        ].map(({ key, label, min, max, step }) => (
          <Field key={key} label={label}>
            <input type="number" min={min} max={max} step={step} value={(form as any)[key]}
              onChange={e => set(key, Number(e.target.value) as any)}
              className={inputCls} />
          </Field>
        ))}

        {/* Checkboxes */}
        <div className="md:col-span-2 grid grid-cols-2 gap-4">
          {[
            { key: 'hasScholarship'      as const, label: 'Có học bổng' },
            { key: 'tuitionDebt'         as const, label: 'Đang nợ học phí' },
            { key: 'isPolicyStudent'     as const, label: 'Sinh viên diện chính sách' },
            { key: 'isInPovertyHousehold' as const, label: 'Hộ nghèo / cận nghèo' },
          ].map(({ key, label }) => (
            <label key={key} className="flex items-center gap-2 cursor-pointer text-sm text-gray-700">
              <input type="checkbox" checked={form[key] as boolean}
                onChange={e => set(key, e.target.checked as any)}
                className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
              {label}
            </label>
          ))}
        </div>

        {form.tuitionDebt && (
          <Field label="Số tiền nợ học phí (VNĐ)">
            <input type="number" min={0} step={500000} value={form.tuitionDebtAmount}
              onChange={e => set('tuitionDebtAmount', Number(e.target.value))}
              className={inputCls} placeholder="5000000" />
          </Field>
        )}
      </Card>

      {/* Note về tài khoản */}
      <div className="flex items-start gap-3 bg-blue-50 border border-blue-100 rounded-xl px-4 py-3 text-sm text-blue-700">
        <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0 text-blue-500" />
        <div>
          <p className="font-medium">Tài khoản sinh viên sẽ được tạo tự động</p>
          <p className="text-blue-600 text-xs mt-0.5">
            Username: <strong>{form.studentCode.toLowerCase() || 'mãsv'}</strong> | 
            Email: <strong>{form.email || (form.studentCode ? `${form.studentCode.toLowerCase()}@sv.vn` : 'mãsv@sv.vn')}</strong> | 
            Mật khẩu mặc định: <strong>student123</strong>
          </p>
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 pt-1 pb-8">
        <Link href="/students" className="px-5 py-2.5 border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 text-sm font-medium transition-colors">
          Hủy
        </Link>
        <button type="submit" disabled={submitting}
          className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed text-sm font-medium transition-colors shadow-sm">
          {submitting ? <><Loader2 className="w-4 h-4 animate-spin" /> Đang lưu...</> : <><Save className="w-4 h-4" /> Thêm sinh viên</>}
        </button>
      </div>
    </form>
  );
}

/* ══════════════════ AUTO GENERATE FORM ══════════════════ */
function AutoGenerateForm() {
  const router = useRouter();
  const [count, setCount] = useState(10);
  const [facultyId, setFacultyId] = useState('');
  const [majorId, setMajorId]     = useState('');
  const [classId, setClassId]     = useState('');
  const [enrollmentYear, setEnrollmentYear] = useState(new Date().getFullYear());
  const [highRiskRatio, setHighRiskRatio]   = useState(30);

  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [majors, setMajors]       = useState<Major[]>([]);
  const [classes, setClasses]     = useState<ClassRoom[]>([]);
  const [loadingMajors, setLoadingMajors]   = useState(false);
  const [loadingClasses, setLoadingClasses] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [result, setResult] = useState<{ created: number } | null>(null);
  const [errors, setErrors] = useState<{ facultyId?: string; majorId?: string; classId?: string }>({});

  useEffect(() => {
    facultyService.list({ status: 'active', limit: 200 })
      .then((r: any) => setFaculties(r?.data || r || []))
      .catch(() => setFaculties([]));
  }, []);

  useEffect(() => {
    if (!facultyId) { setMajors([]); setMajorId(''); setClassId(''); return; }
    setLoadingMajors(true);
    majorService.list({ facultyId, status: 'active', limit: 200 })
      .then((r: any) => setMajors(r?.data || r || []))
      .catch(() => setMajors([]))
      .finally(() => setLoadingMajors(false));
  }, [facultyId]);

  useEffect(() => {
    if (!majorId) { setClasses([]); setClassId(''); return; }
    setLoadingClasses(true);
    classService.list({ majorId, limit: 200 })
      .then((r: any) => setClasses(r?.data || r || []))
      .catch(() => setClasses([]))
      .finally(() => setLoadingClasses(false));
  }, [majorId]);

  const validate = () => {
    const e: typeof errors = {};
    if (!facultyId) e.facultyId = 'Vui lòng chọn khoa';
    if (!majorId)   e.majorId   = 'Vui lòng chọn ngành';
    if (!classId)   e.classId   = 'Vui lòng chọn lớp';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleGenerate = async () => {
    if (!validate()) return;
    setSubmitting(true); setSubmitError(''); setResult(null);
    try {
      const res = await studentService.bulkGenerate({
        count, facultyId, majorId, classId, enrollmentYear,
        highRiskRatio: highRiskRatio / 100,
      });
      setResult({ created: res.created });
    } catch (err: any) {
      setSubmitError(err?.message || 'Có lỗi xảy ra khi tạo sinh viên');
    } finally {
      setSubmitting(false);
    }
  };

  if (result) return (
    <div className="flex flex-col items-center justify-center h-64 gap-4">
      <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center">
        <CheckCircle2 className="w-8 h-8 text-green-600" />
      </div>
      <div className="text-center">
        <p className="text-xl font-bold text-green-700">Tạo thành công {result.created} sinh viên!</p>
        <p className="text-sm text-gray-500 mt-1">Tất cả tài khoản đã được tạo tự động với mật khẩu: <strong>student123</strong></p>
      </div>
      <div className="flex gap-3 mt-2">
        <button onClick={() => setResult(null)}
          className="px-5 py-2.5 border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 text-sm font-medium transition-colors">
          Tạo thêm
        </button>
        <button onClick={() => router.push('/students')}
          className="px-5 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium transition-colors">
          Xem danh sách
        </button>
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      {submitError && (
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />{submitError}
        </div>
      )}

      {/* Chọn lớp */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-sm font-semibold text-gray-900 flex items-center gap-2 mb-5 pb-3 border-b border-gray-100">
          <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-purple-50 text-purple-600">
            <BookOpen className="w-4 h-4" />
          </span>
          Chọn lớp học
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Field label="Khoa" required error={errors.facultyId}>
            <SelectField id="auto-facultyId" value={facultyId} hasError={!!errors.facultyId}
              onChange={v => { setFacultyId(v); setMajorId(''); setClassId(''); }}
              placeholder="-- Chọn khoa --"
              options={[{ value: '', label: '-- Chọn khoa --' }, ...faculties.map(f => ({ value: f._id, label: f.name }))]} />
          </Field>

          <Field label="Ngành" required error={errors.majorId}>
            <SelectField id="auto-majorId" value={majorId} hasError={!!errors.majorId}
              disabled={!facultyId || loadingMajors}
              onChange={v => { setMajorId(v); setClassId(''); }}
              placeholder={loadingMajors ? 'Đang tải...' : '-- Chọn ngành --'}
              options={[{ value: '', label: loadingMajors ? 'Đang tải...' : '-- Chọn ngành --' },
                ...majors.map(m => ({ value: m._id, label: m.name }))]} />
          </Field>

          <Field label="Lớp" required error={errors.classId}>
            <SelectField id="auto-classId" value={classId} hasError={!!errors.classId}
              disabled={!majorId || loadingClasses}
              onChange={v => setClassId(v)}
              placeholder={loadingClasses ? 'Đang tải...' : '-- Chọn lớp --'}
              options={[{ value: '', label: loadingClasses ? 'Đang tải...' : '-- Chọn lớp --' },
                ...classes.map(c => ({ value: c._id, label: `${c.code} — ${c.name}` }))]} />
          </Field>

          <Field label="Năm nhập học">
            <input type="number" min={2000} max={2030} value={enrollmentYear}
              onChange={e => setEnrollmentYear(Number(e.target.value))}
              className={inputCls} />
          </Field>
        </div>
      </div>

      {/* Cấu hình tạo */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-sm font-semibold text-gray-900 flex items-center gap-2 mb-5 pb-3 border-b border-gray-100">
          <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-purple-50 text-purple-600">
            <Zap className="w-4 h-4" />
          </span>
          Cấu hình tạo tự động
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Field label="Số lượng sinh viên cần tạo" hint="Tối đa 500 sinh viên mỗi lần">
            <div className="flex items-center gap-3">
              <input type="range" min={1} max={200} value={count}
                onChange={e => setCount(Number(e.target.value))}
                className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-purple-600" />
              <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden bg-white flex-shrink-0">
                <input type="number" min={1} max={500} value={count}
                  onChange={e => setCount(Math.min(500, Math.max(1, Number(e.target.value))))}
                  className="w-16 px-2 py-2.5 text-center text-sm font-bold text-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-300" />
                <span className="px-2 py-2.5 bg-gray-50 text-sm text-gray-500 border-l border-gray-200 select-none">SV</span>
              </div>
            </div>
          </Field>

          <Field label={`Tỷ lệ sinh viên nguy cơ cao: ${highRiskRatio}%`}
            hint="Tỷ lệ sinh viên có GPA thấp, nợ học phí, cảnh báo học vụ">
            <div className="flex items-center gap-3">
              <input type="range" min={0} max={100} step={5} value={highRiskRatio}
                onChange={e => setHighRiskRatio(Number(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-red-500" />
              <span className="text-sm font-bold text-red-600 w-12 text-right">{highRiskRatio}%</span>
            </div>
          </Field>
        </div>
      </div>

      {/* Preview */}
      <div className="bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-100 rounded-xl p-5">
        <p className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
          <Users className="w-4 h-4 text-purple-600" />
          Xem trước kết quả tạo
        </p>
        <div className="grid grid-cols-3 gap-4 text-center">
          <div className="bg-white rounded-lg p-3 shadow-sm">
            <p className="text-2xl font-bold text-purple-700">{count}</p>
            <p className="text-xs text-gray-500 mt-0.5">Sinh viên được tạo</p>
          </div>
          <div className="bg-white rounded-lg p-3 shadow-sm">
            <p className="text-2xl font-bold text-green-600">{Math.round(count * (1 - highRiskRatio / 100))}</p>
            <p className="text-xs text-gray-500 mt-0.5">Học tốt</p>
          </div>
          <div className="bg-white rounded-lg p-3 shadow-sm">
            <p className="text-2xl font-bold text-red-500">{Math.round(count * highRiskRatio / 100)}</p>
            <p className="text-xs text-gray-500 mt-0.5">Nguy cơ cao</p>
          </div>
        </div>
        <p className="text-xs text-gray-500 mt-3">
          ✓ Tự động tạo {count} tài khoản sinh viên (mật khẩu mặc định: <strong>student123</strong>)
        </p>
      </div>

      <div className="flex items-center justify-end gap-3 pt-1 pb-8">
        <Link href="/students" className="px-5 py-2.5 border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 text-sm font-medium transition-colors">
          Hủy
        </Link>
        <button onClick={handleGenerate} disabled={submitting}
          className="flex items-center gap-2 px-6 py-2.5 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-60 disabled:cursor-not-allowed text-sm font-medium transition-colors shadow-sm">
          {submitting
            ? <><Loader2 className="w-4 h-4 animate-spin" /> Đang tạo {count} sinh viên...</>
            : <><Wand2 className="w-4 h-4" /> Tạo tự động {count} sinh viên</>}
        </button>
      </div>
    </div>
  );
}

/* ══════════════════ MAIN PAGE ══════════════════ */
export default function CreateStudentPage() {
  const [mode, setMode] = useState<'manual' | 'auto'>('manual');

  return (
    <div className="p-6 max-w-3xl mx-auto">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 mb-6 text-sm">
        <Link href="/students" className="flex items-center gap-1.5 text-gray-500 hover:text-gray-700 transition-colors">
          <ArrowLeft className="w-4 h-4" />Quản lý sinh viên
        </Link>
        <span className="text-gray-300">/</span>
        <span className="text-gray-900 font-medium">Thêm sinh viên</span>
      </div>

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Users className="w-6 h-6 text-blue-600" />
          Thêm sinh viên mới
        </h1>
        <p className="text-gray-500 mt-1 text-sm">Chọn phương thức thêm sinh viên — thủ công hoặc tự động</p>
      </div>

      {/* Mode selector */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        <button
          onClick={() => setMode('manual')}
          className={`flex items-center gap-3 p-4 rounded-xl border-2 text-left transition-all ${
            mode === 'manual'
              ? 'border-blue-500 bg-blue-50'
              : 'border-gray-200 bg-white hover:border-gray-300'
          }`}
        >
          <div className={`flex items-center justify-center w-10 h-10 rounded-lg ${
            mode === 'manual' ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-500'
          }`}>
            <ClipboardList className="w-5 h-5" />
          </div>
          <div>
            <p className={`font-semibold text-sm ${mode === 'manual' ? 'text-blue-700' : 'text-gray-700'}`}>
              Thêm thủ công
            </p>
            <p className="text-xs text-gray-500 mt-0.5">Nhập đầy đủ thông tin từng sinh viên</p>
          </div>
        </button>

        <button
          onClick={() => setMode('auto')}
          className={`flex items-center gap-3 p-4 rounded-xl border-2 text-left transition-all ${
            mode === 'auto'
              ? 'border-purple-500 bg-purple-50'
              : 'border-gray-200 bg-white hover:border-gray-300'
          }`}
        >
          <div className={`flex items-center justify-center w-10 h-10 rounded-lg ${
            mode === 'auto' ? 'bg-purple-500 text-white' : 'bg-gray-100 text-gray-500'
          }`}>
            <Wand2 className="w-5 h-5" />
          </div>
          <div>
            <p className={`font-semibold text-sm ${mode === 'auto' ? 'text-purple-700' : 'text-gray-700'}`}>
              Tạo tự động
            </p>
            <p className="text-xs text-gray-500 mt-0.5">Tự tạo nhiều sinh viên ngẫu nhiên</p>
          </div>
        </button>
      </div>

      {mode === 'manual' ? <ManualCreateForm /> : <AutoGenerateForm />}
    </div>
  );
}
