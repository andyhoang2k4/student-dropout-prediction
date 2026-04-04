export interface IUser {
  _id: string;
  name: string;
  email: string;
  username?: string;
  role: string;
  status: string;
  avatarId?: string; // file _id
  avatarUrl?: string; // resolved URL from file, for display
  phone?: string;
  createdAt: string;
  updatedAt: string;
}

export interface IUserCreatePayload {
  name: string;
  username: string;
  email: string;
  password?: string;
  role?: string;
  status?: string;
  avatarId?: string;
}

export interface IUserUpdatePayload {
  name?: string;
  username?: string;
  email?: string;
  role?: string;
  status?: string;
  avatarId?: string;
  phone?: string;
}
