import React, { useState } from 'react';
import { HardDriveDownload, ShieldCheck } from 'lucide-react';
import { toast } from '@lib/toast';
import { backupService } from '@services/backup.service';

export default function BackupSettingsTab() {
  const [downloading, setDownloading] = useState(false);

  const handleBackup = async () => {
    setDownloading(true);
    const toastId = toast.loading('Đang tải xuống...');
    try {
      await backupService.download();
      if (toastId != null) toast.update(toastId, 'Tải sao lưu thành công', 'success', { autoClose: true });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể tải sao lưu';
      if (toastId != null) toast.update(toastId, msg, 'error', { autoClose: true });
      else toast.error(msg);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="rounded-xl bg-white p-6 shadow-sm border border-gray-200">
      <div className="flex items-start gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50">
          <HardDriveDownload className="h-6 w-6 text-blue-600" />
        </div>
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-gray-900">Sao lưu dữ liệu</h3>
          <p className="mt-1 text-sm text-gray-500">
            Tải xuống bản sao lưu cơ sở dữ liệu để lưu trữ an toàn.
          </p>
        </div>
      </div>

      <div className="mt-6 rounded-lg bg-amber-50 border border-amber-200 p-4">
        <div className="flex gap-3">
          <ShieldCheck className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <p className="text-sm text-amber-800">
            File sao lưu có thể chứa dữ liệu nhạy cảm. Bảo quản cẩn thận và không chia sẻ công khai.
          </p>
        </div>
      </div>

      <div className="mt-6">
        <button
          type="button"
          onClick={handleBackup}
          disabled={downloading}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <HardDriveDownload className="h-4 w-4" />
          {downloading ? 'Đang tải xuống...' : 'Tải bản sao lưu'}
        </button>
      </div>
    </div>
  );
}
