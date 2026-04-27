import { getErrorMessage, parseApiError } from './error-handler';

const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() || 'http://localhost:8080/api';

export const apiBaseUrl = API_BASE_URL;

export const createJsonHeaders = (token?: string) => ({
  'Content-Type': 'application/json',
  ...(token ? { Authorization: `Bearer ${token}` } : {}),
});

const request = async (path: string, init: RequestInit = {}) => {
  const response = await fetch(`${API_BASE_URL}${path}`, init);

  if (!response.ok) {
    const apiError = await parseApiError(response);
    throw new Error(getErrorMessage(apiError));
  }

  return response;
};

export const apiClient = {
  async get<T>(path: string, token?: string): Promise<T> {
    const response = await request(path, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    return response.json() as Promise<T>;
  },

  async post<T>(path: string, body?: unknown, token?: string): Promise<T> {
    const response = await request(path, {
      method: 'POST',
      headers: createJsonHeaders(token),
      body: body === undefined ? undefined : JSON.stringify(body),
    });

    if (response.status === 204) {
      return undefined as T;
    }

    return response.json() as Promise<T>;
  },

  async put<T>(path: string, body?: unknown, token?: string): Promise<T> {
    const response = await request(path, {
      method: 'PUT',
      headers: createJsonHeaders(token),
      body: body === undefined ? undefined : JSON.stringify(body),
    });

    if (response.status === 204) {
      return undefined as T;
    }

    return response.json() as Promise<T>;
  },

  async delete<T>(path: string, token?: string): Promise<T> {
    const response = await request(path, {
      method: 'DELETE',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });

    if (response.status === 204) {
      return undefined as T;
    }

    return response.json() as Promise<T>;
  },
};
