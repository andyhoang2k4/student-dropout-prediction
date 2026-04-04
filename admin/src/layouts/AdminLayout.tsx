import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import getConfig from 'next/config';
import { authService } from '@services/auth.service';
import { useCurrentUserStore, usePublicSiteSettingsStore } from 'src/stores';
import { LazyHydrate } from '@components/common';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from '@components/ui';
import {
  LayoutDashboard,
  Users,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronDown,
  PanelLeft,
  PanelLeftClose,
  GraduationCap,
  BookOpen,
  TrendingDown,
  Brain,
  School,
  BarChart3
} from 'lucide-react';

interface MenuItem {
  title: string;
  path: string;
  icon: React.ReactNode;
}

interface MenuGroup {
  groupKey?: string;
  items: MenuItem[];
}

const menuGroups: MenuGroup[] = [
  {
    items: [
      { title: 'Dashboard', path: '/dashboard', icon: <LayoutDashboard className="w-5 h-5" /> }
    ]
  },
  {
    groupKey: 'HỌC VỤ',
    items: [
      { title: 'Sinh viên', path: '/students', icon: <GraduationCap className="w-5 h-5" /> },
      { title: 'Lớp học', path: '/classes', icon: <School className="w-5 h-5" /> },
      { title: 'Khoa & Ngành', path: '/faculties', icon: <BookOpen className="w-5 h-5" /> }
    ]
  },
  {
    groupKey: 'AI & PHÂN TÍCH',
    items: [
      { title: 'Dự báo bỏ học', path: '/prediction', icon: <TrendingDown className="w-5 h-5" /> },
      { title: 'Báo cáo & Thống kê', path: '/reports', icon: <BarChart3 className="w-5 h-5" /> },
      { title: 'Tư vấn AI', path: '/ai-chat', icon: <Brain className="w-5 h-5" /> }
    ]
  },
  {
    groupKey: 'HỆ THỐNG',
    items: [
      { title: 'Người dùng', path: '/users', icon: <Users className="w-5 h-5" /> },
      { title: 'Cài đặt', path: '/settings', icon: <Settings className="w-5 h-5" /> }
    ]
  }
];

// flatten for active-check reuse
const menuConfig: MenuItem[] = menuGroups.flatMap((g) => g.items);

interface AdminLayoutProps {
  children: React.ReactNode;
}

const { publicRuntimeConfig } = getConfig() || {};
const ADMIN_BASE_URL = publicRuntimeConfig?.SITE_URL || (typeof window !== 'undefined' ? window.location.origin : '');

