import React, { useState, useCallback, useRef } from 'react';
import useSWR from 'swr';
import Link from 'next/link';
import {
  Users, Search, Plus, AlertTriangle,
  ChevronLeft, ChevronRight, Eye, Edit, TrendingDown,
  Download, Upload, X, CheckCircle2, Loader2, FileText
} from 'lucide-react';
import { studentService, Student, StudentQuery } from '@services/student.service';
import { useDebounce } from '@hooks/useDebounce';
import { SelectField } from '@components/ui';
import { toast } from '@lib/toast';

/* ── constants ─────────────────────────────────────────────────── */
const STATUS_LABELS: Record<string, string> = {
  studying: 'Đang học', graduated: 'Tốt nghiệp', dropped_out: 'Bỏ học',
  suspended: 'Đình chỉ', transferred: 'Chuyển trường', deferred: 'Bảo lưu'
};
const STATUS_COLORS: Record<string, string> = {
  studying: 'bg-blue-100 text-blue-800', graduated: 'bg-green-100 text-green-800',
  dropped_out: 'bg-red-100 text-red-800', suspended: 'bg-gray-100 text-gray-800',
  transferred: 'bg-purple-100 text-purple-800', deferred: 'bg-yellow-100 text-yellow-800'
};
const GENDER_LABELS: Record<string, string> = { male: 'Nam', female: 'Nữ', other: 'Khác' };
const RESIDENCE_LABELS: Record<string, string> = { urban: 'Thành thị', rural: 'Nông thôn', remote: 'Vùng sâu' };

function getWarningColor(count: number) {
  if (count >= 3) return 'text-red-600 font-bold';
  if (count >= 2) return 'text-orange-600 font-semibold';
  if (count >= 1) return 'text-yellow-600';
  return 'text-gray-500';
}

/* ── CSV helpers ───────────────────────────────────────────────── */
const CSV_HEADERS = [
  'Mã sinh viên', 'Họ và tên', 'Giới tính', 'Ngày sinh', 'Điện thoại', 'Email',
  'Lớp', 'Ngành', 'Khoa', 'Năm nhập học',
  'GPA', 'GPA HK1', 'GPA HK2',
  'Tín chỉ tích lũy', 'Tín chỉ yêu cầu',
  'Môn không qua', 'Môn học lại', 'Buổi vắng',
  'Cảnh báo học vụ', 'Học bổng', 'Nợ học phí', 'Số tiền nợ HP',
  'SV chính sách', 'Hộ nghèo', 'Khu vực',
  'Trạng thái', 'Ngày bỏ học', 'Lý do bỏ học'
];

function escapeCSV(val: any): string {
  if (val === null || val === undefined) return '';
  const s = String(val);
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function formatDate(d?: string) {
  if (!d) return '';
  try { return new Date(d).toLocaleDateString('vi-VN'); } catch { return d; }
}

function studentToCSVRow(s: Student): string[] {
  return [
    s.studentCode,
    s.fullName,
    GENDER_LABELS[s.gender] ?? s.gender,
    formatDate(s.dateOfBirth),
    s.phone ?? '',
    s.email ?? '',
    typeof s.classId === 'object' ? s.classId.name : s.classId,
    typeof s.majorId === 'object' ? s.majorId.name : s.majorId,
    typeof s.facultyId === 'object' ? s.facultyId.name : s.facultyId,
    String(s.enrollmentYear),
    s.gpa?.toFixed(2) ?? '',
    s.gpaSemester1?.toFixed(2) ?? '',
    s.gpaSemester2?.toFixed(2) ?? '',
    String(s.totalCreditsEarned ?? ''),
    String(s.totalCreditsRequired ?? ''),
    String(s.failedSubjects ?? 0),
    String(s.retakeSubjects ?? 0),
    String(s.absentSessions ?? 0),
    String(s.warningCount),
    s.hasScholarship ? 'Có' : 'Không',
    s.tuitionDebt ? 'Có' : 'Không',
    s.tuitionDebtAmount ? String(s.tuitionDebtAmount) : '0',
    s.isPolicyStudent ? 'Có' : 'Không',
    s.isInPovertyHousehold ? 'Có' : 'Không',
    RESIDENCE_LABELS[s.residenceType] ?? s.residenceType,
    STATUS_LABELS[s.status] ?? s.status,
    formatDate(s.dropoutDate),
    s.dropoutReason ?? '',
  ];
}

function buildCSV(students: Student[]): string {
  const lines = [
    CSV_HEADERS.map(escapeCSV).join(','),
    ...students.map(s => studentToCSVRow(s).map(escapeCSV).join(','))
  ];
  return '\uFEFF' + lines.join('\r\n'); // BOM for Excel UTF-8
}

function downloadBlob(content: string, filename: string) {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

/* ── parseCSV for import ───────────────────────────────────────── */
function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let cur = ''; let inQ = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') { if (inQ && line[i + 1] === '"') { cur += '"'; i++; } else inQ = !inQ; }
    else if (c === ',' && !inQ) { result.push(cur); cur = ''; }
    else cur += c;
  }
  result.push(cur);
  return result;
}

