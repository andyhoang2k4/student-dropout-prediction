import React, { useMemo } from 'react';
import Link from 'next/link';
import useSWR from 'swr';
import {
  Users, GraduationCap, BookOpen, Building2,
  AlertTriangle, TrendingDown, CheckCircle2, Activity,
  ArrowRight, ArrowUpRight, ArrowDownRight, Brain,
  Award, CreditCard, BarChart3, UserCheck
} from 'lucide-react';
import { userService } from '@services/user.service';
import { studentService } from '@services/student.service';
import { facultyService, majorService, classService } from '@services/academic.service';
import { predictionService } from '@services/prediction.service';

/* ── helpers ──────────────────────────────────────────────────── */
const fmt = (n: number | undefined) =>
  n === undefined ? '—' : n.toLocaleString('vi-VN');

const RISK_COLORS: Record<string, string> = {
  low: '#22c55e', medium: '#f59e0b', high: '#f97316', critical: '#ef4444',
};
const RISK_BG: Record<string, string> = {
  low: 'bg-green-50 text-green-700 border-green-100',
  medium: 'bg-yellow-50 text-yellow-700 border-yellow-100',
  high: 'bg-orange-50 text-orange-700 border-orange-100',
  critical: 'bg-red-50 text-red-700 border-red-100',
};
const RISK_LABEL: Record<string, string> = {
  low: 'Thấp', medium: 'Trung bình', high: 'Cao', critical: 'Rất cao',
};

/* ── components ───────────────────────────────────────────────── */
function KPICard({
  title, value, sub, icon, iconBg, href, trend
}: {
  title: string; value: string | number; sub?: string;
  icon: React.ReactNode; iconBg: string; href?: string; trend?: { value: number; label: string };
}) {
  const inner = (
    <div className="bg-white rounded-xl border border-gray-100 p-5 flex items-start justify-between gap-4 hover:shadow-md hover:border-gray-200 transition-all group">
      <div className="flex-1 min-w-0">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">{title}</p>
        <p className="text-2xl sm:text-3xl font-bold text-gray-900">{value}</p>
        {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
        {trend && (
          <div className={`flex items-center gap-1 mt-2 text-xs font-medium ${trend.value >= 0 ? 'text-green-600' : 'text-red-500'}`}>
            {trend.value >= 0
              ? <ArrowUpRight className="w-3.5 h-3.5" />
              : <ArrowDownRight className="w-3.5 h-3.5" />
            }
            {Math.abs(trend.value)}% {trend.label}
          </div>
        )}
      </div>
      <div className={`flex items-center justify-center w-12 h-12 rounded-xl flex-shrink-0 ${iconBg}`}>
        {icon}
      </div>
    </div>
  );
  return href ? <Link href={href}>{inner}</Link> : inner;
}

function SectionHeader({ title, href }: { title: string; href?: string }) {
  return (
    <div className="flex items-center justify-between mb-4">
      <h2 className="text-base font-bold text-gray-900">{title}</h2>
      {href && (
        <Link href={href} className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 font-medium">
          Xem tất cả <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      )}
    </div>
  );
}

/* ── bar chart inline ─────────────────────────────────────────── */
function MiniBar({ value, max, color }: { value: number; max: number; color: string }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
      <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: color }} />
    </div>
  );
}

/* ── Skeleton ─────────────────────────────────────────────────── */
function Skeleton({ h = 'h-8', w = 'w-full' }: { h?: string; w?: string }) {
  return <div className={`${h} ${w} bg-gray-100 rounded-lg animate-pulse`} />;
}

