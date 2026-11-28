const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api"
).replace(/\/+$/, "");

export function apiUrl(path: string) {
  return `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(apiUrl(path), {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
    cache: "no-store",
  });
  const text = await response.text();
  let data: unknown = null;

  if (text) {
    try {
      data = JSON.parse(text) as unknown;
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    const body =
      typeof data === "object" && data !== null
        ? (data as { error?: string; detalle?: unknown })
        : null;
    const detail =
      body?.detalle === undefined
        ? ""
        : `: ${typeof body.detalle === "string" ? body.detalle : JSON.stringify(body.detalle)}`;
    throw new Error(
      `${body?.error ?? `Error HTTP ${response.status}`}${detail}`
    );
  }

  return data as T;
}
