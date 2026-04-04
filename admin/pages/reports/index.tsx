import React, { useState } from 'react';
import useSWR from 'swr';
import Link from 'next/link';
import {
  BarChart3, TrendingDown, Users, GraduationCap,
  AlertTriangle, ArrowUpRight, Brain
} from 'lucide-react';
import { studentService } from '@services/student.service';
import { predictionService } from '@services/prediction.service';

const RISK_COLORS: Record<string, string> = {
  low: '#16a34a', medium: '#ca8a04', high: '#ea580c', critical: '#dc2626'
};
const RISK_LABELS: Record<string, string> = {
  low: 'Nguy cơ Thấp', medium: 'Trung bình', high: 'Nguy cơ Cao', critical: 'Nghiêm trọng'
};
const RISK_BG: Record<string, string> = {
  low: '#dcfce7', medium: '#fef9c3', high: '#ffedd5', critical: '#fee2e2'
};

function StatCard({ label, value, sub, color, icon, delta }: {
  label: string; value: string | number; sub?: string; color: string; icon: React.ReactNode; delta?: number;
}) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-500 mb-1">{label}</p>
          <p className="text-3xl font-bold" style={{ color }}>{value}</p>
          {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
        </div>
        <div className="p-2.5 rounded-xl bg-gray-50" style={{ color }}>{icon}</div>
      </div>
      {delta !== undefined && (
        <div className={`flex items-center gap-1 text-xs mt-3 ${delta >= 0 ? 'text-red-500' : 'text-green-500'}`}>
          <ArrowUpRight className={`w-3 h-3 ${delta < 0 ? 'rotate-180' : ''}`} />
          {Math.abs(delta)}% so với tháng trước
        </div>
      )}
    </div>
  );
}

