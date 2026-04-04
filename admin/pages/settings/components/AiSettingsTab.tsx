import React, { useState, useMemo, useEffect } from 'react';
import { Brain, Bot, Server, Sliders, Eye, EyeOff, CheckCircle, AlertCircle } from 'lucide-react';
import { toast } from '@lib/toast';
import { settingService } from '@services/setting.service';
import { useSettingsByGroup } from '@hooks/useSettingsByGroup';
import type { ISettingUpdatePayload } from '@interfaces/setting';

const AI_KEYS = [
  'openai_api_key',
  'openai_chat_model',
  'openai_embedding_model',
  'openai_max_tokens',
  'openai_temperature',
  'ai_rag_top_k',
  'ml_service_url',
  'ml_service_enabled',
  'ml_prediction_threshold'
];

const CHAT_MODELS = [
  { label: 'GPT-4o Mini — Nhanh & Rẻ ⭐', value: 'gpt-4o-mini', badge: 'Recommended', color: 'bg-green-100 text-green-800' },
  { label: 'GPT-4o — Mạnh nhất', value: 'gpt-4o', badge: 'Powerful', color: 'bg-blue-100 text-blue-800' },
  { label: 'GPT-4 Turbo', value: 'gpt-4-turbo', badge: 'Balanced', color: 'bg-purple-100 text-purple-800' },
  { label: 'GPT-3.5 Turbo (Legacy)', value: 'gpt-3.5-turbo', badge: 'Legacy', color: 'bg-gray-100 text-gray-600' }
];

const EMBEDDING_MODELS = [
  { label: 'text-embedding-3-small ⭐', value: 'text-embedding-3-small', badge: 'Recommended' },
  { label: 'text-embedding-3-large', value: 'text-embedding-3-large', badge: 'High accuracy' },
  { label: 'text-embedding-ada-002 (Legacy)', value: 'text-embedding-ada-002', badge: 'Legacy' }
];

function normalizeValue(value: unknown, type: string): string | number | boolean {
  if (value === null || value === undefined) return type === 'boolean' ? true : '';
  if (type === 'boolean') return value === true || value === 'true';
  if (type === 'number') return Number(value);
  return String(value);
}

function ToggleSwitch({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={value}
      onClick={() => onChange(!value)}
      className={`relative inline-flex h-7 w-12 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
        value ? 'bg-blue-600' : 'bg-gray-200'
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow ring-0 transition duration-200 ${
          value ? 'translate-x-5' : 'translate-x-1'
        }`}
      />
    </button>
  );
}

