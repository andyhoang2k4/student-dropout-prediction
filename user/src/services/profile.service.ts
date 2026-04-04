import { apiRequest } from './api-request';
import type { IUser } from '@interfaces/user';

export type IProfileUpdatePayload = {
  name?: string;
  username?: string;
  email?: string;
  phone?: string;
  avatarId?: string;
};

class ProfileService {
  async updateMe(payload: IProfileUpdatePayload): Promise<IUser> {
    const res = (await apiRequest.put('/users/me', payload)) as { data: IUser };
    if (!res?.data) throw new Error('Cập nhật thất bại');
    return res.data;
  }

  /** Alias cũ để không phá vỡ code cũ */
  async update(payload: IProfileUpdatePayload): Promise<IUser> {
    return this.updateMe(payload);
  }

  async changePassword(payload: { oldPassword: string; newPassword: string }): Promise<void> {
    await apiRequest.put('/users/me/change-password', payload);
  }
}

export const profileService = new ProfileService();
