import React, { useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import getConfig from 'next/config';
import { authService } from '@services/auth.service';
import { useCurrentUserStore, usePublicSiteSettingsStore } from 'src/stores';
import { LazyHydrate } from '@components/common';
import {
  LayoutDashboard, User, Brain, Settings, LogOut,
  Menu, X, GraduationCap, ChevronRight
} from 'lucide-react';

const { publicRuntimeConfig } = getConfig() || {};
const USER_BASE_URL =
  publicRuntimeConfig?.SITE_URL ||
  (typeof window !== 'undefined' ? window.location.origin : '');

function resolveUrl(url: string) {
  if (!url) return '';
  return url.startsWith('http') ? url : `${USER_BASE_URL}${url.startsWith('/') ? '' : '/'}${url}`;
}

const NAV = [
  { href: '/',              label: 'Tổng quan',       icon: LayoutDashboard },
  { href: '/user/profile',  label: 'Hồ sơ sinh viên', icon: User },
  { href: '/user/ai-chat',  label: 'Tư vấn AI',        icon: Brain },
  { href: '/user/settings', label: 'Cài đặt',          icon: Settings },
];

function NavLink({
  href, label, icon: Icon, active, onClick,
}: { href: string; label: string; icon: any; active: boolean; onClick?: () => void }) {
  return (
    <Link href={href} onClick={onClick}
      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
        active ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
      }`}>
      <Icon style={{ width: 18, height: 18 }}
        className={`flex-shrink-0 ${active ? 'text-blue-600' : 'text-gray-400'}`} />
      {label}
      {active && <ChevronRight className="w-3.5 h-3.5 ml-auto text-blue-400" />}
    </Link>
  );
}

export default function DefaultLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { currentUser, clearCurrentUser } = useCurrentUserStore();
  const { site_name, site_logo } = usePublicSiteSettingsStore();
  const [open, setOpen] = useState(false);

  const handleLogout = async () => {
    try { await authService.logout(); } finally {
      clearCurrentUser();
      router.push('/auth/login');
    }
  };

  const avatar = (currentUser?.name || currentUser?.email || 'U').charAt(0).toUpperCase();

  const SidebarBody = ({ onNav }: { onNav?: () => void }) => (
    <>
      {/* Brand */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-gray-100 flex-shrink-0">
        <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-blue-600 text-white shadow-sm flex-shrink-0">
          <GraduationCap className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          {site_logo
            ? <img src={resolveUrl(site_logo)} alt="" className="h-7 w-auto object-contain" />
            : <span className="font-bold text-gray-900 text-sm">{site_name || 'Student Portal'}</span>
          }
          <p className="text-xs text-gray-400 mt-0.5">Cổng thông tin sinh viên</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {NAV.map(item => (
          <NavLink key={item.href} {...item} active={router.pathname === item.href}
            onClick={onNav} />
        ))}
      </nav>

      {/* User */}
      {currentUser && (
        <div className="px-3 pb-4 border-t border-gray-100 pt-3 flex-shrink-0">
          <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-gray-50">
            <div className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-600 text-sm font-bold flex-shrink-0">
              {avatar}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-gray-900 truncate">{currentUser.name || currentUser.username}</p>
              <p className="text-xs text-gray-400 truncate">{currentUser.email}</p>
            </div>
          </div>
          <button onClick={handleLogout}
            className="flex items-center gap-2 w-full px-3 py-2 mt-1 rounded-xl text-sm text-red-600 hover:bg-red-50 transition-colors">
            <LogOut className="w-4 h-4 flex-shrink-0" />Đăng xuất
          </button>
        </div>
      )}
    </>
  );

  return (
    <div className="min-h-screen bg-gray-50 font-sans">
      {/* ── Desktop sidebar (lg+) ── */}
      <aside className="hidden lg:flex flex-col fixed top-0 left-0 bottom-0 w-64 bg-white border-r border-gray-100 z-30">
        <SidebarBody />
      </aside>

      {/* ── Mobile / Tablet drawer overlay ── */}
      {open && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="relative z-50 flex flex-col w-72 bg-white shadow-2xl h-full">
            <button onClick={() => setOpen(false)}
              className="absolute top-3 right-3 p-2 rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200">
              <X className="w-5 h-5" />
            </button>
            <SidebarBody onNav={() => setOpen(false)} />
          </div>
        </div>
      )}

      {/* ── Main ── */}
      <div className="lg:pl-64 flex flex-col min-h-screen">
        {/* Mobile/Tablet top bar */}
        <header className="lg:hidden sticky top-0 z-20 bg-white border-b border-gray-100 h-14 flex items-center gap-3 px-4 shadow-sm flex-shrink-0">
          <button onClick={() => setOpen(true)} className="p-2 rounded-lg hover:bg-gray-100">
            <Menu className="w-5 h-5 text-gray-600" />
          </button>
          <span className="font-semibold text-gray-800 text-sm flex-1 truncate">
            {site_name || 'Student Portal'}
          </span>
          {currentUser && (
            <div className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-700 text-sm font-bold flex-shrink-0">
              {avatar}
            </div>
          )}
        </header>

        <main className="flex-1 min-w-0">
          <LazyHydrate whenIdle>
            <div>{children}</div>
          </LazyHydrate>
        </main>
      </div>
    </div>
  );
}