interface ImportRow {
  studentCode: string; fullName: string; gender: string; dateOfBirth: string; phone: string; email: string;
  className: string; majorName: string; facultyName: string; enrollmentYear: string;
  gpa: string; gpaSemester1: string; gpaSemester2: string;
  totalCreditsEarned: string; totalCreditsRequired: string;
  failedSubjects: string; retakeSubjects: string; absentSessions: string;
  warningCount: string; hasScholarship: string; tuitionDebt: string; tuitionDebtAmount: string;
  isPolicyStudent: string; isInPovertyHousehold: string; residenceType: string;
  status: string; dropoutDate: string; dropoutReason: string;
}

function csvRowToImport(values: string[]): ImportRow {
  return {
    studentCode: values[0] ?? '', fullName: values[1] ?? '', gender: values[2] ?? '',
    dateOfBirth: values[3] ?? '', phone: values[4] ?? '', email: values[5] ?? '',
    className: values[6] ?? '', majorName: values[7] ?? '', facultyName: values[8] ?? '',
    enrollmentYear: values[9] ?? '', gpa: values[10] ?? '', gpaSemester1: values[11] ?? '',
    gpaSemester2: values[12] ?? '', totalCreditsEarned: values[13] ?? '',
    totalCreditsRequired: values[14] ?? '', failedSubjects: values[15] ?? '',
    retakeSubjects: values[16] ?? '', absentSessions: values[17] ?? '',
    warningCount: values[18] ?? '', hasScholarship: values[19] ?? '',
    tuitionDebt: values[20] ?? '', tuitionDebtAmount: values[21] ?? '',
    isPolicyStudent: values[22] ?? '', isInPovertyHousehold: values[23] ?? '',
    residenceType: values[24] ?? '', status: values[25] ?? '',
    dropoutDate: values[26] ?? '', dropoutReason: values[27] ?? '',
  };
}

