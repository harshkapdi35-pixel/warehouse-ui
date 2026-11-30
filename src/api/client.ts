function resolveApiBase(): string {
  const fromVite = import.meta.env.VITE_API_BASE_URL as string | undefined
  const fromReact = import.meta.env.REACT_APP_API_BASE_URL as string | undefined
  // Evaluator may inject API_BASE_URL into the process; Vite exposes only VITE_*.
  // Also support runtime override for Playwright/local scripts.
  const fromWindow =
    typeof window !== 'undefined'
      ? (window as unknown as { __API_BASE_URL__?: string }).__API_BASE_URL__
      : undefined
  const raw =
    fromWindow ||
    fromVite ||
    fromReact ||
    (import.meta.env.API_BASE_URL as string | undefined) ||
    'http://127.0.0.1:8000'
  return raw.replace(/\/$/, '')
}

export const API_BASE_URL = resolveApiBase()

export class ApiError extends Error {
  status: number
  body: unknown

  constructor(message: string, status: number, body: unknown) {
    super(message)
    this.status = status
    this.body = body
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const headers = new Headers(options.headers || {})
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json')
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  })

  let body: unknown = null
  const text = await response.text()
  if (text) {
    try {
      body = JSON.parse(text)
    } catch {
      body = text
    }
  }

  if (!response.ok) {
    const detail =
      typeof body === 'object' && body && 'detail' in body
        ? String((body as { detail: unknown }).detail)
        : `Request failed (${response.status})`
    throw new ApiError(detail, response.status, body)
  }

  return body as T
}