function resolveUrl(url: string) {
  if (!url) return '';
  return url.startsWith('http') ? url : `${ADMIN_BASE_URL}${url.startsWith('/') ? '' : '/'}${url}`;
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  const router = useRouter();
  const { currentUser, clearCurrentUser } = useCurrentUserStore();
  const { site_name, site_logo } = usePublicSiteSettingsStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  // Auto-collapse on iPad (md), full on lg+
  const [sidebarCollapsedDesktop, setSidebarCollapsedDesktop] = useState(false);


  const handleLogout = async () => {
    try {
      await authService.logout();
    } finally {
      clearCurrentUser();
      router.push('/auth/login');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">

        {/* Sidebar: mobile drawer w-64; desktop co giãn w-64 ↔ w-16 (chỉ icon) */}
      <aside
          className={[
            'fixed left-0 top-16 bottom-0 z-50 overflow-hidden border-r border-gray-100 bg-white shadow-lg transition-[transform,width] duration-300 ease-in-out',
            /* mobile: hidden by default, reveal via drawer */
            sidebarOpen ? 'w-64 translate-x-0' : 'w-64 -translate-x-full',
            sidebarCollapsedDesktop ? 'md:w-16 md:translate-x-0' : 'md:w-64 md:translate-x-0',
          ].join(' ')}
        >
          <div className="flex h-full flex-col">
            {/* Mobile: nút đóng drawer */}
            <div className="flex items-center justify-end border-b px-3 py-2 lg:hidden">
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="rounded-lg p-2 hover:bg-gray-100"
                aria-label="Đóng menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav
              className={`flex-1 space-y-1 overflow-y-auto py-4 ${
                sidebarCollapsedDesktop ? 'lg:px-2 px-2' : 'lg:px-3 px-3'
              }`}
            >
              {menuGroups.map((group, gi) => (
                <div key={gi} className={gi > 0 ? 'mt-4' : ''}>
                  {/* Group label – hidden when collapsed */}
                  {group.groupKey && !sidebarCollapsedDesktop && (
                    <p className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-widest text-gray-400">
                      {group.groupKey}
                    </p>
                  )}
                  {group.items.map((item) => (
                    <Link
                      key={item.path}
                      href={item.path}
                      title={item.title}
                      className={`flex items-center gap-3 rounded-lg px-3 py-2.5 transition-all ${
                        sidebarCollapsedDesktop ? 'lg:justify-center lg:px-2 lg:gap-0' : ''
                      } ${
                        router.pathname === item.path || router.pathname.startsWith(item.path + '/')
                          ? 'bg-blue-50 text-blue-600 font-medium'
                          : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                      }`}
                      onClick={() => setSidebarOpen(false)}
                    >
                      <span className="shrink-0">{item.icon}</span>
                      <span
                        className={`whitespace-nowrap text-sm ${
                          sidebarCollapsedDesktop ? 'lg:sr-only' : ''
                        }`}
                      >
                        {item.title}
                      </span>
                    </Link>
                  ))}
                </div>
              ))}
            </nav>

            <div className="hidden border-t p-2 lg:block">
              <button
                type="button"
                onClick={() => setSidebarCollapsedDesktop((v) => !v)}
                className={`flex w-full items-center gap-3 rounded-lg py-3 text-gray-700 transition hover:bg-gray-50 ${
                  sidebarCollapsedDesktop ? 'justify-center px-2' : 'px-3'
                }`}
                aria-label={sidebarCollapsedDesktop ? 'Mở menu' : 'Ẩn menu'}
                title={sidebarCollapsedDesktop ? 'Mở menu' : 'Ẩn menu'}>
                {sidebarCollapsedDesktop ? (
                  <PanelLeft className="h-5 w-5 shrink-0" aria-hidden />
                ) : (
                  <>
                    <PanelLeftClose className="h-5 w-5 shrink-0" aria-hidden />
                    <span className="font-medium">Ẩn menu</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </aside>

        {sidebarOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/50 lg:hidden"
            role="presentation"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Header: full-width, fixed, nằm trên tất cả kể cả sidebar */}
        <header className="fixed top-0 left-0 right-0 z-[60] h-16 bg-white shadow-sm border-b border-gray-200">
          <div className="flex h-full items-center gap-3 px-4">
            {/* Logo */}
            <Link
              href="/dashboard"
              title={site_name || 'Student Dropout Prediction'}
              className="flex items-center gap-2 text-xl font-bold text-blue-600 shrink-0"
            >
              {site_logo ? (
                <img
                  src={resolveUrl(site_logo)}
                  alt=""
                  className="h-8 w-auto max-h-8 max-w-8 shrink-0 object-contain"
                />
              ) : (
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-sm font-bold text-blue-600">
                  {(site_name || 'S')[0]}
                </span>
              )}
              <span className="hidden truncate md:block">{site_name || 'Student Dropout Prediction'}</span>
            </Link>

            {/* Divider */}
            <div className="hidden h-6 w-px bg-gray-200 lg:block" />

            {/* Hamburger — mobile only */}
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 hover:bg-gray-100 lg:hidden"
              aria-label="Mở menu"
            >
              <Menu className="h-6 w-6" />
            </button>

            <div className="flex-1" />

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex items-center gap-2 rounded-lg px-3 py-2 transition hover:bg-gray-100"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100">
                    <span className="text-sm font-semibold text-blue-600">
                      {currentUser?.name?.[0] || 'A'}
                    </span>
                  </div>
                  <span className="hidden text-sm font-medium text-gray-700 md:block">
                    {currentUser?.name || 'Admin'}
                  </span>
                  <ChevronDown className="h-4 w-4 text-gray-500" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem
                  className="text-red-600 focus:bg-red-50 focus:text-red-700"
                  onSelect={handleLogout}
                >
                  <LogOut className="h-4 w-4" />
                  Đăng xuất
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Content area: offset bên trái theo chiều rộng sidebar, padding-top theo chiều cao header */}
        <div
          className={`pt-16 transition-[padding] duration-300 ease-in-out ${
            sidebarCollapsedDesktop ? 'md:pl-16' : 'md:pl-64'
          }`}
        >
          <main className="min-h-[calc(100vh-4rem)]">
            <LazyHydrate whenIdle>
              <div className="min-h-[calc(100vh-4rem)]">{children}</div>
            </LazyHydrate>
          </main>
        </div>
    </div>
  );
}
