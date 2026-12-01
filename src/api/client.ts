import { handleLocalApiRequest } from './localRuntime';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

let memoryAccessToken: string | null = null;
let staticFallbackActive = !API_BASE;

export function setAuthToken(token: string | null): void {
  memoryAccessToken = token;
}

export function getAuthToken(): string | null {
  return memoryAccessToken;
}

export function isStaticFallbackMode(): boolean {
  return staticFallbackActive;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function isMissingBackendResponse(response: Response, text: string): boolean {
  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  const trimmed = text.trim();
  const looksLikeHtml =
    contentType.includes('text/html') ||
    trimmed.startsWith('<!doctype') ||
    trimmed.startsWith('<html') ||
    trimmed.startsWith('<HTML') ||
    trimmed.startsWith('<style');

  if (response.ok && looksLikeHtml) {
    return true;
  }

  if (response.status === 404 || response.status === 405) {
    if (looksLikeHtml || !contentType.includes('application/json')) {
      return true;
    }
    try {
      const parsed = JSON.parse(trimmed);
      if (typeof parsed !== 'object' || parsed === null || !('error' in parsed)) {
        return true;
      }
    } catch {
      return true;
    }
  }

  return false;
}

async function runLocalFallback<T>(url: string, options: RequestInit): Promise<T> {
  try {
    return await handleLocalApiRequest<T>(url, options, memoryAccessToken);
  } catch (err) {
    if (err instanceof Error && 'status' in err) {
      throw new ApiError(err.message, Number((err as { status: number }).status) || 400);
    }
    throw err;
  }
}

export async function apiRequest<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  if (staticFallbackActive && url.startsWith('/api/')) {
    return runLocalFallback<T>(url, options);
  }

  const targetUrl = API_BASE && url.startsWith('/api/') ? `${API_BASE}${url}` : url;

  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (memoryAccessToken) {
    headers.set('Authorization', 'Bearer ' + memoryAccessToken);
  }

  let response: Response;
  try {
    response = await fetch(targetUrl, {
      ...options,
      headers,
    });
  } catch {
    if (url.startsWith('/api/')) {
      staticFallbackActive = true;
      return runLocalFallback<T>(url, options);
    }
    throw new ApiError('Không thể kết nối máy chủ.', 0);
  }

  const text = await response.text();

  if (url.startsWith('/api/') && isMissingBackendResponse(response, text)) {
    staticFallbackActive = true;
    return runLocalFallback<T>(url, options);
  }

  let data: unknown = {};
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { error: text };
    }
  }

  if (!response.ok) {
    const errMsg =
      typeof data === 'object' && data !== null && 'error' in data
        ? String((data as { error: unknown }).error)
        : `Lỗi kết nối máy chủ (${response.status})`;
    throw new ApiError(errMsg, response.status);
  }

  return data as T;
}
