import { API_URL, getBearerToken } from '@/lib/auth';

/**
 * Calls to the app's own backend with the signed-in person's bearer attached.
 *
 * The bearer is what the server reads to know whose archive this is, so a missing or
 * expired one is a signed-out state (401), not a server fault — the caller shows the
 * account screen rather than an error.
 */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

async function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  const token = await getBearerToken();
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      ...init?.headers,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  if (!response.ok) {
    throw new ApiError(response.status, `API ${response.status} ${path}`);
  }
  return response;
}

export async function apiJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await apiFetch(path, init);
  return (await response.json()) as T;
}

/** The headers an expo-image source needs to fetch a private photograph. */
export async function authHeaders(): Promise<Record<string, string>> {
  const token = await getBearerToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export const photoFileUrl = (id: string): string => `${API_URL}/photos/${id}/file`;
