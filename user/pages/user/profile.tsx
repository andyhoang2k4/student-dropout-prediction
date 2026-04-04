import React from 'react';
import useSWR from 'swr';
import Link from 'next/link';
import {
  User, GraduationCap, BookOpen, CreditCard,
  AlertTriangle, Brain, Award
} from 'lucide-react';
import { useCurrentUserStore } from 'src/stores';
import { studentProfileService, StudentProfile, AcademicRecord } from '@services/student-profile.service';

const STATUS_LABELS: Record<string, string> = {
  studying: 'Đang học', graduated: 'Tốt nghiệp', dropped_out: 'Bỏ học',
  suspended: 'Đình chỉ', transferred: 'Chuyển trường', deferred: 'Bảo lưu'
};

function StatBadge({ icon, label, value, color }: {
  icon: React.ReactNode; label: string; value: React.ReactNode; color: string;
}) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 p-4 sm:p-5">
      <div className={`flex items-center gap-2 text-xs font-medium mb-2 ${color}`}>
        {icon}{label}
      </div>
      <div className="text-xl sm:text-2xl font-bold text-gray-900">{value}</div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex py-2.5 border-b border-gray-100 last:border-0 gap-3">
      <span className="text-sm text-gray-500 flex-shrink-0 w-36 sm:w-44">{label}</span>
      <span className="text-sm text-gray-900 flex-1 min-w-0">{value ?? <span className="text-gray-300">—</span>}</span>
    </div>
  );
}

