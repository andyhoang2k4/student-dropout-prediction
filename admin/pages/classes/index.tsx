import React, { useState } from 'react';
import useSWR from 'swr';
import Link from 'next/link';
import {
  School, Plus, Edit2, Trash2, Search, ChevronLeft,
  ChevronRight, Users
} from 'lucide-react';
import { classService, ClassRoom, majorService, facultyService } from '@services/academic.service';
import { SelectField } from '@components/ui';

const STATUS_LABELS: Record<string, string> = {
  active: 'Đang học',
  graduated: 'Tốt nghiệp',
  inactive: 'Ngừng hoạt động'
};

const STATUS_COLORS: Record<string, string> = {
  active: 'bg-green-100 text-green-800',
  graduated: 'bg-blue-100 text-blue-800',
  inactive: 'bg-gray-100 text-gray-600'
};

function ClassModal({
  classRoom,
  onClose,
  onSave
}: {
  classRoom?: ClassRoom | null;
  onClose: () => void;
  onSave: () => void;
}) {
  const { data: faculties } = useSWR('faculties-select', () =>
    facultyService.list({ status: 'active', limit: 100 })
  );
  const [selectedFacultyId, setSelectedFacultyId] = useState(
    typeof classRoom?.facultyId === 'object' ? (classRoom.facultyId as any)._id : classRoom?.facultyId || ''
  );
  const { data: majors } = useSWR(
    selectedFacultyId ? `majors-${selectedFacultyId}` : null,
    () => majorService.list({ facultyId: selectedFacultyId, limit: 100 })
  );

  const [form, setForm] = useState({
    code: classRoom?.code || '',
    name: classRoom?.name || '',
    majorId: typeof classRoom?.majorId === 'object' ? (classRoom.majorId as any)._id : classRoom?.majorId || '',
    facultyId: selectedFacultyId,
    academicYear: classRoom?.academicYear || `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`,
    startYear: classRoom?.startYear || new Date().getFullYear(),
    status: classRoom?.status || 'active'
  });
  const [saving, setSaving] = useState(false);

  const set = (key: string, val: any) => setForm((p) => ({ ...p, [key]: val }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (classRoom) {
        await classService.update(classRoom._id, form);
      } else {
        await classService.create(form);
      }
      onSave();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl w-full max-w-lg mx-4 p-6 max-h-[90vh] overflow-y-auto">
        <h2 className="text-lg font-semibold mb-4">{classRoom ? 'Cập nhật Lớp' : 'Thêm Lớp Mới'}</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Mã lớp *</label>
              <input required value={form.code} onChange={(e) => set('code', e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-300 focus:outline-none"
                placeholder="VD: CNTT01K22" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tên lớp *</label>
              <input required value={form.name} onChange={(e) => set('name', e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-300 focus:outline-none"
                placeholder="VD: Lớp CNTT K22A" />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Khoa *</label>
            <SelectField
              value={selectedFacultyId}
              onChange={(v) => { setSelectedFacultyId(v); set('facultyId', v); set('majorId', ''); }}
              placeholder="-- Chọn khoa --"
              options={[
                { value: '', label: '-- Chọn khoa --' },
                ...(faculties?.data?.map((f: any) => ({ value: f._id, label: f.name })) ?? [])
              ]}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Ngành *</label>
            <SelectField
              value={form.majorId}
              onChange={(v) => set('majorId', v)}
              placeholder="-- Chọn ngành --"
              disabled={!selectedFacultyId}
              options={[
                { value: '', label: '-- Chọn ngành --' },
                ...(majors?.data?.map((m: any) => ({ value: m._id, label: m.name })) ?? [])
              ]}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Năm học</label>
              <input value={form.academicYear} onChange={(e) => set('academicYear', e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-300 focus:outline-none"
                placeholder="VD: 2022-2023" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Năm nhập học</label>
              <input type="number" value={form.startYear} onChange={(e) => set('startYear', Number(e.target.value))}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-300 focus:outline-none" />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Trạng thái</label>
            <SelectField
              value={form.status}
              onChange={(v) => set('status', v)}
              options={[
                { value: 'active', label: 'Đang học' },
                { value: 'graduated', label: 'Tốt nghiệp' },
                { value: 'inactive', label: 'Ngừng hoạt động' },
              ]}
            />
          </div>

          <div className="flex gap-3 justify-end pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50">
              Hủy
            </button>
            <button type="submit" disabled={saving}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50">
              {saving ? 'Đang lưu...' : 'Lưu'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function ClassesPage() {
  const [page, setPage] = useState(1);
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [editingClass, setEditingClass] = useState<ClassRoom | null>(null);
  const [showModal, setShowModal] = useState(false);

  const { data, mutate } = useSWR(
    `classes-${page}-${keyword}-${statusFilter}`,
    () => classService.list({ page, limit: 20, keyword, status: statusFilter || undefined })
  );

  const classes: ClassRoom[] = data?.data || [];
  const total = data?.total || 0;
  const totalPages = data?.totalPages || 1;

  const openEdit = (c: ClassRoom) => { setEditingClass(c); setShowModal(true); };
  const handleSaved = () => { setShowModal(false); mutate(); };

  const handleDelete = async (id: string) => {
    if (!confirm('Vô hiệu hóa lớp này?')) return;
    await classService.remove(id);
    mutate();
  };

  return (
    <div className="p-4 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900 flex items-center gap-2">
            <School className="w-7 h-7 text-blue-600" />
            Quản lý Lớp Học
          </h1>
          <p className="text-gray-500 mt-1">
            Tổng: <span className="font-semibold text-gray-900">{total.toLocaleString()}</span> lớp
          </p>
        </div>
        <Link
          href="/classes/create"
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2.5 rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium shadow-sm"
        >
          <Plus className="w-4 h-4" /> Thêm lớp
        </Link>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative md:col-span-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input type="text" placeholder="Tìm kiếm theo tên, mã lớp..."
              value={keyword} onChange={(e) => { setKeyword(e.target.value); setPage(1); }}
              className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" />
          </div>
          <SelectField
            value={statusFilter}
            onChange={(v) => { setStatusFilter(v); setPage(1); }}
            placeholder="Tất cả trạng thái"
            options={[
              { value: '', label: 'Tất cả trạng thái' },
              ...Object.entries(STATUS_LABELS).map(([val, label]) => ({ value: val, label }))
            ]}
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-4 py-3 text-gray-600 font-medium">Mã / Tên lớp</th>
                <th className="text-left px-4 py-3 text-gray-600 font-medium">Ngành</th>
                <th className="text-left px-4 py-3 text-gray-600 font-medium">Năm học</th>
                <th className="text-center px-4 py-3 text-gray-600 font-medium">SV</th>
                <th className="text-center px-4 py-3 text-gray-600 font-medium">Trạng thái</th>
                <th className="text-right px-4 py-3 text-gray-600 font-medium">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {classes.length === 0 && (
                <tr><td colSpan={6} className="text-center py-12 text-gray-400">Không tìm thấy lớp nào</td></tr>
              )}
              {classes.map((c) => (
                <tr key={c._id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3">
                    <div className="font-medium text-gray-900">{c.name}</div>
                    <div className="text-xs text-gray-500 font-mono">{c.code}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-gray-700 text-sm">
                      {typeof c.majorId === 'object' ? (c.majorId as any).name : '—'}
                    </div>
                    <div className="text-xs text-gray-400">
                      {typeof c.facultyId === 'object' ? (c.facultyId as any).name : ''}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{c.academicYear || c.startYear}</td>
                  <td className="px-4 py-3 text-center">
                    <span className="flex items-center justify-center gap-1 text-gray-600">
                      <Users className="w-3 h-3" />{c.totalStudents || 0}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[c.status]}`}>
                      {STATUS_LABELS[c.status]}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <Link href={`/students?classId=${c._id}`}
                        className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Xem sinh viên">
                        <Users className="w-4 h-4" />
                      </Link>
                      <button onClick={() => openEdit(c)}
                        className="p-1.5 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors">
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleDelete(c._id)}
                        className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200">
            <p className="text-sm text-gray-500">Trang {page} / {totalPages} ({total} lớp)</p>
            <div className="flex items-center gap-2">
              <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)}
                className="p-2 rounded-lg border border-gray-200 disabled:opacity-50 hover:bg-gray-50">
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}
                className="p-2 rounded-lg border border-gray-200 disabled:opacity-50 hover:bg-gray-50">
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {showModal && <ClassModal classRoom={editingClass} onClose={() => setShowModal(false)} onSave={handleSaved} />}
    </div>
  );
}