/* ── Import Modal ──────────────────────────────────────────────── */
function ImportModal({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<ImportRow[]>([]);
  const [fileName, setFileName] = useState('');
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<{ success: number; failed: number; errors: string[] } | null>(null);

  const handleFile = (file: File) => {
    setFileName(file.name);
    setResult(null);
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = (e.target?.result as string).replace(/^\uFEFF/, '');
      const lines = text.split(/\r?\n/).filter(l => l.trim());
      const rows = lines.slice(1).map(l => csvRowToImport(parseCSVLine(l)));
      setPreview(rows.slice(0, 5)); // preview 5 rows
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleImport = async () => {
    const file = fileRef.current?.files?.[0];
    if (!file) return;
    setImporting(true);
    try {
      const text = await file.text();
      const clean = text.replace(/^\uFEFF/, '');
      const lines = clean.split(/\r?\n/).filter(l => l.trim());
      const rows = lines.slice(1).map(l => csvRowToImport(parseCSVLine(l)));

      const res = await studentService.importCSV(rows);
      setResult(res);
      if (res.success > 0) onDone();
    } catch (err: any) {
      toast.error(err?.message || 'Import thất bại');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-green-50 text-green-600">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900">Import sinh viên từ CSV</h2>
              <p className="text-xs text-gray-400">Tải lên file CSV theo đúng định dạng</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-gray-100 text-gray-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {/* Upload zone */}
          <div
            className="border-2 border-dashed border-gray-200 rounded-xl p-8 text-center cursor-pointer hover:border-blue-400 hover:bg-blue-50/30 transition-colors"
            onClick={() => fileRef.current?.click()}
            onDragOver={e => e.preventDefault()}
            onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) handleFile(f); }}
          >
            <input ref={fileRef} type="file" accept=".csv" className="hidden"
              onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
            <FileText className="w-10 h-10 text-gray-300 mx-auto mb-3" />
            {fileName ? (
              <div>
                <p className="font-semibold text-blue-600 text-sm">{fileName}</p>
                <p className="text-xs text-gray-400 mt-1">Nhấn để chọn file khác</p>
              </div>
            ) : (
              <div>
                <p className="font-medium text-gray-700 text-sm">Kéo thả hoặc nhấn để chọn file CSV</p>
                <p className="text-xs text-gray-400 mt-1">Chỉ chấp nhận file .csv</p>
              </div>
            )}
          </div>

          {/* Template download hint */}
          <div className="flex items-center gap-2 text-xs text-gray-500 bg-gray-50 rounded-lg px-4 py-3">
            <FileText className="w-4 h-4 flex-shrink-0" />
            File CSV phải có header đúng thứ tự. Sử dụng tính năng <strong>Export</strong> để tải file mẫu.
          </div>

          {/* Preview */}
          {preview.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                Xem trước ({preview.length} dòng đầu)
              </p>
              <div className="overflow-x-auto rounded-lg border border-gray-200">
                <table className="text-xs w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      {['Mã SV', 'Họ tên', 'GPA', 'Trạng thái', 'Cảnh báo'].map(h => (
                        <th key={h} className="px-3 py-2 text-left text-gray-500 font-medium whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {preview.map((r, i) => (
                      <tr key={i} className="border-t border-gray-100">
                        <td className="px-3 py-2 font-mono">{r.studentCode}</td>
                        <td className="px-3 py-2">{r.fullName}</td>
                        <td className="px-3 py-2">{r.gpa}</td>
                        <td className="px-3 py-2">{r.status}</td>
                        <td className="px-3 py-2">{r.warningCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Result */}
          {result && (
            <div className={`rounded-xl border p-4 ${result.success > 0 ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle2 className="w-5 h-5 text-green-600" />
                <span className="font-semibold text-sm text-green-800">
                  Thành công: {result.success} · Lỗi: {result.failed}
                </span>
              </div>
              {result.errors?.slice(0, 5).map((e, i) => (
                <p key={i} className="text-xs text-red-600 mt-1">{e}</p>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-100">
          <button onClick={onClose} className="px-4 py-2 text-sm border border-gray-200 rounded-lg hover:bg-gray-50">
            Hủy
          </button>
          <button onClick={handleImport} disabled={!fileName || importing}
            className="flex items-center gap-2 px-5 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors">
            {importing ? <><Loader2 className="w-4 h-4 animate-spin" />Đang import...</> : <><Upload className="w-4 h-4" />Bắt đầu import</>}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ════════════════════════ PAGE ═══════════════════════════════════ */
export default function StudentsPage() {
  const [query, setQuery] = useState<StudentQuery>({ page: 1, limit: 20 });
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [warningFilter, setWarningFilter] = useState('');
  const debouncedKeyword = useDebounce(keyword, 400);

  const [showImport, setShowImport] = useState(false);
  const [exporting, setExporting] = useState(false);

  const fetchKey = JSON.stringify({ ...query, keyword: debouncedKeyword });
  const { data, error, isLoading, mutate } = useSWR(
    fetchKey,
    () => studentService.list({ ...query, keyword: debouncedKeyword }),
    { keepPreviousData: true }
  );

  const handleFilter = useCallback((key: keyof StudentQuery, value: any) => {
    setQuery((prev) => ({ ...prev, [key]: value || undefined, page: 1 }));
  }, []);

  const students = data?.data || [];
  const total = data?.total || 0;
  const totalPages = data?.totalPages || 1;

  /* ── Export: fetch ALL students matching current filter ── */
  const handleExport = async () => {
    setExporting(true);
    try {
      const all = await studentService.list({ ...query, keyword: debouncedKeyword, page: 1, limit: 10000 });
      const csv = buildCSV(all.data);
      const date = new Date().toISOString().slice(0, 10);
      downloadBlob(csv, `sinh-vien-${date}.csv`);
      toast.success(`Đã xuất ${all.data.length} sinh viên`);
    } catch {
      toast.error('Xuất file thất bại');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="p-4 sm:p-6">
      {/* Import Modal */}
      {showImport && (
        <ImportModal
          onClose={() => setShowImport(false)}
          onDone={() => { setShowImport(false); mutate(); }}
        />
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Users className="w-7 h-7 text-blue-600" />
            Quản lý Sinh viên
          </h1>
          <p className="text-gray-500 mt-1">
            Tổng: <span className="font-semibold text-gray-900">{total.toLocaleString()}</span> sinh viên
          </p>
        </div>
        <div className="flex items-center flex-wrap gap-2">
          {/* Export */}
          <button onClick={handleExport} disabled={exporting || isLoading}
            className="flex items-center gap-2 px-3 sm:px-4 py-2 border border-gray-200 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 hover:border-gray-300 disabled:opacity-50 transition-colors">
            {exporting
              ? <><Loader2 className="w-4 h-4 animate-spin" /><span className="hidden sm:inline">Đang xuất...</span></>
              : <><Download className="w-4 h-4" /><span className="hidden sm:inline">Xuất CSV</span></>
            }
          </button>
          {/* Import */}
          <button onClick={() => setShowImport(true)}
            className="flex items-center gap-2 px-3 sm:px-4 py-2 border border-gray-200 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 hover:border-gray-300 transition-colors">
            <Upload className="w-4 h-4" /><span className="hidden sm:inline">Import CSV</span>
          </button>
          {/* Create */}
          <Link href="/students/create"
            className="flex items-center gap-2 bg-blue-600 text-white px-3 sm:px-4 py-2 rounded-lg hover:bg-blue-700 text-sm font-medium transition-colors">
            <Plus className="w-4 h-4" /><span className="hidden xs:inline sm:inline">Thêm sinh viên</span>
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative sm:col-span-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input type="text" placeholder="Tìm kiếm theo tên, mã SV, email..."
              value={keyword} onChange={(e) => setKeyword(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" />
          </div>
          <SelectField value={statusFilter}
            onChange={(v) => { setStatusFilter(v); handleFilter('status', v); }}
            placeholder="Tất cả trạng thái"
            options={[
              { value: '', label: 'Tất cả trạng thái' },
              ...Object.entries(STATUS_LABELS).map(([val, label]) => ({ value: val, label }))
            ]} />
          <SelectField value={warningFilter}
            onChange={(v) => { setWarningFilter(v); handleFilter('minWarningCount', v ? Number(v) : undefined); }}
            placeholder="Mọi cảnh báo"
            options={[
              { value: '', label: 'Mọi cảnh báo' },
              { value: '1', label: '≥ 1 cảnh báo' },
              { value: '2', label: '≥ 2 cảnh báo' },
              { value: '3', label: '3 cảnh báo (nguy hiểm)' },
            ]} />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
          </div>
        )}
        {!isLoading && error && (
          <div className="flex items-center justify-center py-12 text-red-500">
            <AlertTriangle className="w-5 h-5 mr-2" />Không tải được dữ liệu.
          </div>
        )}
        {!isLoading && !error && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left px-4 py-3 text-gray-600 font-medium">Mã SV / Họ tên</th>
                  <th className="text-left px-4 py-3 text-gray-600 font-medium">Lớp / Ngành</th>
                  <th className="text-center px-4 py-3 text-gray-600 font-medium">GPA</th>
                  <th className="text-center px-4 py-3 text-gray-600 font-medium">Cảnh báo</th>
                  <th className="text-center px-4 py-3 text-gray-600 font-medium">Nợ HP</th>
                  <th className="text-center px-4 py-3 text-gray-600 font-medium">Trạng thái</th>
                  <th className="text-right px-4 py-3 text-gray-600 font-medium">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {students.length === 0 && (
                  <tr><td colSpan={7} className="text-center py-12 text-gray-400">Không tìm thấy sinh viên nào</td></tr>
                )}
                {students.map((s) => (
                  <tr key={s._id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="font-medium text-gray-900">{s.fullName}</div>
                      <div className="text-xs text-gray-500 font-mono">{s.studentCode}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-gray-700">{typeof s.classId === 'object' ? s.classId.name : s.classId}</div>
                      <div className="text-xs text-gray-500">{typeof s.majorId === 'object' ? s.majorId.name : ''}</div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`font-semibold ${s.gpa < 1.5 ? 'text-red-600' : s.gpa < 2.0 ? 'text-orange-600' : 'text-green-700'}`}>
                        {s.gpa.toFixed(2)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`font-medium ${getWarningColor(s.warningCount)}`}>
                        {s.warningCount > 0 && <AlertTriangle className="w-3 h-3 inline mr-1" />}
                        {s.warningCount}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      {s.tuitionDebt
                        ? <span className="text-red-500 font-medium text-xs">Có nợ</span>
                        : <span className="text-green-500 text-xs">Ổn</span>}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[s.status]}`}>
                        {STATUS_LABELS[s.status]}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <Link href={`/students/${s._id}`}
                          className="p-1.5 rounded-lg text-gray-500 hover:text-blue-600 hover:bg-blue-50 transition-colors" title="Xem chi tiết">
                          <Eye className="w-4 h-4" />
                        </Link>
                        <Link href={`/students/${s._id}/edit`}
                          className="p-1.5 rounded-lg text-gray-500 hover:text-green-600 hover:bg-green-50 transition-colors" title="Chỉnh sửa">
                          <Edit className="w-4 h-4" />
                        </Link>
                        <Link href={`/prediction/${s._id}`}
                          className="p-1.5 rounded-lg text-gray-500 hover:text-purple-600 hover:bg-purple-50 transition-colors" title="Dự báo nguy cơ">
                          <TrendingDown className="w-4 h-4" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200">
            <p className="text-sm text-gray-500">Trang {query.page} / {totalPages} ({total} sinh viên)</p>
            <div className="flex items-center gap-2">
              <button disabled={(query.page || 1) <= 1}
                onClick={() => setQuery(p => ({ ...p, page: (p.page || 1) - 1 }))}
                className="p-2 rounded-lg border border-gray-200 disabled:opacity-50 hover:bg-gray-50">
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button disabled={(query.page || 1) >= totalPages}
                onClick={() => setQuery(p => ({ ...p, page: (p.page || 1) + 1 }))}
                className="p-2 rounded-lg border border-gray-200 disabled:opacity-50 hover:bg-gray-50">
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
