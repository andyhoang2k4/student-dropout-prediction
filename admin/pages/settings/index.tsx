import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { Settings, Mail, LogIn, HardDriveDownload, Brain } from 'lucide-react';
import EmailSettingsTab from './components/EmailSettingsTab';
import GeneralSettingsTab from './components/GeneralSettingsTab';
import AuthSettingsTab from './components/AuthSettingsTab';
import BackupSettingsTab from './components/BackupSettingsTab';
import AiSettingsTab from './components/AiSettingsTab';

type TabId = 'general' | 'email' | 'auth' | 'ai' | 'backup';

const TABS: { id: TabId; label: string; icon: React.ReactNode }[] = [
  { id: 'general', label: 'Chung', icon: <Settings className="w-4 h-4" /> },
  { id: 'email', label: 'Email', icon: <Mail className="w-4 h-4" /> },
  { id: 'auth', label: 'Đăng nhập', icon: <LogIn className="w-4 h-4" /> },
  { id: 'ai', label: 'AI', icon: <Brain className="w-4 h-4" /> },
  { id: 'backup', label: 'Sao lưu', icon: <HardDriveDownload className="w-4 h-4" /> }
];

const TAB_IDS: TabId[] = ['general', 'email', 'auth', 'ai', 'backup'];

export default function SettingsPage() {
  const router = useRouter();
  const tabFromQuery = typeof router.query.tab === 'string' && TAB_IDS.includes(router.query.tab as TabId)
    ? (router.query.tab as TabId)
    : null;
  const [activeTab, setActiveTab] = useState<TabId>(tabFromQuery ?? 'general');

  useEffect(() => {
    if (tabFromQuery) setActiveTab(tabFromQuery);
  }, [tabFromQuery]);

  const setActiveTabAndQuery = (tab: TabId) => {
    setActiveTab(tab);
    router.replace({ pathname: '/settings', query: tab === 'general' ? {} : { tab } }, undefined, {
      shallow: true
    });
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 'email':
        return <EmailSettingsTab />;
      case 'auth':
        return <AuthSettingsTab />;
      case 'ai':
        return <AiSettingsTab />;
      case 'backup':
        return <BackupSettingsTab />;
      case 'general':
      default:
        return <GeneralSettingsTab />;
    }
  };

  return (
    <div className="p-4 sm:p-6">
      <div className="mb-6">
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Cài đặt hệ thống</h1>
        <p className="mt-1 text-gray-500">Quản lý cấu hình website và tích hợp</p>
      </div>

      <div className="border-b border-gray-200">
        <nav className="-mb-px flex gap-1 overflow-x-auto" aria-label="Tabs">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTabAndQuery(tab.id)}
              className={`
                flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition
                ${
                  activeTab === tab.id
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'
                }
              `}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      <div className="mt-6">{renderTabContent()}</div>
    </div>
  );
}
