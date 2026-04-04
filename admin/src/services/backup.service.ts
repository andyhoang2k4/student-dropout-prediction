import getConfig from 'next/config';
import Cookies from 'js-cookie';
import { TOKEN_KEY } from './api-request';

const { publicRuntimeConfig } = getConfig() || {};
const API_ENDPOINT = publicRuntimeConfig?.API_ENDPOINT || 'http://localhost:5001';

class BackupService {
  async download(): Promise<void> {
    const token = Cookies.get(TOKEN_KEY);
    const res = await fetch(`${API_ENDPOINT}/admin/backup/download`, {
      headers: { Authorization: `Bearer ${token}` }
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: 'Download failed' }));
      throw new Error(err.message || 'Download failed');
    }

    const blob = await res.blob();
    const disposition = res.headers.get('Content-Disposition') || '';
    const match = disposition.match(/filename="?([^"]+)"?/);
    const filename = match?.[1] || `backup-${new Date().toISOString().replace(/[:.]/g, '-')}.zip`;

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }
}

export const backupService = new BackupService();
