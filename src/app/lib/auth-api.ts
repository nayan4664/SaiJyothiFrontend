import { apiClient } from './api-client';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: string;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export const authApi = {
  register(name: string, email: string, password: string) {
    return apiClient.post<AuthResponse>('/auth/register', { name, email, password });
  },

  login(email: string, password: string) {
    return apiClient.post<AuthResponse>('/auth/login', { email, password });
  },

  forgotPassword(email: string, newPassword: string) {
    return apiClient.post<void>('/auth/forgot-password', { email, newPassword });
  },
};