export default function ProfilePage() {
  const { currentUser } = useCurrentUserStore();

  const { data: student, isLoading } = useSWR<StudentProfile | null>(
    currentUser?._id ? `my-profile-${currentUser._id}` : null,
    () => studentProfileService.getMyProfile(currentUser!._id)
  );
  const { data: academicRecords } = useSWR<AcademicRecord[]>(
    student?._id ? `academic-records-${student._id}` : null,
    () => studentProfileService.getAcademicRecords(student!._id)
  );

  if (!currentUser || isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="animate-spin w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-gray-500 text-sm">Đang tải thông tin...</p>
        </div>
      </div>
    );
  }

  if (!student) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] px-4">
        <div className="text-center max-w-sm">
          <div className="text-5xl mb-4">🎓</div>
          <h2 className="text-lg sm:text-xl font-semibold text-gray-700 mb-2">Chưa có hồ sơ sinh viên</h2>
          <p className="text-gray-500 text-sm">Tài khoản chưa được liên kết. Vui lòng liên hệ quản trị viên.</p>
        </div>
      </div>
    );
  }

  const className   = typeof student.classId   === 'object' ? (student.classId as any).name   : student.classId;
  const majorName   = typeof student.majorId   === 'object' ? (student.majorId as any).name   : student.majorId;
  const facultyName = typeof student.facultyId === 'object' ? (student.facultyId as any).name : student.facultyId;

  return (
    <div className="px-4 py-6 sm:px-6 sm:py-8 max-w-3xl mx-auto w-full">

      {/* Hero card */}
      <div className="bg-gradient-to-br from-blue-600 to-indigo-700 rounded-2xl p-5 sm:p-6 text-white mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          {/* Avatar */}
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
            <span className="text-2xl sm:text-3xl font-bold text-white">{student.fullName.charAt(0)}</span>
          </div>
          {/* Info */}
          <div className="flex-1 min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold truncate">{student.fullName}</h1>
            <p className="text-blue-200 mt-0.5 text-sm truncate">{student.studentCode} · {facultyName}</p>
            <div className="flex flex-wrap items-center gap-2 mt-3">
              <span className="text-xs bg-white/20 px-2.5 py-1 rounded-full">{STATUS_LABELS[student.status] || student.status}</span>
              <span className="text-xs bg-white/20 px-2.5 py-1 rounded-full">Khoá {student.enrollmentYear}</span>
            </div>
          </div>
          {/* CTA */}
          <Link href="/user/ai-chat"
            className="inline-flex items-center gap-2 bg-white/20 text-white px-4 py-2 rounded-xl font-medium text-sm hover:bg-white/30 transition-colors self-start sm:self-center flex-shrink-0">
            <Brain className="w-4 h-4" /> Tư vấn AI
          </Link>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
        <StatBadge icon={<Award className="w-4 h-4" />} label="GPA tích lũy"
          value={student.gpa.toFixed(2)} color="text-blue-600" />
        <StatBadge icon={<BookOpen className="w-4 h-4" />} label="Tín chỉ"
          value={`${student.totalCreditsEarned}/${student.totalCreditsRequired}`} color="text-indigo-600" />
        <StatBadge icon={<AlertTriangle className="w-4 h-4" />} label="Cảnh báo HV"
          value={`${student.warningCount}/3`}
          color={student.warningCount >= 2 ? 'text-red-600' : student.warningCount === 1 ? 'text-orange-500' : 'text-green-600'} />
        <StatBadge icon={<GraduationCap className="w-4 h-4" />} label="Môn không qua"
          value={student.failedSubjects || 0}
          color={student.failedSubjects >= 3 ? 'text-red-600' : 'text-gray-600'} />
      </div>

      {/* Details */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
        {/* Personal */}
        <div className="bg-white rounded-xl border border-gray-100 p-4 sm:p-5">
          <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2 text-sm sm:text-base">
            <User className="w-4 h-4 sm:w-5 sm:h-5 text-blue-500" /> Thông tin cá nhân
          </h2>
          <InfoRow label="Họ và tên" value={student.fullName} />
          <InfoRow label="Mã sinh viên" value={<code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs sm:text-sm">{student.studentCode}</code>} />
          <InfoRow label="Giới tính" value={{ male: 'Nam', female: 'Nữ', other: 'Khác' }[student.gender]} />
          <InfoRow label="Ngày sinh" value={student.dateOfBirth ? new Date(student.dateOfBirth).toLocaleDateString('vi-VN') : null} />
          <InfoRow label="Điện thoại" value={student.phone} />
          <InfoRow label="Email" value={<span className="break-all">{student.email}</span>} />
        </div>

        {/* Academic */}
        <div className="bg-white rounded-xl border border-gray-100 p-4 sm:p-5">
          <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2 text-sm sm:text-base">
            <GraduationCap className="w-4 h-4 sm:w-5 sm:h-5 text-green-500" /> Thông tin học tập
          </h2>
          <InfoRow label="Lớp" value={className} />
          <InfoRow label="Ngành" value={majorName} />
          <InfoRow label="Khoa" value={facultyName} />
          <InfoRow label="Năm nhập học" value={student.enrollmentYear} />
          <InfoRow label="Học bổng" value={student.hasScholarship ? '✅ Có học bổng' : 'Không có'} />
          <InfoRow label="Nợ học phí" value={student.tuitionDebt
            ? <span className="text-red-600 font-medium text-sm">Có nợ</span>
            : <span className="text-green-600 text-sm">Không</span>} />
        </div>
      </div>

      {/* Academic records */}
      <div className="bg-white rounded-xl border border-gray-100 p-4 sm:p-5">
        <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2 text-sm sm:text-base">
          <Award className="w-4 h-4 sm:w-5 sm:h-5 text-purple-500" /> Kết quả học kỳ
        </h2>
        {!academicRecords || academicRecords.length === 0 ? (
          <p className="text-center text-gray-400 text-sm py-6">Chưa có dữ liệu kết quả học kỳ</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {academicRecords.map((rec) => (
              <div key={rec._id}
                className={`p-3 sm:p-4 rounded-xl border-2 ${rec.hasAcademicWarning ? 'border-orange-200 bg-orange-50' : 'border-gray-100 bg-gray-50'}`}>
                <div className="flex justify-between items-start mb-1.5 gap-1">
                  <span className="text-xs font-medium text-gray-700 leading-tight">
                    Kỳ {rec.semester} · {rec.academicYear}
                  </span>
                  {rec.hasAcademicWarning && <span className="text-xs text-orange-600 flex-shrink-0">⚠️</span>}
                </div>
                <div className={`text-xl sm:text-2xl font-bold ${rec.semesterGpa < 2.0 ? 'text-red-600' : 'text-green-700'}`}>
                  {rec.semesterGpa?.toFixed(2)}
                </div>
                <div className="text-xs text-gray-400 mt-0.5">{rec.earnedCredits} tín chỉ</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