export default function AiSettingsTab() {
  const [saving, setSaving] = useState(false);
  const [testingKey, setTestingKey] = useState(false);
  const [keyTestResult, setKeyTestResult] = useState<'ok' | 'fail' | null>(null);
  const [showApiKey, setShowApiKey] = useState(false);

  const { settings, error, isLoading, mutate } = useSettingsByGroup('ai');

  const { values: apiValues, settingsMeta } = useMemo(() => {
    const nextValues: Record<string, string | number | boolean> = {};
    const nextMeta: Record<string, { name: string; type: string; description?: string }> = {};
    settings.forEach((s) => {
      nextValues[s.key] = normalizeValue(s.value, s.type || 'text');
      nextMeta[s.key] = { name: s.name, type: s.type || 'text', description: s.description };
    });
    return { values: nextValues, settingsMeta: nextMeta };
  }, [settings]);

  const [values, setValues] = useState<Record<string, string | number | boolean>>(apiValues);
  useEffect(() => { setValues(apiValues); }, [apiValues]);

  const set = (key: string, val: string | number | boolean) =>
    setValues((prev) => ({ ...prev, [key]: val }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: ISettingUpdatePayload[] = AI_KEYS
        .filter((k) => values[k] !== undefined)
        .map((key) => {
          const meta = settingsMeta[key];
          let val: any = values[key];
          if (meta?.type === 'number') val = Number(val);
          if (meta?.type === 'boolean') val = val === true || val === 'true';
          return { key, value: val };
        });
      await settingService.updateMultiple(payload);
      await mutate();
      setKeyTestResult(null);
      toast.success('Đã lưu cài đặt AI & ML');
    } catch {
      toast.error('Lưu thất bại');
    } finally {
      setSaving(false);
    }
  };

  const handleTestApiKey = async () => {
    const apiKey = String(values.openai_api_key || '');
    if (!apiKey || !apiKey.startsWith('sk-')) {
      toast.error('API Key không hợp lệ (phải bắt đầu bằng "sk-")');
      return;
    }
    setTestingKey(true);
    setKeyTestResult(null);
    try {
      // Quick test call to OpenAI models list (no tokens used)
      const res = await fetch('https://api.openai.com/v1/models', {
        headers: { Authorization: `Bearer ${apiKey}` }
      });
      setKeyTestResult(res.ok ? 'ok' : 'fail');
      if (res.ok) toast.success('API Key hợp lệ ✅');
      else toast.error('API Key không hợp lệ hoặc hết hạn');
    } catch {
      setKeyTestResult('fail');
      toast.error('Không kết nối được OpenAI');
    } finally {
      setTestingKey(false);
    }
  };

  const mlEnabled = values.ml_service_enabled === true || values.ml_service_enabled === 'true';

  if (isLoading) return <div className="animate-pulse rounded-2xl bg-gray-100 h-96" />;
  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-700 text-sm">
        Không tải được cài đặt AI. Vui lòng chạy migration trước:{' '}
        <code className="bg-red-100 px-1 rounded font-mono">yarn migrate</code>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="w-full space-y-6">
      {/* ─── OpenAI Section ─────────────────────────────────── */}
      <div className="rounded-2xl border border-gray-200 bg-white shadow-sm overflow-hidden">
        <div className="bg-gradient-to-r from-violet-50 to-purple-50 px-6 py-5 border-b border-gray-100">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white shadow-sm border border-gray-100">
              <Brain className="h-6 w-6 text-purple-600" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">OpenAI Configuration</h2>
              <p className="text-sm text-gray-600 mt-0.5">
                Cấu hình GPT model và embedding model cho tính năng AI chat & phân tích
              </p>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* API Key */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              OpenAI API Key{' '}
              <span className="text-red-500">*</span>
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  type={showApiKey ? 'text' : 'password'}
                  value={String(values.openai_api_key ?? '')}
                  onChange={(e) => { set('openai_api_key', e.target.value); setKeyTestResult(null); }}
                  className={`w-full px-3 py-2.5 pr-10 border rounded-lg font-mono text-sm focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition ${
                    keyTestResult === 'ok' ? 'border-green-400 bg-green-50' :
                    keyTestResult === 'fail' ? 'border-red-400 bg-red-50' : 'border-gray-300'
                  }`}
                  placeholder="sk-proj-..."
                  autoComplete="off"
                />
                <button
                  type="button"
                  onClick={() => setShowApiKey((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <button
                type="button"
                onClick={handleTestApiKey}
                disabled={testingKey}
                className="flex items-center gap-2 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 text-sm font-medium transition disabled:opacity-50"
              >
                {testingKey ? (
                  <span className="animate-spin w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full" />
                ) : keyTestResult === 'ok' ? (
                  <CheckCircle className="w-4 h-4 text-green-600" />
                ) : keyTestResult === 'fail' ? (
                  <AlertCircle className="w-4 h-4 text-red-600" />
                ) : null}
                Test Key
              </button>
            </div>
            <p className="text-xs text-gray-500 mt-1.5">
              Lấy API key tại{' '}
              <a href="https://platform.openai.com/api-keys" target="_blank" rel="noreferrer" className="text-purple-600 hover:underline">
                platform.openai.com/api-keys
              </a>
            </p>
          </div>

          {/* Chat Model */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Chat Model (GPT)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {CHAT_MODELS.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => set('openai_chat_model', m.value)}
                  className={`text-left p-3.5 rounded-xl border-2 transition-all ${
                    values.openai_chat_model === m.value
                      ? 'border-purple-500 bg-purple-50'
                      : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-medium text-sm text-gray-900">{m.value}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${m.color}`}>
                      {m.badge}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500">{m.label}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Embedding Model */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Embedding Model (RAG)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {EMBEDDING_MODELS.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => set('openai_embedding_model', m.value)}
                  className={`text-left p-3 rounded-xl border-2 transition-all ${
                    values.openai_embedding_model === m.value
                      ? 'border-purple-500 bg-purple-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <span className="text-xs font-mono font-semibold text-gray-800 block">{m.value}</span>
                  <span className={`text-xs mt-1 px-1.5 py-0.5 rounded font-medium ${
                    m.badge === 'Recommended' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
                  }`}>{m.badge}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Advanced params */}
          <div className="border-t border-gray-100 pt-6">
            <div className="flex items-center gap-2 text-gray-700 mb-4">
              <Sliders className="h-4 w-4 text-gray-400" />
              <span className="font-medium text-sm">Tham số nâng cao</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Max Tokens
                  <span className="ml-1 text-xs text-gray-400 font-normal">(100–4000)</span>
                </label>
                <input
                  type="number"
                  min={100} max={4000} step={100}
                  value={Number(values.openai_max_tokens ?? 2000)}
                  onChange={(e) => set('openai_max_tokens', e.target.value)}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 text-sm transition"
                />
                <p className="text-xs text-gray-400 mt-1">Độ dài tối đa của response</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Temperature
                  <span className="ml-1 text-xs text-gray-400 font-normal">(0.0–1.0)</span>
                </label>
                <input
                  type="number"
                  min={0} max={1} step={0.05}
                  value={Number(values.openai_temperature ?? 0.3)}
                  onChange={(e) => set('openai_temperature', e.target.value)}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 text-sm transition"
                />
                <p className="text-xs text-gray-400 mt-1">Thấp = chính xác, cao = sáng tạo</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  RAG Top-K
                  <span className="ml-1 text-xs text-gray-400 font-normal">(1–20)</span>
                </label>
                <input
                  type="number"
                  min={1} max={20}
                  value={Number(values.ai_rag_top_k ?? 5)}
                  onChange={(e) => set('ai_rag_top_k', e.target.value)}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 text-sm transition"
                />
                <p className="text-xs text-gray-400 mt-1">Số SV tương tự đưa vào context</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ─── ML Service Section ───────────────────────────────── */}
      <div className="rounded-2xl border border-gray-200 bg-white shadow-sm overflow-hidden">
        <div className="bg-gradient-to-r from-blue-50 to-cyan-50 px-6 py-5 border-b border-gray-100">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white shadow-sm border border-gray-100">
              <Bot className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Python ML Service</h2>
              <p className="text-sm text-gray-600 mt-0.5">
                XGBoost model dự báo nguy cơ bỏ học — chạy tại <code className="bg-blue-100 px-1 rounded">ml-service/</code>
              </p>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-5">
          {/* ML toggle */}
          <div className="flex items-center justify-between rounded-xl bg-gray-50 px-4 py-3 border border-gray-100">
            <div>
              <p className="font-medium text-gray-900 text-sm">Bật ML Service (XGBoost)</p>
              <p className="text-xs text-gray-500 mt-0.5">
                Khi tắt sẽ dùng rule-based fallback (GPA + cảnh báo + nợ HP)
              </p>
            </div>
            <ToggleSwitch value={mlEnabled} onChange={(v) => set('ml_service_enabled', v)} />
          </div>

          {/* ML URL */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              <Server className="inline w-4 h-4 mr-1 text-gray-400" />
              ML Service URL
            </label>
            <input
              type="url"
              value={String(values.ml_service_url ?? 'http://localhost:8000')}
              onChange={(e) => set('ml_service_url', e.target.value)}
              disabled={!mlEnabled}
              className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm font-mono transition disabled:opacity-50 disabled:bg-gray-50"
              placeholder="http://localhost:8000"
            />
            <p className="text-xs text-gray-500 mt-1.5">
              Khởi động service:{' '}
              <code className="bg-gray-100 px-1.5 py-0.5 rounded font-mono text-xs">
                cd ml-service && source venv/bin/activate && uvicorn main:app --port 8000
              </code>
            </p>
          </div>

          {/* Prediction threshold */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Ngưỡng dự báo (Threshold){' '}
              <span className="text-gray-400 font-normal">— hiện tại: {Number(values.ml_prediction_threshold ?? 0.5).toFixed(2)}</span>
            </label>
            <input
              type="range"
              min={0.1} max={0.9} step={0.05}
              value={Number(values.ml_prediction_threshold ?? 0.5)}
              onChange={(e) => set('ml_prediction_threshold', parseFloat(e.target.value))}
              disabled={!mlEnabled}
              className="w-full accent-blue-600 disabled:opacity-50"
            />
            <div className="flex justify-between text-xs text-gray-400 mt-1">
              <span>0.1 — Nhạy (nhiều cảnh báo)</span>
              <span>0.9 — Chặt (ít cảnh báo)</span>
            </div>
          </div>
        </div>
      </div>

      {/* ─── Save footer ──────────────────────────────────────── */}
      <div className="flex items-center justify-end gap-3 pt-2">
        <p className="text-sm text-gray-500 flex-1">
          Cài đặt được lưu vào database và có hiệu lực ngay lập tức (không cần restart).
        </p>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-purple-600 text-white font-medium rounded-lg hover:bg-purple-700 focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition"
        >
          <Brain className="h-4 w-4" />
          {saving ? 'Đang lưu...' : 'Lưu cài đặt AI'}
        </button>
      </div>
    </form>
  );
}
