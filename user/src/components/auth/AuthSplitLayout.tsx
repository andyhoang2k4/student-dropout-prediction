import React from 'react';
import { Lock } from 'lucide-react';

interface AuthSplitLayoutProps {
  children: React.ReactNode;
}

export function AuthSplitLayout({ children }: AuthSplitLayoutProps) {
  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      <div className="relative w-full md:w-1/2 min-h-[280px] md:min-h-screen flex items-center justify-center bg-gradient-to-br from-violet-500 via-purple-600 to-purple-800 overflow-hidden">
        <div
          className="absolute top-0 left-0 w-[180%] h-[120%] -translate-x-1/4 -translate-y-1/4 rounded-full bg-white/5"
          aria-hidden
        />
        <div
          className="absolute bottom-0 right-0 w-[100%] h-[80%] translate-x-1/4 translate-y-1/4 rounded-full bg-purple-400/10"
          aria-hidden
        />
        <div className="relative z-10 px-8 py-12 text-center max-w-md">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-white/10 border border-white/20 mb-6">
            <Lock className="w-7 h-7 text-white" strokeWidth={2} />
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-white tracking-tight">
            Chào mừng đến với cổng sinh viên
          </h1>
          <p className="mt-4 text-base text-white/90 leading-relaxed">
            Đăng nhập để theo dõi học tập, nguy cơ bỏ học và nhận hỗ trợ từ hệ thống.
          </p>
        </div>
      </div>
      <div className="flex-1 flex flex-col items-center justify-center bg-white px-6 py-10 md:py-12">
        <div className="w-full max-w-[400px]">{children}</div>
      </div>
    </div>
  );
}