/** Simple SVG Bar Chart — với padding đủ để label không bị cắt */
function BarChartSVG({ data, height = 200 }: {
  data: Array<{ label: string; value: number; color: string }>;
  height?: number;
}) {
  if (!data.length) return null;
  const max       = Math.max(...data.map((d) => d.value), 1);
  const paddingTop    = 28;  // chỗ để số trên đầu cột
  const paddingBottom = 32;  // chỗ để label tên
  const paddingX      = 16;
  const barWidth      = 52;
  const gap           = 24;
  const chartH        = height - paddingTop - paddingBottom;
  const totalWidth    = data.length * (barWidth + gap) - gap + paddingX * 2;
  const svgH          = height;

  // Grid lines (4 ngang)
  const gridLines = [0.25, 0.5, 0.75, 1].map((pct) => {
    const y = paddingTop + chartH - pct * chartH;
    const val = Math.round(pct * max);
    return { y, val };
  });

  return (
    <div className="w-full overflow-hidden">
      <svg
        width="100%"
        viewBox={`0 0 ${totalWidth} ${svgH}`}
        style={{ overflow: 'hidden' }}
      >
        {/* Grid lines */}
        {gridLines.map((gl, i) => (
          <g key={i}>
            <line x1={paddingX} y1={gl.y} x2={totalWidth - paddingX} y2={gl.y}
              stroke="#f3f4f6" strokeWidth="1" />
            <text x={paddingX - 4} y={gl.y + 4} textAnchor="end"
              fill="#d1d5db" style={{ fontSize: '9px' }}>{gl.val}</text>
          </g>
        ))}

        {/* Baseline */}
        <line x1={paddingX} y1={paddingTop + chartH}
          x2={totalWidth - paddingX} y2={paddingTop + chartH}
          stroke="#e5e7eb" strokeWidth="1.5" />

        {data.map((d, i) => {
          const barH = Math.max((d.value / max) * chartH, d.value > 0 ? 3 : 2);
          const x    = paddingX + i * (barWidth + gap);
          const y    = paddingTop + chartH - barH;
          return (
            <g key={i}>
              {/* Bar */}
              <rect x={x} y={y} width={barWidth} height={barH}
                fill={d.color} rx="5" opacity="0.88" />

              {/* Value label — always ABOVE bar, within paddingTop space */}
              <text
                x={x + barWidth / 2}
                y={Math.max(y - 6, paddingTop - 4)}
                textAnchor="middle"
                fill={d.color}
                style={{ fontSize: '12px', fontWeight: '700' }}
              >
                {d.value}
              </text>

              {/* Category label below axis */}
              <text
                x={x + barWidth / 2}
                y={paddingTop + chartH + 18}
                textAnchor="middle"
                fill="#6b7280"
                style={{ fontSize: '11px' }}
              >
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/** Simple SVG Donut Chart */
function DonutChart({ data, size = 160 }: {
  data: Array<{ label: string; value: number; color: string }>;
  size?: number;
}) {
  const total = data.reduce((s, d) => s + d.value, 0);
  if (!total) return <div className="text-center text-gray-400 text-sm py-8">Chưa có dữ liệu</div>;

  const cx = size / 2, cy = size / 2, r = size / 2 - 20, innerR = r * 0.55;
  let startAngle = -Math.PI / 2;

  const slices = data.map((d) => {
    const angle = (d.value / total) * 2 * Math.PI;
    const x1 = cx + r * Math.cos(startAngle);
    const y1 = cy + r * Math.sin(startAngle);
    startAngle += angle;
    const x2 = cx + r * Math.cos(startAngle);
    const y2 = cy + r * Math.sin(startAngle);
    const xi1 = cx + innerR * Math.cos(startAngle);
    const yi1 = cy + innerR * Math.sin(startAngle);
    const xi2 = cx + innerR * Math.cos(startAngle - angle);
    const yi2 = cy + innerR * Math.sin(startAngle - angle);
    const large = angle > Math.PI ? 1 : 0;

    return {
      path: `M${x1},${y1} A${r},${r} 0 ${large} 1 ${x2},${y2} L${xi1},${yi1} A${innerR},${innerR} 0 ${large} 0 ${xi2},${yi2} Z`,
      color: d.color, label: d.label, value: d.value,
      pct: ((d.value / total) * 100).toFixed(1)
    };
  });

  return (
    <div className="flex items-center gap-4">
      <svg width={size} height={size} className="flex-shrink-0">
        {slices.map((s, i) => (
          <path key={i} d={s.path} fill={s.color} opacity="0.9" />
        ))}
        <text x={cx} y={cy - 6} textAnchor="middle" fill="#374151" style={{ fontSize: '20px', fontWeight: 'bold' }}>
          {total}
        </text>
        <text x={cx} y={cy + 12} textAnchor="middle" fill="#9ca3af" style={{ fontSize: '10px' }}>sinh viên</text>
      </svg>
      <div className="space-y-2">
        {slices.map((s, i) => (
          <div key={i} className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-sm flex-shrink-0" style={{ backgroundColor: s.color }} />
            <span className="text-xs text-gray-600">{s.label}</span>
            <span className="text-xs font-bold ml-auto pl-4" style={{ color: s.color }}>
              {s.value} <span className="text-gray-400 font-normal">({s.pct}%)</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ReportsPage() {
  const [period, setPeriod] = useState<'all' | 'year' | 'semester'>('all');

  const { data: studentStats } = useSWR('student-stats', () => studentService.getStats());
  const { data: dashData } = useSWR('prediction-dashboard', () => predictionService.getDashboard());

  const riskDist: Array<{ _id: string; count: number }> = dashData?.riskDistribution || [];
  const totalPredicted = riskDist.reduce((s, r) => s + r.count, 0);

  const statusDist: Array<{ _id: string; count: number }> = studentStats?.byStatus || [];
  const totalStudents = statusDist.reduce((s, r) => s + r.count, 0);

  const STATUS_COLORS: Record<string, string> = {
    studying: '#3b82f6', graduated: '#16a34a', dropped_out: '#dc2626',
    suspended: '#6b7280', transferred: '#8b5cf6', deferred: '#ca8a04'
  };
  const STATUS_LABELS: Record<string, string> = {
    studying: 'Đang học', graduated: 'Tốt nghiệp', dropped_out: 'Bỏ học',
    suspended: 'Đình chỉ', transferred: 'Chuyển trường', deferred: 'Bảo lưu'
  };

  const studyingCount = statusDist.find((s) => s._id === 'studying')?.count || 0;
  const droppedCount = statusDist.find((s) => s._id === 'dropped_out')?.count || 0;
  const criticalCount = riskDist.find((r) => r._id === 'critical')?.count || 0;
  const highCount = riskDist.find((r) => r._id === 'high')?.count || 0;

  return (
    <div className="p-4 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900 flex items-center gap-2">
            <BarChart3 className="w-7 h-7 text-blue-600" />
            Báo Cáo & Thống Kê
          </h1>
          <p className="text-gray-500 mt-1">Tổng quan tình hình học vụ và nguy cơ bỏ học toàn trường</p>
        </div>
        <div className="flex items-center gap-2">
          {(['all', 'year', 'semester'] as const).map((p) => (
            <button key={p} onClick={() => setPeriod(p)}
              className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                period === p ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}>
              {p === 'all' ? 'Tất cả' : p === 'year' ? 'Năm nay' : 'Học kỳ này'}
            </button>
          ))}
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Tổng Sinh Viên"
          value={totalStudents.toLocaleString()}
          color="#3b82f6"
          icon={<Users className="w-5 h-5" />}
          sub="đang quản lý"
        />
        <StatCard
          label="Đang Học"
          value={studyingCount.toLocaleString()}
          sub={`${totalStudents ? ((studyingCount / totalStudents) * 100).toFixed(1) : 0}% tổng`}
          color="#16a34a"
          icon={<GraduationCap className="w-5 h-5" />}
        />
        <StatCard
          label="Nguy cơ Cao + Nặng"
          value={(criticalCount + highCount).toLocaleString()}
          sub="cần can thiệp"
          color="#ea580c"
          icon={<AlertTriangle className="w-5 h-5" />}
        />
        <StatCard
          label="Đã Bỏ Học"
          value={droppedCount.toLocaleString()}
          sub={`${totalStudents ? ((droppedCount / totalStudents) * 100).toFixed(1) : 0}% tổng`}
          color="#dc2626"
          icon={<TrendingDown className="w-5 h-5" />}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Risk distribution donut */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900">Phân bố Nguy cơ Bỏ học (ML)</h2>
            <span className="text-xs text-gray-400">{totalPredicted} SV đã predict</span>
          </div>
          {totalPredicted === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <Brain className="w-10 h-10 text-gray-300 mb-2" />
              <p className="text-sm text-gray-400">Chưa có dữ liệu dự đoán.</p>
              <Link href="/prediction" className="mt-2 text-xs text-blue-600 hover:underline">
                → Chạy Batch Predict
              </Link>
            </div>
          ) : (
            <DonutChart
              data={['low', 'medium', 'high', 'critical']
                .map((id) => ({
                  label: RISK_LABELS[id],
                  value: riskDist.find((r) => r._id === id)?.count || 0,
                  color: RISK_COLORS[id]
                }))
                .filter((d) => d.value > 0)}
            />
          )}
        </div>

        {/* Student status donut */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900">Tình Trạng Sinh Viên</h2>
            <span className="text-xs text-gray-400">{totalStudents} SV tổng</span>
          </div>
          <DonutChart
            data={statusDist
              .filter((s) => s.count > 0)
              .map((s) => ({
                label: STATUS_LABELS[s._id] || s._id,
                value: s.count,
                color: STATUS_COLORS[s._id] || '#9ca3af'
              }))}
          />
        </div>
      </div>

      {/* Risk bar chart */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 mb-6">
        <h2 className="font-semibold text-gray-900 mb-5">
          Phân bố Mức Nguy cơ — Biểu đồ Cột
        </h2>
        <BarChartSVG
          data={['low', 'medium', 'high', 'critical'].map((id) => ({
            label: RISK_LABELS[id],
            value: riskDist.find((r) => r._id === id)?.count || 0,
            color: RISK_COLORS[id]
          }))}
          height={150}
        />
      </div>

      {/* Key metrics table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Bảng Số Liệu Tổng Hợp</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left px-5 py-3 text-gray-600 font-medium">Chỉ số</th>
                <th className="text-right px-5 py-3 text-gray-600 font-medium">Số lượng</th>
                <th className="text-right px-5 py-3 text-gray-600 font-medium">Tỷ lệ</th>
                <th className="text-left px-5 py-3 text-gray-600 font-medium">Đánh giá</th>
              </tr>
            </thead>
            <tbody>
              {[
                {
                  label: 'Sinh viên đang học', value: studyingCount,
                  pct: totalStudents ? (studyingCount / totalStudents * 100).toFixed(1) : '0',
                  color: 'text-green-600', tag: 'Bình thường', tagBg: 'bg-green-100 text-green-800'
                },
                {
                  label: 'Sinh viên bỏ học (thực tế)', value: droppedCount,
                  pct: totalStudents ? (droppedCount / totalStudents * 100).toFixed(1) : '0',
                  color: droppedCount > 0 ? 'text-red-600' : 'text-green-600',
                  tag: droppedCount > 0 ? 'Cần theo dõi' : 'Tốt',
                  tagBg: droppedCount > 0 ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
                },
                {
                  label: 'Nguy cơ cao (ML)', value: highCount + criticalCount,
                  pct: totalPredicted ? ((highCount + criticalCount) / totalPredicted * 100).toFixed(1) : '0',
                  color: (highCount + criticalCount) > 0 ? 'text-orange-600' : 'text-green-600',
                  tag: (highCount + criticalCount) > 10 ? 'Cần can thiệp' : 'Kiểm soát',
                  tagBg: (highCount + criticalCount) > 10 ? 'bg-orange-100 text-orange-800' : 'bg-green-100 text-green-800'
                },
                {
                  label: 'Tổng đã predict', value: totalPredicted,
                  pct: studyingCount ? (totalPredicted / studyingCount * 100).toFixed(1) : '0',
                  color: 'text-blue-600',
                  tag: totalPredicted < studyingCount * 0.5 ? 'Chưa đủ' : 'Đủ mẫu',
                  tagBg: totalPredicted < studyingCount * 0.5 ? 'bg-yellow-100 text-yellow-800' : 'bg-blue-100 text-blue-800'
                }
              ].map((row, i) => (
                <tr key={i} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="px-5 py-3 text-gray-700">{row.label}</td>
                  <td className={`px-5 py-3 text-right font-bold ${row.color}`}>{row.value.toLocaleString()}</td>
                  <td className="px-5 py-3 text-right text-gray-500">{row.pct}%</td>
                  <td className="px-5 py-3">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${row.tagBg}`}>
                      {row.tag}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Quick links */}
      <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { href: '/prediction', label: 'Xem Prediction Dashboard', icon: <TrendingDown className="w-4 h-4" />, color: 'border-blue-200 hover:border-blue-400' },
          { href: '/students?minWarningCount=2', label: 'SV Có Cảnh Báo ≥2', icon: <AlertTriangle className="w-4 h-4" />, color: 'border-orange-200 hover:border-orange-400' },
          { href: '/ai-chat', label: 'Tư vấn AI cho SV cụ thể', icon: <Brain className="w-4 h-4" />, color: 'border-purple-200 hover:border-purple-400' }
        ].map((link) => (
          <Link key={link.href} href={link.href}
            className={`flex items-center gap-2 p-4 bg-white rounded-xl border-2 transition-all ${link.color} text-sm font-medium text-gray-700`}>
            {link.icon} {link.label}
            <ArrowUpRight className="w-3.5 h-3.5 ml-auto" />
          </Link>
        ))}
      </div>
    </div>
  );
}
