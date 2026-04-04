import React, { useState, useRef, useEffect } from 'react';
import useSWR from 'swr';
import { Brain, Send, User, Bot, Sparkles } from 'lucide-react';
import { useCurrentUserStore } from 'src/stores';
import { studentProfileService, userAiService } from '@services/student-profile.service';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

const SUGGESTED = [
  'Tôi cần cải thiện điều gì để tăng GPA?',
  'Học bổng nào phù hợp với tôi?',
  'Làm gì khi có môn học yếu?',
  'Cách đăng ký học lại?',
];

export default function UserAiChatPage() {
  const { currentUser } = useCurrentUserStore();
  const [messages, setMessages] = useState<Message[]>([{
    role: 'assistant',
    content: 'Xin chào! Tôi là trợ lý AI tư vấn học vụ. Tôi sẽ phân tích kết quả học tập và đưa ra lời khuyên phù hợp với bạn. Bạn muốn hỏi gì?'
  }]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const { data: myProfile } = useSWR(
    currentUser?._id ? 'my-profile' : null,
    () => studentProfileService.getMyProfile(currentUser!._id)
  );

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    const userMsg: Message = { role: 'user', content: trimmed };
    const updated = [...messages, userMsg];
    setMessages(updated);
    setInput('');
    setLoading(true);
    try {
      const result = await userAiService.chat({
        studentId: myProfile?._id,
        message: trimmed,
        history: updated.slice(0, -1).slice(-12),
      });
      setMessages(prev => [...prev, { role: 'assistant', content: result.response }]);
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: '❌ Không thể kết nối AI. Vui lòng thử lại sau.' }]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(input); }
  };

  return (
    /* Full-screen column — chiều cao khả dụng = màn hình trừ top-bar (lg thì không có top-bar) */
    <div className="flex flex-col h-[calc(100vh-56px)] lg:h-screen max-w-3xl mx-auto w-full">

      {/* ── Header ── */}
      <div className="flex items-center gap-3 px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-100 bg-white flex-shrink-0">
        <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center flex-shrink-0 shadow-sm">
          <Brain className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="font-bold text-gray-900 text-sm sm:text-base">Tư vấn AI học vụ</h1>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            <p className="text-xs text-gray-400">AI sẵn sàng · Phân tích dựa trên hồ sơ của bạn</p>
          </div>
        </div>
      </div>

      {/* ── Messages ── */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 sm:py-5 space-y-4 min-h-0">
        {messages.map((msg, i) => (
          <div key={i} className={`flex gap-2.5 sm:gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            {msg.role === 'assistant' && (
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center flex-shrink-0 mt-0.5 shadow-sm">
                <Bot className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" />
              </div>
            )}
            <div className={`max-w-[85%] sm:max-w-[78%] px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-2xl text-sm leading-relaxed
              ${msg.role === 'user'
                ? 'bg-blue-600 text-white rounded-br-sm'
                : 'bg-white border border-gray-100 text-gray-800 rounded-bl-sm shadow-sm'}`}>
              {msg.content}
            </div>
            {msg.role === 'user' && (
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                <User className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-600" />
              </div>
            )}
          </div>
        ))}

        {/* Loading bubble */}
        {loading && (
          <div className="flex gap-2.5 sm:gap-3 justify-start">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center flex-shrink-0">
              <Bot className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" />
            </div>
            <div className="bg-white border border-gray-100 px-4 py-3 rounded-2xl rounded-bl-sm shadow-sm">
              <div className="flex gap-1 items-center">
                <span className="w-2 h-2 rounded-full bg-gray-300 animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 rounded-full bg-gray-300 animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 rounded-full bg-gray-300 animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* ── Suggestions (chỉ hiện khi chỉ có 1 tin nhắn) ── */}
      {messages.length === 1 && (
        <div className="px-4 sm:px-6 pb-3 flex-shrink-0">
          <div className="flex items-center gap-1.5 mb-2.5">
            <Sparkles className="w-3.5 h-3.5 text-purple-500" />
            <span className="text-xs text-gray-400 font-medium">Câu hỏi gợi ý</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {SUGGESTED.map(q => (
              <button key={q} onClick={() => sendMessage(q)}
                className="text-xs border border-gray-200 rounded-full px-3 py-1.5 text-gray-600 hover:border-purple-300 hover:text-purple-700 hover:bg-purple-50 transition-colors text-left">
                {q}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── Input ── */}
      <div className="px-4 sm:px-6 pb-4 pt-3 border-t border-gray-100 bg-white flex-shrink-0">
        <form onSubmit={e => { e.preventDefault(); sendMessage(input); }}
          className="flex items-end gap-2 bg-gray-50 rounded-2xl border border-gray-200 focus-within:border-blue-300 focus-within:ring-2 focus-within:ring-blue-100 px-3 sm:px-4 py-2 sm:py-2.5 transition-all">
          <textarea ref={inputRef} value={input} onChange={e => setInput(e.target.value)}
            onKeyDown={handleKey} disabled={loading} rows={1}
            placeholder="Nhập câu hỏi... (Enter để gửi, Shift+Enter xuống dòng)"
            className="flex-1 bg-transparent text-sm text-gray-800 placeholder-gray-400 resize-none outline-none
              max-h-28 min-h-[1.5rem] overflow-y-auto leading-relaxed"
            style={{ height: 'auto' }}
            onInput={e => {
              const t = e.currentTarget;
              t.style.height = 'auto';
              t.style.height = `${Math.min(t.scrollHeight, 112)}px`;
            }} />
          <button type="submit" disabled={loading || !input.trim()}
            className="flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex-shrink-0">
            <Send className="w-4 h-4" />
          </button>
        </form>
        <p className="text-xs text-gray-400 text-center mt-2">AI có thể mắc lỗi. Hãy tham khảo thêm từ cố vấn học vụ.</p>
      </div>
    </div>
  );
}
