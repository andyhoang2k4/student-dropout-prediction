import React, { useState } from 'react';
import useSWR from 'swr';
import { useRouter } from 'next/router';
import Link from 'next/link';
import {
  ArrowLeft, Brain, TrendingDown, AlertTriangle, CheckCircle,
  RefreshCw, MessageSquare, BookOpen, CreditCard, Home
} from 'lucide-react';
import { studentService } from '@services/student.service';
import { predictionService, aiService, PredictionResult } from '@services/prediction.service';

const RISK_CONFIG = {
  low: { label: 'Nguy cơ Thấp', color: 'text-green-600', bg: 'bg-green-50 border-green-200', bar: 'bg-green-500' },
  medium: { label: 'Nguy cơ Trung Bình', color: 'text-yellow-600', bg: 'bg-yellow-50 border-yellow-200', bar: 'bg-yellow-500' },
  high: { label: 'Nguy cơ Cao', color: 'text-orange-600', bg: 'bg-orange-50 border-orange-200', bar: 'bg-orange-500' },
  critical: { label: 'Nguy cơ Nghiêm Trọng', color: 'text-red-600', bg: 'bg-red-50 border-red-200', bar: 'bg-red-600' }
};

export default function StudentPredictionPage() {
  const router = useRouter();
  const studentId = router.query.id as string;
  const [predicting, setPredicting] = useState(false);
  const [currentPrediction, setCurrentPrediction] = useState<PredictionResult | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<any>(null);

  const { data: student } = useSWR(
    studentId ? `student-${studentId}` : null,
    () => studentService.getById(studentId)
  );

  const { data: latestPred, mutate: mutatePred } = useSWR(
    studentId ? `pred-latest-${studentId}` : null,
    () => predictionService.getLatest(studentId),
    { onSuccess: (d) => d && setCurrentPrediction(d) }
  );

  const { data: history } = useSWR(
    studentId ? `pred-history-${studentId}` : null,
    () => predictionService.getHistory(studentId, 5)
  );

  const handlePredict = async () => {
    if (!studentId) return;
    setPredicting(true);
    try {
      const result = await predictionService.predict(studentId);
      setCurrentPrediction(result);
      mutatePred(result);
    } catch (err) {
      alert('Dự đoán thất bại. Vui lòng thử lại.');
    } finally {
      setPredicting(false);
    }
  };

  const handleAiAnalyze = async () => {
    if (!studentId) return;
    setAnalyzing(true);
    try {
      const result = await aiService.analyze(studentId);
      setAiAnalysis(result);
    } catch (err) {
      alert('Phân tích AI thất bại.');
    } finally {
      setAnalyzing(false);
    }
  };

  const pred = currentPrediction || latestPred;
  const riskCfg = pred ? RISK_CONFIG[pred.riskLevel] : null;

  if (!student) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-5xl mx-auto">
      {/* Back button */}
      <Link href="/students" className="flex items-center gap-2 text-gray-500 hover:text-gray-700 mb-6">
        <ArrowLeft className="w-4 h-4" />
        Quay lại danh sách
      </Link>

      {/* Student header */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{student.fullName}</h1>
            <p className="text-gray-500 mt-1">
              {student.studentCode} ·{' '}
              {typeof student.classId === 'object' ? student.classId.name : student.classId}
            </p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={handlePredict}
              disabled={predicting}
              className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
            >
              {predicting ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <TrendingDown className="w-4 h-4" />
              )}
              {predicting ? 'Đang dự đoán...' : 'Chạy dự đoán'}
            </button>

            <button
              onClick={handleAiAnalyze}
              disabled={analyzing}
              className="flex items-center gap-2 bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 disabled:opacity-50 transition-colors"
            >
              {analyzing ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Brain className="w-4 h-4" />
              )}
              {analyzing ? 'AI đang phân tích...' : 'Phân tích AI'}
            </button>

            <Link
              href={`/ai-chat?studentId=${studentId}`}
              className="flex items-center gap-2 border border-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <MessageSquare className="w-4 h-4" />
              Chat AI
            </Link>
          </div>
        </div>

        {/* Student quick stats */}
        <div className="grid grid-cols-4 gap-4 mt-6">
          {[
            { label: 'GPA', value: student.gpa.toFixed(2) + '/4.0', icon: <BookOpen className="w-4 h-4" />, color: student.gpa < 2 ? 'text-red-600' : 'text-green-600' },
            { label: 'Cảnh báo HV', value: student.warningCount + '/3', icon: <AlertTriangle className="w-4 h-4" />, color: student.warningCount >= 2 ? 'text-red-600' : student.warningCount >= 1 ? 'text-orange-600' : 'text-gray-600' },
            { label: 'Nợ học phí', value: student.tuitionDebt ? `${(student.tuitionDebtAmount / 1_000_000).toFixed(1)}M` : 'Không', icon: <CreditCard className="w-4 h-4" />, color: student.tuitionDebt ? 'text-red-600' : 'text-green-600' },
            { label: 'Khu vực', value: { urban: 'Thành thị', rural: 'Nông thôn', remote: 'Vùng xa' }[student.residenceType], icon: <Home className="w-4 h-4" />, color: 'text-gray-600' }
          ].map((s, i) => (
            <div key={i} className="bg-gray-50 rounded-lg p-3">
              <div className="flex items-center gap-2 text-gray-500 text-xs mb-1">
                {s.icon}{s.label}
              </div>
              <div className={`text-lg font-bold ${s.color}`}>{s.value}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Prediction Result */}
      {pred && riskCfg && (
        <div className={`rounded-xl border p-6 mb-6 ${riskCfg.bg}`}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <TrendingDown className="w-5 h-5" />
              Kết Quả Dự Đoán
            </h2>
            <span className={`text-sm text-gray-500`}>
              {new Date(pred.createdAt).toLocaleString('vi-VN')}
            </span>
          </div>

          {/* Risk meter */}
          <div className="flex items-center gap-6 mb-6">
            <div className="relative w-32 h-32">
              <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                <circle cx="50" cy="50" r="40" fill="none" stroke="#e5e7eb" strokeWidth="10" />
                <circle
                  cx="50" cy="50" r="40"
                  fill="none"
                  stroke={pred.riskLevel === 'critical' ? '#dc2626' : pred.riskLevel === 'high' ? '#ea580c' : pred.riskLevel === 'medium' ? '#ca8a04' : '#16a34a'}
                  strokeWidth="10"
                  strokeDasharray={`${2 * Math.PI * 40 * pred.riskScore / 100} ${2 * Math.PI * 40}`}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className={`text-2xl font-bold ${riskCfg.color}`}>{pred.riskScore}</span>
                <span className="text-xs text-gray-500">/ 100</span>
              </div>
            </div>

            <div className="flex-1">
              <div className={`text-2xl font-bold ${riskCfg.color} mb-1`}>{riskCfg.label}</div>
              <div className="text-gray-600 text-sm mb-3">
                Xác suất bỏ học: <strong>{(pred.dropoutProbability * 100).toFixed(1)}%</strong>
              </div>

              {/* Risk factors */}
              {pred.mainRiskFactors.length > 0 && (
                <div>
                  <p className="text-sm font-medium text-gray-700 mb-2">Yếu tố nguy cơ chính:</p>
                  <div className="flex flex-wrap gap-2">
                    {pred.mainRiskFactors.map((f, i) => (
                      <span key={i} className="px-2 py-1 bg-white rounded-full text-xs border border-red-200 text-red-700">
                        ⚠️ {f}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Recommendations */}
          {pred.recommendations.length > 0 && (
            <div>
              <p className="font-medium text-gray-700 mb-3">Khuyến nghị can thiệp:</p>
              <div className="space-y-2">
                {pred.recommendations.map((r, i) => (
                  <div key={i} className="flex items-start gap-2 bg-white rounded-lg p-3 border border-gray-100">
                    <CheckCircle className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0" />
                    <span className="text-sm text-gray-700">{r}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Feature importances (top 5) */}
          {pred.featureImportances.length > 0 && (
            <div className="mt-6">
              <p className="font-medium text-gray-700 mb-3">Mức độ ảnh hưởng của các yếu tố (SHAP):</p>
              <div className="space-y-2">
                {pred.featureImportances.slice(0, 5).map((fi, i) => {
                  const maxImp = Math.max(...pred.featureImportances.slice(0, 5).map(f => Math.abs(f.importance)));
                  const width = maxImp > 0 ? (Math.abs(fi.importance) / maxImp * 100) : 0;
                  const isPositive = fi.importance > 0;
                  return (
                    <div key={i} className="flex items-center gap-3">
                      <span className="text-xs text-gray-500 w-40 text-right">{fi.feature}</span>
                      <div className="flex-1 bg-gray-100 rounded-full h-2 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${isPositive ? riskCfg.bar : 'bg-green-500'}`}
                          style={{ width: `${width}%` }}
                        />
                      </div>
                      <span className={`text-xs font-medium w-12 ${isPositive ? riskCfg.color : 'text-green-600'}`}>
                        {fi.importance > 0 ? '+' : ''}{fi.importance.toFixed(3)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* AI Analysis */}
      {(aiAnalysis || pred?.aiAnalysis) && (
        <div className="bg-white rounded-xl border border-purple-200 p-6 mb-6">
          <h2 className="text-lg font-semibold flex items-center gap-2 mb-4 text-purple-700">
            <Brain className="w-5 h-5" />
            Phân Tích AI (GPT-4o)
          </h2>
          <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
            {aiAnalysis?.analysis || pred?.aiAnalysis}
          </p>
        </div>
      )}

      {/* Prediction History */}
      {history && history.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold mb-4">Lịch Sử Dự Đoán</h2>
          <div className="space-y-3">
            {history.map((h) => (
              <div key={h._id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${RISK_CONFIG[h.riskLevel]?.bg} ${RISK_CONFIG[h.riskLevel]?.color}`}>
                    {RISK_CONFIG[h.riskLevel]?.label}
                  </span>
                  <span className="text-sm text-gray-600">Điểm: {h.riskScore}/100</span>
                </div>
                <span className="text-xs text-gray-400">
                  {new Date(h.createdAt).toLocaleString('vi-VN')}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
