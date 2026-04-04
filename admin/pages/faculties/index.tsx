import React, { useState } from 'react';
import useSWR from 'swr';
import Link from 'next/link';
import {
  GraduationCap, Plus, Edit2, Trash2, ChevronRight, Loader2, BookMarked
} from 'lucide-react';
import { facultyService, Faculty, majorService, Major } from '@services/academic.service';
import { SelectField } from '@components/ui';

/* ─────────────────────────── Faculty Modal ─────────────────────────── */
function FacultyModal({
  faculty, onClose, onSave
}: {
  faculty?: Faculty | null;
  onClose: () => void;
  onSave: () => void;
}) {
  const [form, setForm] = useState({
    code: faculty?.code || '',
    name: faculty?.name || '',
    description: faculty?.description || ''
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (faculty) {
        await facultyService.update(faculty._id, form);
      } else {
        await facultyService.create(form);
      }
      onSave();
    } catch (err: any) {
      setError(err.message || 'Có lỗi xảy ra');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl w-full max-w-md p-6 shadow-xl">
        <h2 className="text-lg font-semibold text-gray-900 mb-5">
          {faculty ? 'Cập nhật khoa' : 'Thêm khoa mới'}
        </h2>
        {error && (
          <div className="mb-4 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Mã khoa <span className="text-red-500">*</span></label>
            <input
              required
              value={form.code}
              onChange={(e) => setForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
              placeholder="VD: CNTT"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tên khoa <span className="text-red-500">*</span></label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
              placeholder="VD: Công nghệ thông tin"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Mô tả</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              rows={3}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300 resize-none"
            />
          </div>
          <div className="flex gap-3 justify-end pt-1">
            <button type="button" onClick={onClose} className="px-4 py-2 text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 text-sm">
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 text-sm"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {saving ? 'Đang lưu...' : 'Lưu'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ─────────────────────────── Major Modal ─────────────────────────── */
function MajorModal({
  major, facultyId, onClose, onSave
}: {
  major?: Major | null;
  facultyId: string;
  onClose: () => void;
  onSave: () => void;
}) {
  const [form, setForm] = useState({
    code: major?.code || '',
    name: major?.name || '',
    durationYears: major?.durationYears ?? 4,
    facultyId: (major?.facultyId as any)?._id || (major?.facultyId as string) || facultyId
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (major) {
        await majorService.update(major._id, form);
      } else {
        await majorService.create(form);
      }
      onSave();
    } catch (err: any) {
      setError(err.message || 'Có lỗi xảy ra');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl w-full max-w-md p-6 shadow-xl">
        <h2 className="text-lg font-semibold text-gray-900 mb-5">
          {major ? 'Cập nhật ngành' : 'Thêm ngành mới'}
        </h2>
        {error && (
          <div className="mb-4 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Mã ngành <span className="text-red-500">*</span></label>
            <input
              required
              value={form.code}
              onChange={(e) => setForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
              placeholder="VD: CNPM, KTPM"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tên ngành <span className="text-red-500">*</span></label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
              placeholder="VD: Công nghệ phần mềm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Thời gian đào tạo (năm) <span className="text-red-500">*</span></label>
            <SelectField
              value={String(form.durationYears)}
              onChange={(v) => setForm((p) => ({ ...p, durationYears: Number(v) }))}
              options={[2, 3, 4, 5, 6].map(y => ({ value: String(y), label: `${y} năm` }))}
            />
          </div>
          <div className="flex gap-3 justify-end pt-1">
            <button type="button" onClick={onClose} className="px-4 py-2 text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 text-sm">
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 text-sm"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {saving ? 'Đang lưu...' : 'Lưu ngành'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ─────────────────────────── Major List Row ─────────────────────────── */
function MajorRow({
  major, onEdit, onDelete
}: {
  major: Major;
  onEdit: (m: Major) => void;
  onDelete: (m: Major) => void;
}) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-3 flex items-start justify-between gap-2 group">
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="font-mono text-xs text-green-700 bg-green-50 px-1.5 py-0.5 rounded">{major.code}</span>
          <span className="text-xs text-gray-400">{major.durationYears} năm</span>
        </div>
        <div className="text-sm font-medium text-gray-800 mt-1 truncate">{major.name}</div>
      </div>
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
        <button
          onClick={() => onEdit(major)}
          className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
          title="Sửa ngành"
        >
          <Edit2 className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => onDelete(major)}
          className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          title="Xóa ngành"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

/* ─────────────────────────── Main Page ─────────────────────────── */
type ModalState =
  | { type: 'faculty'; faculty: Faculty | null }
  | { type: 'major'; major: Major | null; facultyId: string }
  | null;

export default function FacultiesPage() {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalState>(null);

  const { data, mutate: mutateFaculties } = useSWR('faculties-all', () =>
    facultyService.list({ limit: 200 })
  );

  const { data: majorsData, mutate: mutateMajors } = useSWR(
    expandedId ? `majors-of-${expandedId}` : null,
    () => majorService.list({ facultyId: expandedId, limit: 200 })
  );

  const faculties: Faculty[] = data?.data || [];
  const majorList: Major[] = majorsData?.data || [];

  const handleToggle = (id: string) => {
    setExpandedId(prev => (prev === id ? null : id));
  };

  /* Faculty actions */
  const handleFacultySaved = () => { setModal(null); mutateFaculties(); };
  const handleFacultyDelete = async (f: Faculty) => {
    if (!confirm(`Vô hiệu hóa khoa "${f.name}"?`)) return;
    await facultyService.remove(f._id);
    mutateFaculties();
  };

  /* Major actions */
  const handleMajorSaved = () => { setModal(null); mutateMajors(); };
  const handleMajorDelete = async (m: Major) => {
    if (!confirm(`Xóa ngành "${m.name}"?`)) return;
    try {
      await majorService.remove(m._id);
      mutateMajors();
    } catch (err: any) {
      alert(err.message || 'Không thể xóa ngành này');
    }
  };

  return (
    <div className="p-4 sm:p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900 flex items-center gap-2">
            <GraduationCap className="w-7 h-7 text-blue-600" />
            Quản lý Khoa &amp; Ngành
          </h1>
          <p className="text-gray-500 mt-1">{faculties.length} khoa đang hoạt động</p>
        </div>
        <Link
          href="/faculties/create"
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2.5 rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Thêm khoa
        </Link>
      </div>

      {/* Faculty list */}
      <div className="space-y-3">
        {faculties.map((faculty) => {
          const isExpanded = expandedId === faculty._id;

          return (
            <div key={faculty._id} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              {/* Faculty row */}
              <div className="flex items-center justify-between px-5 py-4">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    onClick={() => handleToggle(faculty._id)}
                    className="text-gray-400 hover:text-gray-600 flex-shrink-0"
                  >
                    <ChevronRight
                      className={`w-4 h-4 transition-transform duration-200 ${isExpanded ? 'rotate-90' : ''}`}
                    />
                  </button>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-sm bg-blue-100 text-blue-700 px-2 py-0.5 rounded">
                        {faculty.code}
                      </span>
                      <h3 className="font-semibold text-gray-900">{faculty.name}</h3>
                    </div>
                    {faculty.description && (
                      <p className="text-sm text-gray-500 mt-0.5 truncate">{faculty.description}</p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  <button
                    onClick={() => setModal({ type: 'faculty', faculty })}
                    className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    title="Sửa khoa"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleFacultyDelete(faculty)}
                    className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title="Xóa khoa"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Expanded: majors */}
              {isExpanded && (
                <div className="border-t border-gray-100 bg-gray-50 px-5 py-4">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide flex items-center gap-1.5">
                      <BookMarked className="w-3.5 h-3.5" />
                      Các ngành đào tạo
                    </p>
                    <button
                      onClick={() => setModal({ type: 'major', major: null, facultyId: faculty._id })}
                      className="flex items-center gap-1.5 text-xs font-medium text-green-700 bg-green-50 border border-green-200 px-3 py-1.5 rounded-lg hover:bg-green-100 transition-colors"
                    >
                      <Plus className="w-3 h-3" />
                      Thêm ngành
                    </button>
                  </div>

                  {!majorsData && (
                    <div className="flex items-center gap-2 text-sm text-gray-400 py-2">
                      <Loader2 className="w-4 h-4 animate-spin" /> Đang tải...
                    </div>
                  )}

                  {majorsData && majorList.length === 0 && (
                    <div className="text-center py-6 text-gray-400 text-sm border-2 border-dashed border-gray-200 rounded-lg">
                      Chưa có ngành nào.{' '}
                      <button
                        onClick={() => setModal({ type: 'major', major: null, facultyId: faculty._id })}
                        className="text-green-600 hover:underline font-medium"
                      >
                        Thêm ngành đầu tiên
                      </button>
                    </div>
                  )}

                  {majorList.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                      {majorList.map((m) => (
                        <MajorRow
                          key={m._id}
                          major={m}
                          onEdit={(major) => setModal({ type: 'major', major, facultyId: faculty._id })}
                          onDelete={handleMajorDelete}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {faculties.length === 0 && (
          <div className="text-center py-16 text-gray-400">
            <GraduationCap className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>Chưa có khoa nào. Nhấn <strong>Thêm khoa</strong> để bắt đầu.</p>
          </div>
        )}
      </div>

      {/* Modals */}
      {modal?.type === 'faculty' && (
        <FacultyModal
          faculty={modal.faculty}
          onClose={() => setModal(null)}
          onSave={handleFacultySaved}
        />
      )}

      {modal?.type === 'major' && (
        <MajorModal
          major={modal.major}
          facultyId={modal.facultyId}
          onClose={() => setModal(null)}
          onSave={handleMajorSaved}
        />
      )}
    </div>
  );
}
