import React from 'react';
import Link from 'next/link';
import useSWR from 'swr';
import {
  GraduationCap, Brain, BookOpen,
  AlertTriangle, Award, CreditCard, ArrowRight
} from 'lucide-react';
import { useCurrentUserStore } from 'src/stores';
import { studentProfileService } from '@services/student-profile.service';

/* ── Stat card ─────────────────────────────────────────────────── */
function StatCard({
  href, icon, label, value, sub, colorClass,
}: {
  href: string; icon: React.ReactNode; label: string;
  value: React.ReactNode; sub?: string; colorClass: string;
}) {
  return (
    <Link href={href}
      className="bg-white rounded-xl border border-gray-100 p-4 sm:p-5 flex items-center gap-3 sm:gap-4 hover:shadow-md hover:border-gray-200 transition-all group">
      <div className={`flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex-shrink-0 ${colorClass}`}>
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-gray-400 font-medium truncate">{label}</p>
        <p className="text-xl sm:text-2xl font-bold text-gray-900 leading-tight">{value}</p>
        {sub && <p className="text-xs text-gray-400 mt-0.5 truncate">{sub}</p>}
      </div>
      <ArrowRight className="w-4 h-4 text-gray-300 group-hover:text-gray-500 flex-shrink-0 transition-colors" />
    </Link>
  );
}

export default function DashboardPage() {
  const { currentUser } = useCurrentUserStore();

  const { data: student, isLoading } = useSWR(
    currentUser?._id ? `my-profile-${currentUser._id}` : null,
    () => studentProfileService.getMyProfile(currentUser!._id)
  );

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Chào buổi sáng' : hour < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';

  return (
    <div className="px-4 py-6 sm:px-6 sm:py-8 max-w-3xl mx-auto w-full">
      {/* Welcome */}
      <div className="mb-6 sm:mb-8">
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900 leading-snug">
          {greeting}, {student?.fullName || currentUser?.name || 'bạn'} 👋
        </h1>
        {student && (
          <p className="text-gray-500 mt-1.5 text-sm flex flex-wrap gap-x-3 gap-y-0.5">
            <span>Mã SV: <span className="font-mono font-semibold text-gray-700">{student.studentCode}</span></span>
            {typeof student.classId === 'object' && student.classId &&
              <span>Lớp <span className="font-semibold text-gray-700">{(student.classId as any).name}</span></span>}
          </p>
        )}
      </div>

      {/* Skeleton */}
      {isLoading && (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 mb-6 sm:mb-8">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="bg-white rounded-xl border border-gray-100 p-4 sm:p-5 h-24 sm:h-28 animate-pulse">
              <div className="w-10 h-10 bg-gray-100 rounded-xl mb-3" />
              <div className="h-3 bg-gray-100 rounded w-2/3" />
            </div>
          ))}
        </div>
      )}

      {!isLoading && student && (
        <>
          {/* Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6 sm:mb-8">
            <StatCard href="/user/profile"
              icon={<GraduationCap className="w-5 h-5" />}
              label="GPA tích lũy" value={student.gpa?.toFixed(2) ?? '—'}
              colorClass={student.gpa >= 3 ? 'bg-green-50 text-green-600'
                : student.gpa >= 2 ? 'bg-blue-50 text-blue-600' : 'bg-orange-50 text-orange-600'} />
            <StatCard href="/user/profile"
              icon={<BookOpen className="w-5 h-5" />}
              label="Tín chỉ tích lũy" value={student.totalCreditsEarned}
              sub={`/ ${student.totalCreditsRequired} TC`}
              colorClass="bg-blue-50 text-blue-600" />
            <StatCard href="/user/profile"
              icon={<AlertTriangle className="w-5 h-5" />}
              label="Cảnh báo học vụ" value={student.warningCount}
              colorClass={student.warningCount === 0 ? 'bg-green-50 text-green-600'
                : student.warningCount === 1 ? 'bg-yellow-50 text-yellow-600' : 'bg-red-50 text-red-600'} />
            <StatCard href="/user/profile"
              icon={<CreditCard className="w-5 h-5" />}
              label="Học phí" value={student.tuitionDebt ? 'Đang nợ' : 'Đã đóng'}
              colorClass={student.tuitionDebt ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'} />
          </div>

          {/* Quick actions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <Link href="/user/profile"
              className="flex items-center gap-4 bg-white border border-gray-100 rounded-xl p-4 sm:p-5 hover:shadow-md hover:border-gray-200 transition-all group">
              <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex-shrink-0">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-gray-900 text-sm">Hồ sơ sinh viên</p>
                <p className="text-xs text-gray-400 mt-0.5">Xem thông tin học tập & kết quả</p>
              </div>
              <ArrowRight className="w-4 h-4 text-gray-300 ml-auto group-hover:text-gray-500 transition-colors flex-shrink-0" />
            </Link>

            <Link href="/user/ai-chat"
              className="flex items-center gap-4 bg-gradient-to-r from-purple-50 to-indigo-50 border border-purple-100 rounded-xl p-4 sm:p-5 hover:shadow-md transition-all group">
              <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-purple-600 text-white flex-shrink-0">
                <Brain className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-gray-900 text-sm">Tư vấn AI học vụ</p>
                <p className="text-xs text-gray-500 mt-0.5">Chat với AI để được tư vấn cá nhân hóa</p>
              </div>
              <ArrowRight className="w-4 h-4 text-purple-400 ml-auto group-hover:text-purple-600 transition-colors flex-shrink-0" />
            </Link>
          </div>
        </>
      )}

      {/* No profile */}
      {!isLoading && !student && (
        <div className="flex flex-col items-center justify-center py-16 sm:py-24 text-center">
          <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mb-4">
            <GraduationCap className="w-8 h-8 text-gray-400" />
          </div>
          <h2 className="text-base sm:text-lg font-semibold text-gray-700 mb-2">Chưa liên kết hồ sơ sinh viên</h2>
          <p className="text-gray-400 text-sm max-w-xs sm:max-w-sm">
            Tài khoản của bạn chưa được liên kết. Vui lòng liên hệ nhà trường để được hỗ trợ.
          </p>
        </div>
      )}
    </div>
  );
}
