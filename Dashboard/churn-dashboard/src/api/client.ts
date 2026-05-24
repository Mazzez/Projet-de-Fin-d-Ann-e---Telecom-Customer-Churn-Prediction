// =====================================================================
// API client — wrapper fetch avec gestion d'erreur typée
// =====================================================================

const RAW_BASE = (import.meta.env.VITE_API_BASE ?? "http://localhost:8000").replace(/\/$/, "");
export const API_BASE = `${RAW_BASE}/api`;

export class ApiError extends Error {
  readonly status: number;
  readonly url: string;
  readonly payload: unknown;

  constructor(status: number, url: string, message: string, payload: unknown = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.url = url;
    this.payload = payload;
  }
}

export type QueryValue = string | number | boolean | undefined | null;
export type QueryParams = Record<string, QueryValue>;

export interface RequestOptions {
  signal?: AbortSignal;
  query?: QueryParams | Record<string, QueryValue>;
  body?: unknown;
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
}

const buildUrl = (
  path: string,
  query?: RequestOptions["query"],
): string => {
  const url = new URL(`${API_BASE}${path}`);
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v === undefined || v === null || v === "") continue;
      url.searchParams.set(k, String(v));
    }
  }
  return url.toString();
};

export const apiFetch = async <T>(
  path: string,
  opts: RequestOptions = {},
): Promise<T> => {
  const url = buildUrl(path, opts.query);
  const init: RequestInit = {
    method: opts.method ?? "GET",
    headers: { "Content-Type": "application/json" },
    signal: opts.signal,
  };
  if (opts.body !== undefined) {
    init.body = JSON.stringify(opts.body);
  }

  let res: Response;
  try {
    res = await fetch(url, init);
  } catch (err) {
    if ((err as Error).name === "AbortError") {
      throw err;
    }
    throw new ApiError(
      0,
      url,
      `Connexion impossible au backend (${url}). Lancez le serveur FastAPI : cd backend && uvicorn app.main:app --port 8000`,
    );
  }

  let payload: unknown = null;
  const text = await res.text();
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = text;
    }
  }

  if (!res.ok) {
    const detail =
      (payload && typeof payload === "object" && "detail" in payload
        ? String((payload as { detail: unknown }).detail)
        : null) ?? `HTTP ${res.status}`;
    throw new ApiError(res.status, url, detail, payload);
  }

  return payload as T;
};