/* ════════════════════ PAGE ════════════════════════════════════ */
export default function AdminDashboard() {
  /* Data fetching */
  const { data: usersData }    = useSWR('dash-users',    () => userService.search({ page: 1, limit: 1 }));
  const { data: studentsData } = useSWR('dash-students', () => studentService.getStats());
  const { data: riskData }     = useSWR('dash-risk',     () => studentService.getRiskDistribution());
  const { data: highRisk }     = useSWR('dash-highrisk', () => studentService.getHighRisk(8));
  const { data: facData }      = useSWR('dash-faculties',() => facultyService.list({ limit: 200 }));
  const { data: majorData }    = useSWR('dash-majors',   () => majorService.list({ limit: 200 }));
  const { data: classData }    = useSWR('dash-classes',  () => classService.list({ limit: 200 }));
  const { data: dashPred }     = useSWR('dash-pred',     () => predictionService.getDashboard().catch(() => null));

  /* Derived stats */
  const totalUsers    = usersData?.total;
  const totalStudents = studentsData?.total;
  const totalFaculties = Array.isArray(facData?.data) ? facData.data.length : Array.isArray(facData) ? facData.length : facData?.total;
  const totalMajors   = Array.isArray(majorData?.data) ? majorData.data.length : Array.isArray(majorData) ? majorData.length : majorData?.total;
  const totalClasses  = Array.isArray(classData?.data) ? classData.data.length : Array.isArray(classData) ? classData.length : classData?.total;

  const byStatus: Record<string, { count: number; avgGpa: number }> = useMemo(() => {
    if (!studentsData?.byStatus) return {};
    return Object.fromEntries(
      studentsData.byStatus.map((s: any) => [s._id, { count: s.count, avgGpa: s.avgGpa }])
    );
  }, [studentsData]);

  const studyingCount    = byStatus['studying']?.count ?? 0;
  const graduatedCount   = byStatus['graduated']?.count ?? 0;
  const droppedCount     = byStatus['dropped_out']?.count ?? 0;

  const riskDistrib: Array<{ level: string; count: number }> = useMemo(() => {
    if (!dashPred?.byRiskLevel) return [];
    return Object.entries(dashPred.byRiskLevel as Record<string, number>)
      .map(([level, count]) => ({ level, count: count as number }))
      .sort((a, b) => ['low','medium','high','critical'].indexOf(a.level) - ['low','medium','high','critical'].indexOf(b.level));
  }, [dashPred]);

  const warningDistrib: Array<{ _id: number; count: number }> = riskData?.[0]?.byWarningCount ?? [];
  const totalWarned = warningDistrib.filter(w => w._id > 0).reduce((s, w) => s + w.count, 0);
  const debtCount = riskData?.[0]?.tuitionDebt?.[0]?.count ?? 0;
  const scholarCount = riskData?.[0]?.withScholarship?.[0]?.count ?? 0;

  const maxWarningCount = Math.max(...warningDistrib.map(w => w.count), 1);
  const maxRiskCount    = Math.max(...riskDistrib.map(r => r.count), 1);

  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? 'Chào buổi sáng' : hour < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-7">

      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900">{greeting} 👋</h1>
          <p className="text-gray-500 text-sm mt-0.5">
            Tổng quan hệ thống · {now.toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </div>
        <Link href="/prediction"
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition shadow-sm">
          <Brain className="w-4 h-4" /> Chạy dự đoán nguy cơ
        </Link>
      </div>

      {/* ── KPI Row 1: Core ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard title="Tổng sinh viên" value={fmt(totalStudents)}
          sub={`${fmt(studyingCount)} đang học`}
          icon={<GraduationCap className="w-6 h-6 text-blue-600" />}
          iconBg="bg-blue-50" href="/students" />
        <KPICard title="Người dùng hệ thống" value={fmt(totalUsers)}
          icon={<Users className="w-6 h-6 text-violet-600" />}
          iconBg="bg-violet-50" href="/users" />
        <KPICard title="Đã tốt nghiệp" value={fmt(graduatedCount)}
          sub={totalStudents ? `${((graduatedCount / totalStudents) * 100).toFixed(1)}% tổng SV` : ''}
          icon={<Award className="w-6 h-6 text-green-600" />}
          iconBg="bg-green-50" href="/students" />
        <KPICard title="Bỏ học / đình chỉ" value={fmt(droppedCount + (byStatus['suspended']?.count ?? 0))}
          sub={totalStudents ? `${(((droppedCount + (byStatus['suspended']?.count ?? 0)) / totalStudents) * 100).toFixed(1)}% tổng SV` : ''}
          icon={<AlertTriangle className="w-6 h-6 text-red-500" />}
          iconBg="bg-red-50" href="/students" />
      </div>

      {/* ── KPI Row 2: Academic structure ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard title="Số khoa" value={fmt(totalFaculties)}
          icon={<Building2 className="w-6 h-6 text-teal-600" />}
          iconBg="bg-teal-50" href="/faculties" />
        <KPICard title="Số ngành" value={fmt(totalMajors)}
          icon={<BookOpen className="w-6 h-6 text-cyan-600" />}
          iconBg="bg-cyan-50" href="/faculties" />
        <KPICard title="Số lớp học" value={fmt(totalClasses)}
          icon={<Activity className="w-6 h-6 text-indigo-600" />}
          iconBg="bg-indigo-50" href="/classes" />
        <KPICard title="SV có học bổng" value={fmt(scholarCount)}
          sub={totalStudents ? `${((scholarCount / totalStudents) * 100).toFixed(1)}% tổng SV` : ''}
          icon={<UserCheck className="w-6 h-6 text-amber-600" />}
          iconBg="bg-amber-50" href="/students" />
      </div>

      {/* ── Row 3: Charts + High risk ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* Phân bố nguy cơ bỏ học */}
        <div className="bg-white rounded-xl border border-gray-100 p-5">
          <SectionHeader title="Phân bố nguy cơ bỏ học" href="/prediction" />
          {riskDistrib.length === 0 ? (
            <div className="space-y-3">
              {['low','medium','high','critical'].map(l => (
                <div key={l} className="flex items-center gap-3">
                  <span className="text-xs text-gray-400 w-20 flex-shrink-0">{RISK_LABEL[l]}</span>
                  <Skeleton h="h-2" />
                  <Skeleton h="h-4" w="w-8" />
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-3.5">
              {riskDistrib.map(({ level, count }) => (
                <div key={level} className="flex items-center gap-3">
                  <span className="text-xs font-medium text-gray-500 w-24 flex-shrink-0">{RISK_LABEL[level]}</span>
                  <MiniBar value={count} max={maxRiskCount} color={RISK_COLORS[level]} />
                  <span className="text-sm font-bold text-gray-700 w-10 text-right">{fmt(count)}</span>
                </div>
              ))}
              <div className="pt-3 border-t border-gray-100 flex flex-wrap gap-2">
                <div className="flex items-center gap-1.5 bg-red-50 border border-red-100 text-red-700 text-xs font-medium px-3 py-1.5 rounded-lg">
                  <TrendingDown className="w-3.5 h-3.5" />
                  {fmt(debtCount)} SV nợ học phí
                </div>
                <div className="flex items-center gap-1.5 bg-orange-50 border border-orange-100 text-orange-700 text-xs font-medium px-3 py-1.5 rounded-lg">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  {fmt(totalWarned)} SV bị cảnh báo
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Phân bố cảnh báo học vụ */}
        <div className="bg-white rounded-xl border border-gray-100 p-5">
          <SectionHeader title="Cảnh báo học vụ" href="/students" />
          {warningDistrib.length === 0 ? (
            <div className="flex items-center justify-center h-36 text-gray-300 text-sm">Đang tải...</div>
          ) : (
            <div className="space-y-3.5">
              {warningDistrib.map(({ _id, count }) => {
                const colors = ['#22c55e', '#f59e0b', '#f97316', '#ef4444'];
                const labels = ['Không có', '1 lần', '2 lần', '3 lần'];
                return (
                  <div key={_id} className="flex items-center gap-3">
                    <span className="text-xs font-medium text-gray-500 w-20 flex-shrink-0">{labels[_id] ?? `${_id} lần`}</span>
                    <MiniBar value={count} max={maxWarningCount} color={colors[Math.min(_id, 3)]} />
                    <span className="text-sm font-bold text-gray-700 w-10 text-right">{fmt(count)}</span>
                  </div>
                );
              })}
              <div className="pt-3 border-t border-gray-100">
                <div className="grid grid-cols-3 gap-2 text-center">
                  {[
                    { label: 'Đang học', value: studyingCount, color: 'text-blue-600' },
                    { label: 'Tốt nghiệp', value: graduatedCount, color: 'text-green-600' },
                    { label: 'Bỏ học', value: droppedCount, color: 'text-red-600' },
                  ].map(({ label, value, color }) => (
                    <div key={label} className="bg-gray-50 rounded-lg p-2">
                      <p className={`text-lg font-bold ${color}`}>{fmt(value)}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{label}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Tình hình tài chính */}
        <div className="bg-white rounded-xl border border-gray-100 p-5">
          <SectionHeader title="Tình hình tài chính & học bổng" />
          {totalStudents === undefined ? (
            <div className="space-y-4">
              {[1,2,3].map(i => <Skeleton key={i} h="h-16" />)}
            </div>
          ) : (
            <div className="space-y-3">
              {[
                { label: 'Có học bổng', count: scholarCount, color: 'bg-green-500', textColor: 'text-green-700' },
                { label: 'Nợ học phí', count: debtCount, color: 'bg-red-500', textColor: 'text-red-700' },
                { label: 'Bị cảnh báo HV', count: totalWarned, color: 'bg-orange-500', textColor: 'text-orange-700' },
              ].map(({ label, count, color, textColor }) => {
                const pct = totalStudents ? Math.round((count / totalStudents) * 100) : 0;
                return (
                  <div key={label}>
                    <div className="flex items-center justify-between text-sm mb-1.5">
                      <span className="text-gray-600 font-medium">{label}</span>
                      <span className={`font-bold ${textColor}`}>{fmt(count)} <span className="text-xs font-normal text-gray-400">({pct}%)</span></span>
                    </div>
                    <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${color} transition-all`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}

              {/* GPA distribution */}
              {riskData?.[0]?.byGpaRange && (
                <div className="pt-3 border-t border-gray-100">
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">GPA theo khoảng</p>
                  <div className="grid grid-cols-2 gap-2">
                    {['0–1', '1–2', '2–2.5', '2.5–3', '3–3.5', '3.5–4'].map((range, i) => {
                      const item = riskData[0].byGpaRange[i];
                      return (
                        <div key={range} className="flex items-center justify-between bg-gray-50 rounded-lg px-2.5 py-1.5">
                          <span className="text-xs text-gray-500">{range}</span>
                          <span className="text-xs font-semibold text-gray-700">{fmt(item?.count ?? 0)}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ── Row 4: High-risk students ── */}
      <div className="bg-white rounded-xl border border-gray-100 p-5">
        <SectionHeader title="Sinh viên nguy cơ cao cần chú ý" href="/students" />
        {!highRisk ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} h="h-20" />)}
          </div>
        ) : highRisk.length === 0 ? (
          <div className="flex items-center justify-center h-24 text-gray-400 text-sm gap-2">
            <CheckCircle2 className="w-5 h-5 text-green-400" />
            Không có sinh viên nguy cơ cao
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {(highRisk as any[]).slice(0, 8).map((s) => {
              const warn = s.warningCount ?? 0;
              const risk = warn >= 3 ? 'critical' : warn >= 2 ? 'high' : s.gpa < 1.5 ? 'high' : 'medium';
              return (
                <Link key={s._id} href={`/students/${s._id}`}
                  className="flex items-start gap-3 p-3.5 rounded-xl border border-gray-100 hover:border-gray-200 hover:shadow-sm transition-all">
                  <div className="flex items-center justify-center w-9 h-9 rounded-lg text-white text-sm font-bold flex-shrink-0"
                    style={{ backgroundColor: RISK_COLORS[risk] }}>
                    {(s.fullName || '?').charAt(0)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-gray-900 truncate">{s.fullName}</p>
                    <p className="text-xs text-gray-400 font-mono truncate">{s.studentCode}</p>
                    <div className="flex items-center gap-2 mt-1.5">
                      <span className={`text-xs px-1.5 py-0.5 rounded font-medium border ${RISK_BG[risk]}`}>
                        {RISK_LABEL[risk]}
                      </span>
                      {s.gpa !== undefined && (
                        <span className="text-xs text-gray-400">GPA {s.gpa?.toFixed(2)}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      {warn > 0 && (
                        <span className="flex items-center gap-0.5 text-xs text-orange-600">
                          <AlertTriangle className="w-3 h-3" />{warn} cảnh báo
                        </span>
                      )}
                      {s.tuitionDebt && (
                        <span className="flex items-center gap-0.5 text-xs text-red-500">
                          <CreditCard className="w-3 h-3" /> Nợ HP
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Row 5: Quick Actions ── */}
      <div>
        <h2 className="text-base font-bold text-gray-900 mb-4">Truy cập nhanh</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { href: '/students',    label: 'Sinh viên',         icon: GraduationCap, color: 'text-blue-600 bg-blue-50 border-blue-100' },
            { href: '/students/create', label: 'Thêm sinh viên', icon: Users,        color: 'text-violet-600 bg-violet-50 border-violet-100' },
            { href: '/classes',     label: 'Lớp học',           icon: BookOpen,      color: 'text-indigo-600 bg-indigo-50 border-indigo-100' },
            { href: '/faculties',   label: 'Khoa & Ngành',      icon: Building2,     color: 'text-teal-600 bg-teal-50 border-teal-100' },
            { href: '/prediction',  label: 'Dự báo bỏ học',     icon: TrendingDown,  color: 'text-red-600 bg-red-50 border-red-100' },
            { href: '/reports',     label: 'Báo cáo',           icon: BarChart3,     color: 'text-amber-600 bg-amber-50 border-amber-100' },
          ].map(({ href, label, icon: Icon, color }) => (
            <Link key={href} href={href}
              className={`flex flex-col items-center gap-2.5 p-4 rounded-xl border text-center hover:shadow-md transition-all ${color}`}>
              <Icon className="w-6 h-6" />
              <span className="text-xs font-semibold leading-tight">{label}</span>
            </Link>
          ))}
        </div>
      </div>

    </div>
  );
}
