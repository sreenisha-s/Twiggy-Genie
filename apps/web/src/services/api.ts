const API_BASE = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL}/api`
  : '/api';

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function getStoredToken(): string | null {
  return localStorage.getItem('twiggy_token');
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem('twiggy_token', token);
  } else {
    localStorage.removeItem('twiggy_token');
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const text = await res.text();
  let data: Record<string, unknown> = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { message: text };
  }

  if (!res.ok) {
    throw new ApiError(
      res.status,
      (data.error as string) ?? 'API_ERROR',
      (data.message as string) ?? `Request failed with status ${res.status}`,
      data.details
    );
  }

  return data as T;
}

export function getOrderStreamUrl(orderId: string): string {
  const token = getStoredToken() ?? '';
  return `${API_BASE}/orders/${encodeURIComponent(orderId)}/stream?token=${encodeURIComponent(token)}`;
}
