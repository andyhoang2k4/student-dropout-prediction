import React, { useState } from 'react';
import useSWR from 'swr';
import { useRouter } from 'next/router';
import Link from 'next/link';
import {
  ArrowLeft, Edit, TrendingDown, Brain, BookOpen,
  Phone, Mail, MapPin, Calendar, GraduationCap,
  CreditCard, Award, AlertTriangle, Home, Users, BarChart3
} from 'lucide-react';
import { studentService, Student } from '@services/student.service';
import { predictionService } from '@services/prediction.service';
import { apiRequest } from '@services/api-request';

const STATUS_LABELS: Record<string, string> = {
  studying: 'Đang học', graduated: 'Tốt nghiệp', dropped_out: 'Bỏ học',
  suspended: 'Đình chỉ', transferred: 'Chuyển trường', deferred: 'Bảo lưu'
};
const STATUS_COLORS: Record<string, string> = {
  studying: 'bg-blue-100 text-blue-800', graduated: 'bg-green-100 text-green-800',
  dropped_out: 'bg-red-100 text-red-800', suspended: 'bg-gray-100 text-gray-700',
  transferred: 'bg-purple-100 text-purple-800', deferred: 'bg-yellow-100 text-yellow-800'
};
const RISK_COLORS: Record<string, string> = {
  low: 'text-green-600', medium: 'text-yellow-600', high: 'text-orange-600', critical: 'text-red-600'
};
const RISK_LABELS: Record<string, string> = {
  low: 'Thấp', medium: 'Trung bình', high: 'Cao', critical: 'Nghiêm trọng'
};

function InfoRow({ label, value, className = '' }: { label: string; value: React.ReactNode; className?: string }) {
  return (
    <div className="flex items-start py-2 border-b border-gray-100 last:border-0">
      <dt className="w-48 text-sm text-gray-500 flex-shrink-0">{label}</dt>
      <dd className={`text-sm text-gray-900 flex-1 ${className}`}>{value ?? '—'}</dd>
    </div>
  );
}

