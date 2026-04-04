import React, { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/router';
import useSWR from 'swr';
import {
  Send, Bot, User as UserIcon, Brain, Loader2, Trash2, Users
} from 'lucide-react';
import { aiService } from '@services/prediction.service';
import { studentService } from '@services/student.service';
import { SelectField } from '@components/ui';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

const SUGGESTED_QUESTIONS = [
  'Sinh viên này có nguy cơ cao bỏ học không?',
  'Những yếu tố nào ảnh hưởng nhiều nhất đến kết quả học tập?',
  'Cần can thiệp như thế nào để giảm nguy cơ bỏ học?',
  'So sánh sinh viên này với các sinh viên tương tự?',
  'Lập kế hoạch hỗ trợ sinh viên này trong học kỳ tới?'
];

export default function AiChatPage() {
  const router = useRouter();
  const studentId = router.query.studentId as string | undefined;

  const [messages, setMessages] = useState<Message[]>([
    {
      id: '0',
      role: 'assistant',
      content: studentId
        ? '👋 Xin chào! Tôi là AI tư vấn học vụ. Tôi đã được tải thông tin sinh viên. Hãy hỏi tôi bất cứ điều gì về tình trạng của sinh viên này!'
        : '👋 Xin chào! Tôi là AI tư vấn học vụ chuyên phân tích nguy cơ bỏ học. Bạn có thể hỏi tôi về bất kỳ sinh viên nào bằng cách chọn sinh viên từ danh sách, hoặc đặt câu hỏi chung.',
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState(studentId || '');
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const { data: students } = useSWR('students-for-chat', () =>
    studentService.list({ limit: 100, status: 'studying' })
  );

  const { data: selectedStudent } = useSWR(
    selectedStudentId ? `student-${selectedStudentId}` : null,
    () => studentService.getById(selectedStudentId)
  );

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (studentId && studentId !== selectedStudentId) {
      setSelectedStudentId(studentId);
    }
  }, [studentId]);

  const sendMessage = async (text?: string) => {
    const content = text || input.trim();
    if (!content || loading) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content,
      timestamp: new Date()
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const history = messages
        .filter((m) => m.id !== '0')
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await aiService.chat({
        studentId: selectedStudentId || undefined,
        message: content,
        history
      });

      const assistantMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: res.response,
        timestamp: new Date()
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: '❌ Có lỗi xảy ra. Vui lòng kiểm tra API key và thử lại.',
          timestamp: new Date()
        }
      ]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="flex flex-col sm:flex-row h-[calc(100vh-64px)]">
      {/* Sidebar — collapse to top bar on mobile */}
      <div className="sm:w-72 w-full border-b sm:border-b-0 sm:border-r border-gray-200 bg-white flex flex-col flex-shrink-0 max-h-48 sm:max-h-none overflow-auto">
        <div className="p-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900 flex items-center gap-2">
            <Brain className="w-5 h-5 text-purple-600" />
            AI Tư Vấn Học Vụ
          </h2>
          <p className="text-xs text-gray-500 mt-1">Powered by GPT-4o + RAG</p>
        </div>

        {/* Student selector */}
        <div className="p-4 border-b border-gray-100">
          <label className="text-xs font-medium text-gray-600 block mb-2">
            <Users className="w-3 h-3 inline mr-1" />
            Chọn sinh viên để tư vấn
          </label>
          <SelectField
            value={selectedStudentId}
            onChange={(val) => {
              setSelectedStudentId(val);
              if (val) {
                const sv = students?.data.find((s) => s._id === val);
                setMessages([
                  {
                    id: '0',
                    role: 'assistant',
                    content: `✅ Đã tải thông tin sinh viên **${sv?.fullName}** (${sv?.studentCode}). GPA: ${sv?.gpa.toFixed(2)}, Cảnh báo: ${sv?.warningCount}/3. Bạn muốn hỏi gì về sinh viên này?`,
                    timestamp: new Date()
                  }
                ]);
              }
            }}
            placeholder="Tư vấn chung (không cần SV)"
            options={[
              { value: '', label: 'Tư vấn chung (không cần SV)' },
              ...(students?.data.map((s) => ({
                value: s._id,
                label: `${s.fullName} (${s.studentCode})`
              })) ?? [])
            ]}
            className="w-full text-sm border-gray-200 focus:ring-purple-300"
          />
        </div>

        {/* Selected student info */}
        {selectedStudent && (
          <div className="p-4 border-b border-gray-100 bg-purple-50">
            <p className="text-xs font-semibold text-purple-700">{selectedStudent.fullName}</p>
            <p className="text-xs text-gray-500">{selectedStudent.studentCode}</p>
            <div className="grid grid-cols-2 gap-2 mt-2">
              <div className="text-center bg-white rounded p-2">
                <div className="text-sm font-bold text-gray-900">{selectedStudent.gpa.toFixed(2)}</div>
                <div className="text-xs text-gray-500">GPA</div>
              </div>
              <div className="text-center bg-white rounded p-2">
                <div className={`text-sm font-bold ${selectedStudent.warningCount >= 2 ? 'text-red-600' : 'text-gray-900'}`}>
                  {selectedStudent.warningCount}/3
                </div>
                <div className="text-xs text-gray-500">Cảnh báo</div>
              </div>
            </div>
          </div>
        )}

        {/* Clear chat */}
        <div className="p-4 mt-auto border-t border-gray-100">
          <button
            onClick={() => setMessages([{
              id: '0', role: 'assistant',
              content: 'Cuộc hội thoại đã được xoá. Hãy bắt đầu câu hỏi mới!',
              timestamp: new Date()
            }])}
            className="flex items-center gap-2 text-sm text-gray-500 hover:text-red-500 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            Xoá cuộc hội thoại
          </button>
        </div>
      </div>

      {/* Chat area */}
      <div className="flex-1 flex flex-col bg-gray-50">
        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.map((msg) => (
            <div key={msg.id} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                msg.role === 'assistant' ? 'bg-purple-100' : 'bg-blue-100'
              }`}>
                {msg.role === 'assistant' ? (
                  <Bot className="w-4 h-4 text-purple-600" />
                ) : (
                  <UserIcon className="w-4 h-4 text-blue-600" />
                )}
              </div>

              <div className={`max-w-2xl ${msg.role === 'user' ? 'items-end' : 'items-start'} flex flex-col`}>
                <div className={`rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-blue-600 text-white rounded-br-sm'
                    : 'bg-white text-gray-800 border border-gray-200 rounded-bl-sm shadow-sm'
                }`}>
                  {msg.content}
                </div>
                <span className="text-xs text-gray-400 mt-1 px-1">
                  {msg.timestamp.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center">
                <Bot className="w-4 h-4 text-purple-600" />
              </div>
              <div className="bg-white border border-gray-200 rounded-2xl rounded-bl-sm px-4 py-3 shadow-sm">
                <Loader2 className="w-4 h-4 text-purple-500 animate-spin" />
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Suggested questions */}
        {messages.length <= 1 && (
          <div className="px-6 pb-2">
            <p className="text-xs text-gray-400 mb-2">Câu hỏi gợi ý:</p>
            <div className="flex flex-wrap gap-2">
              {SUGGESTED_QUESTIONS.map((q, i) => (
                <button
                  key={i}
                  onClick={() => sendMessage(q)}
                  className="px-3 py-1.5 bg-white border border-gray-200 rounded-full text-xs text-gray-600 hover:border-purple-300 hover:text-purple-700 transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Input */}
        <div className="p-4 bg-white border-t border-gray-200">
          <div className="flex gap-3 items-end">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={selectedStudentId ? 'Hỏi về sinh viên này...' : 'Đặt câu hỏi...'}
              disabled={loading}
              className="flex-1 px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-300 disabled:opacity-50"
            />
            <button
              onClick={() => sendMessage()}
              disabled={loading || !input.trim()}
              className="p-3 bg-purple-600 text-white rounded-xl hover:bg-purple-700 disabled:opacity-50 transition-colors"
            >
              <Send className="w-5 h-5" />
            </button>
          </div>
          <p className="text-xs text-gray-400 mt-2 text-center">
            AI sử dụng RAG để tham khảo dữ liệu sinh viên thực trong hệ thống
          </p>
        </div>
      </div>
    </div>
  );
}
