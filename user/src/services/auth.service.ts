import Cookies from 'js-cookie';
import { apiRequest, TOKEN_KEY } from './api-request';
import { ILoginPayload, IRegisterPayload } from '@interfaces/auth';

export interface IAuthResponse {
  _id: string;
  name: string;
  email: string;
  username?: string;
  role: string;
  token: string;
}

function unwrapAuthPayload(body: unknown): IAuthResponse | undefined {
  if (!body || typeof body !== 'object') return undefined;
  const o = body as { data?: IAuthResponse };
  return o.data ?? (body as IAuthResponse);
}

class AuthService {
  async login(payload: ILoginPayload): Promise<IAuthResponse> {
    const response = await apiRequest.post<unknown, unknown>('/auth/login', payload);
    const data = unwrapAuthPayload(response);
    if (data?.token) {
      Cookies.set(TOKEN_KEY, data.token, { expires: 1 });
    }
    return data as IAuthResponse;
  }

  async register(payload: IRegisterPayload): Promise<IAuthResponse> {
    const response = await apiRequest.post<unknown, unknown>('/auth/register', payload);
    const data = unwrapAuthPayload(response);
    if (data?.token) {
      Cookies.set(TOKEN_KEY, data.token, { expires: 1 });
    }
    return data as IAuthResponse;
  }

  async loginWithGoogle(idToken: string): Promise<IAuthResponse> {
    const response = await apiRequest.post<unknown, unknown>('/auth/google', { idToken });
    const data = unwrapAuthPayload(response);
    if (data?.token) {
      Cookies.set(TOKEN_KEY, data.token, { expires: 1 });
    }
    return data as IAuthResponse;
  }

  async logout(): Promise<void> {
    try {
      await apiRequest.post('/auth/logout');
    } finally {
      Cookies.remove(TOKEN_KEY);
    }
  }

  async me(): Promise<any> {
    return apiRequest.get('/auth/me');
  }

  getToken(): string | null {
    return Cookies.get(TOKEN_KEY) || null;
  }

  isAuthenticated(): boolean {
    return !!this.getToken();
  }
}

export const authService = new AuthService();