export default function StudentDetailPage() {
  const router = useRouter();
  const id = router.query.id as string;

  const { data: student, isLoading } = useSWR<Student>(
    id ? `student-${id}` : null,
    () => studentService.getById(id)
  );

  const { data: latestPred } = useSWR(
    id ? `pred-latest-${id}` : null,
    () => predictionService.getLatest(id)
  );

  const { data: academicRecords } = useSWR(
    id ? `academic-records-${id}` : null,
    (): Promise<any[]> => apiRequest.get(`/academic-records/student/${id}`)
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (!student) {
    return (
      <div className="p-6 text-center text-gray-500">
        Không tìm thấy sinh viên.
        <Link href="/students" className="ml-2 text-blue-600 hover:underline">Quay lại</Link>
      </div>
    );
  }

  const className = typeof student.classId === 'object' ? (student.classId as any).name : student.classId;
  const majorName = typeof student.majorId === 'object' ? (student.majorId as any).name : student.majorId;
  const facultyName = typeof student.facultyId === 'object' ? (student.facultyId as any).name : student.facultyId;

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <Link href="/students" className="flex items-center gap-2 text-gray-500 hover:text-gray-700">
          <ArrowLeft className="w-4 h-4" />
          Danh sách sinh viên
        </Link>
        <div className="flex gap-2">
          <Link href={`/students/${id}/edit`}
            className="flex items-center gap-2 border border-gray-200 text-gray-700 px-3 py-2 rounded-lg hover:bg-gray-50 text-sm">
            <Edit className="w-4 h-4" /> Chỉnh sửa
          </Link>
          <Link href={`/prediction/${id}`}
            className="flex items-center gap-2 bg-blue-600 text-white px-3 py-2 rounded-lg hover:bg-blue-700 text-sm">
            <TrendingDown className="w-4 h-4" /> Dự báo
          </Link>
          <Link href={`/ai-chat?studentId=${id}`}
            className="flex items-center gap-2 bg-purple-600 text-white px-3 py-2 rounded-lg hover:bg-purple-700 text-sm">
            <Brain className="w-4 h-4" /> Chat AI
          </Link>
        </div>
      </div>

      {/* Student Hero Card */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
        <div className="flex items-start gap-5">
          <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
            <span className="text-2xl font-bold text-blue-600">
              {student.fullName.charAt(0)}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-gray-900">{student.fullName}</h1>
                <p className="text-gray-500 mt-0.5">
                  <span className="font-mono bg-gray-100 px-2 py-0.5 rounded text-sm">{student.studentCode}</span>
                  <span className="mx-2">·</span>
                  {facultyName}
                </p>
              </div>
              <span className={`px-3 py-1 rounded-full text-sm font-medium flex-shrink-0 ${STATUS_COLORS[student.status]}`}>
                {STATUS_LABELS[student.status]}
              </span>
            </div>

            {/* Quick stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
              {[
                {
                  label: 'GPA',
                  value: student.gpa.toFixed(2) + '/4.0',
                  color: student.gpa < 1.5 ? 'text-red-600' : student.gpa < 2.0 ? 'text-orange-600' : 'text-green-700',
                  icon: <BarChart3 className="w-4 h-4" />
                },
                {
                  label: 'Cảnh báo HV',
                  value: `${student.warningCount}/3`,
                  color: student.warningCount >= 2 ? 'text-red-600' : student.warningCount >= 1 ? 'text-orange-600' : 'text-gray-600',
                  icon: <AlertTriangle className="w-4 h-4" />
                },
                {
                  label: 'Tín chỉ',
                  value: `${student.totalCreditsEarned}/${student.totalCreditsRequired}`,
                  color: 'text-blue-600',
                  icon: <BookOpen className="w-4 h-4" />
                },
                {
                  label: latestPred ? 'Nguy cơ (ML)' : 'Nợ học phí',
                  value: latestPred
                    ? `${RISK_LABELS[latestPred.riskLevel]} (${latestPred.riskScore}/100)`
                    : student.tuitionDebt ? 'Có nợ' : 'Không',
                  color: latestPred ? RISK_COLORS[latestPred.riskLevel] : student.tuitionDebt ? 'text-red-600' : 'text-green-600',
                  icon: <TrendingDown className="w-4 h-4" />
                }
              ].map((s, i) => (
                <div key={i} className="bg-gray-50 rounded-lg p-3">
                  <div className="flex items-center gap-1.5 text-gray-400 text-xs mb-1">
                    {s.icon}{s.label}
                  </div>
                  <div className={`font-bold text-base ${s.color}`}>{s.value}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Personal Info */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-blue-500" /> Thông tin cơ bản
          </h2>
          <dl>
            <InfoRow label="Họ và tên" value={student.fullName} />
            <InfoRow label="Mã sinh viên" value={<code className="bg-gray-100 px-1 rounded text-sm">{student.studentCode}</code>} />
            <InfoRow label="Giới tính" value={student.gender === 'male' ? 'Nam' : student.gender === 'female' ? 'Nữ' : 'Khác'} />
            <InfoRow label="Ngày sinh" value={student.dateOfBirth ? new Date(student.dateOfBirth).toLocaleDateString('vi-VN') : null} />
            <InfoRow label="Số điện thoại" value={student.phone} />
            <InfoRow label="Email" value={student.email} />
            <InfoRow label="Khu vực" value={{ urban: 'Thành thị', rural: 'Nông thôn', remote: 'Vùng xa' }[student.residenceType]} />
            <InfoRow label="Lớp" value={className} />
            <InfoRow label="Ngành" value={majorName} />
            <InfoRow label="Khoa" value={facultyName} />
            <InfoRow label="Năm nhập học" value={student.enrollmentYear} />
          </dl>
        </div>

        {/* Academic Info */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-green-500" /> Kết quả học tập
          </h2>
          <dl>
            <InfoRow label="GPA tổng" value={
              <span className={`font-bold ${student.gpa < 2.0 ? 'text-red-600' : 'text-green-700'}`}>
                {student.gpa.toFixed(2)}/4.0
              </span>
            } />
            <InfoRow label="GPA kỳ 1" value={student.gpaSemester1?.toFixed(2)} />
            <InfoRow label="GPA kỳ 2" value={student.gpaSemester2?.toFixed(2)} />
            <InfoRow label="Tín chỉ tích lũy" value={`${student.totalCreditsEarned}/${student.totalCreditsRequired}`} />
            <InfoRow label="Môn thi lại" value={student.retakeSubjects || 0} />
            <InfoRow label="Môn không qua" value={
              <span className={student.failedSubjects >= 3 ? 'text-red-600 font-semibold' : ''}>
                {student.failedSubjects || 0}
              </span>
            } />
            <InfoRow label="Vắng học (buổi)" value={student.absentSessions || 0} />
            <InfoRow label="Cảnh báo học vụ" value={
              <span className={student.warningCount >= 2 ? 'text-red-600 font-bold' : student.warningCount >= 1 ? 'text-orange-600 font-semibold' : ''}>
                {student.warningCount}/3 lần
                {student.warningCount >= 3 && ' ⚠️ Buộc thôi học'}
              </span>
            } />
          </dl>
        </div>

        {/* Financial & Social */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-yellow-500" /> Tài chính & Hoàn cảnh
          </h2>
          <dl>
            <InfoRow label="Học bổng" value={student.hasScholarship ? '✅ Có học bổng' : 'Không'} />
            <InfoRow label="Nợ học phí" value={
              student.tuitionDebt
                ? <span className="text-red-600 font-semibold">Có nợ ({(student.tuitionDebtAmount / 1_000_000).toFixed(1)} triệu)</span>
                : 'Không nợ'
            } />
            <InfoRow label="Đối tượng CS" value={student.isPolicyStudent ? '✅ Có' : 'Không'} />
            <InfoRow label="Hộ nghèo/Cận nghèo" value={student.isInPovertyHousehold ? '✅ Có' : 'Không'} />
          </dl>
        </div>

        {/* Academic Records */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Award className="w-5 h-5 text-purple-500" /> Kết quả từng học kỳ
          </h2>
          {!academicRecords || academicRecords.length === 0 ? (
            <div className="text-center py-8 text-gray-400 text-sm">
              Chưa có dữ liệu học kỳ
            </div>
          ) : (
            <div className="space-y-2">
              {academicRecords.map((rec: any) => (
                <div key={rec._id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <span className="text-sm font-medium text-gray-700">
                      Kỳ {rec.semester} — {rec.academicYear}
                    </span>
                    {rec.hasAcademicWarning && (
                      <span className="ml-2 text-xs text-orange-600 font-medium">⚠️ Cảnh báo</span>
                    )}
                  </div>
                  <div className="text-right">
                    <div className={`font-bold text-sm ${rec.semesterGpa < 2.0 ? 'text-red-600' : 'text-green-700'}`}>
                      GPA: {rec.semesterGpa?.toFixed(2)}
                    </div>
                    <div className="text-xs text-gray-400">{rec.earnedCredits} TC</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
