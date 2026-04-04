import React, { useState } from 'react';
import useSWR from 'swr';
import Link from 'next/link';
import {
  TrendingDown, AlertTriangle, Users, CheckCircle, Eye,
  RefreshCw, BarChart3, Brain
} from 'lucide-react';
import { predictionService } from '@services/prediction.service';
import { studentService } from '@services/student.service';

const RISK_LABELS: Record<string, string> = {
  low: 'Thấp', medium: 'Trung bình', high: 'Cao', critical: 'Nghiêm trọng'
};

const RISK_COLORS: Record<string, string> = {
  low: '#16a34a',
  medium: '#ca8a04',
  high: '#ea580c',
  critical: '#dc2626'
};

const RISK_BG: Record<string, string> = {
  low: 'bg-green-50 border-green-200',
  medium: 'bg-yellow-50 border-yellow-200',
  high: 'bg-orange-50 border-orange-200',
  critical: 'bg-red-50 border-red-200'
};

export default function PredictionDashboard() {
  const [batchRunning, setBatchRunning] = useState(false);
  const [batchResult, setBatchResult] = useState<any>(null);

  const { data: dashData, isLoading: dashLoading } = useSWR(
    'prediction-dashboard',
    () => predictionService.getDashboard(),
    { refreshInterval: 60000 }
  );

  const { data: highRisk } = useSWR(
    'high-risk-students',
    () => studentService.getHighRisk(15)
  );

  const { data: studentStats } = useSWR(
    'student-stats',
    () => studentService.getStats()
  );

  const handleBatchPredict = async () => {
    if (!highRisk) return;
    setBatchRunning(true);
    try {
      const ids = highRisk.map((s) => s._id);
      const result = await predictionService.batchPredict(ids);
      setBatchResult(result.summary);
    } catch (err) {
      alert('Batch predict thất bại');
    } finally {
      setBatchRunning(false);
    }
  };

  const riskDist = dashData?.riskDistribution || [];
  const recentHighRisk = dashData?.recentHighRisk || [];
  const totalByRisk = riskDist.reduce((s: number, r: any) => s + r.count, 0);

  return (
    <div className="p-4 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900 flex items-center gap-2">
            <TrendingDown className="w-7 h-7 text-blue-600" />
            Dashboard Dự Báo Nguy Cơ Bỏ Học
          </h1>
          <p className="text-gray-500 mt-1">Tổng quan nguy cơ bỏ học toàn trường</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={handleBatchPredict}
            disabled={batchRunning}
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            {batchRunning ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Brain className="w-4 h-4" />}
            {batchRunning ? 'Đang chạy...' : 'Predict SV nguy cơ cao'}
          </button>
          <Link
            href="/ai-chat"
            className="flex items-center gap-2 border border-purple-200 text-purple-700 px-4 py-2 rounded-lg hover:bg-purple-50 transition-colors"
          >
            <Brain className="w-4 h-4" />
            AI Console
          </Link>
        </div>
      </div>

      {/* Batch result banner */}
      {batchResult && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
          <h3 className="font-semibold text-blue-800 mb-2">✅ Kết quả Batch Predict</h3>
          <div className="grid grid-cols-5 gap-4 text-sm">
            <div><span className="text-gray-500">Tổng: </span><strong>{batchResult.total}</strong></div>
            <div><span className="text-gray-500">Thành công: </span><strong className="text-green-700">{batchResult.successful}</strong></div>
            {Object.entries(batchResult.byRiskLevel || {}).map(([level, count]: any) => (
              <div key={level}>
                <span className="text-gray-500">{RISK_LABELS[level]}: </span>
                <strong style={{ color: RISK_COLORS[level] }}>{count}</strong>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Nguy cơ Thấp', key: 'low', icon: <CheckCircle className="w-5 h-5" /> },
          { label: 'Nguy cơ Trung bình', key: 'medium', icon: <BarChart3 className="w-5 h-5" /> },
          { label: 'Nguy cơ Cao', key: 'high', icon: <AlertTriangle className="w-5 h-5" /> },
          { label: 'Nghiêm trọng', key: 'critical', icon: <TrendingDown className="w-5 h-5" /> }
        ].map(({ label, key, icon }) => {
          const item = riskDist.find((r: any) => r._id === key);
          const count = item?.count || 0;
          const pct = totalByRisk > 0 ? ((count / totalByRisk) * 100).toFixed(1) : '0.0';
          return (
            <div key={key} className={`rounded-xl border p-5 ${RISK_BG[key]}`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-600">{label}</span>
                <span style={{ color: RISK_COLORS[key] }}>{icon}</span>
              </div>
              <div className="text-3xl font-bold" style={{ color: RISK_COLORS[key] }}>
                {dashLoading ? '—' : count}
              </div>
              <div className="text-sm text-gray-500 mt-1">{pct}% tổng sinh viên đã predict</div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* High risk students */}
        <div className="bg-white rounded-xl border border-gray-200">
          <div className="p-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="font-semibold flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-orange-500" />
              Sinh Viên Nguy Cơ Cao (Rule-based)
            </h2>
            <Link href="/students?minWarningCount=2" className="text-sm text-blue-600 hover:underline">
              Xem tất cả
            </Link>
          </div>
          <div className="divide-y divide-gray-100">
            {!highRisk && (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600" />
              </div>
            )}
            {highRisk?.slice(0, 8).map((s) => (
              <div key={s._id} className="flex items-center justify-between px-4 py-3 hover:bg-gray-50">
                <div>
                  <p className="text-sm font-medium text-gray-900">{s.fullName}</p>
                  <p className="text-xs text-gray-500">
                    {s.studentCode} · GPA: <span className={s.gpa < 2 ? 'text-red-600 font-semibold' : ''}>{s.gpa.toFixed(2)}</span>
                    {s.warningCount > 0 && <span className="text-orange-600 ml-2">⚠️ {s.warningCount} cảnh báo</span>}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Link
                    href={`/prediction/${s._id}`}
                    className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                  >
                    <Eye className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent high-risk predictions */}
        <div className="bg-white rounded-xl border border-gray-200">
          <div className="p-4 border-b border-gray-100">
            <h2 className="font-semibold flex items-center gap-2">
              <Brain className="w-5 h-5 text-purple-500" />
              Dự Đoán Nguy Cơ Gần Đây (ML Model)
            </h2>
          </div>
          <div className="divide-y divide-gray-100">
            {recentHighRisk.length === 0 && (
              <div className="py-8 text-center text-gray-400 text-sm">
                Chưa có dự đoán. Chạy batch predict để bắt đầu.
              </div>
            )}
            {recentHighRisk.map((p: any) => (
              <div key={p._id} className="flex items-center justify-between px-4 py-3 hover:bg-gray-50">
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {p.studentId?.fullName || p.studentId}
                  </p>
                  <p className="text-xs text-gray-500">{p.studentId?.studentCode}</p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="text-sm font-bold" style={{ color: RISK_COLORS[p.riskLevel] }}>
                      {p.riskScore}/100
                    </div>
                    <div className="text-xs text-gray-400">{RISK_LABELS[p.riskLevel]}</div>
                  </div>
                  <Link
                    href={`/prediction/${p.studentId?._id || p.studentId}`}
                    className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg"
                  >
                    <Eye className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
