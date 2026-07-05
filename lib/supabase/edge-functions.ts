import "server-only";

/** Invoke a Supabase Edge Function with the service role key. */
export async function invokeEdgeFunction<T>(
  name: string,
  body: Record<string, unknown>,
): Promise<{ ok: true; data: T } | { ok: false; status: number; error: string }> {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!base || !key) {
    return { ok: false, status: 500, error: "Supabase is not configured" };
  }

  const res = await fetch(`${base}/functions/v1/${name}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  }).catch(() => null);

  if (!res) {
    return { ok: false, status: 503, error: "Edge function unreachable" };
  }

  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    return {
      ok: false,
      status: res.status,
      error: typeof data.error === "string" ? data.error : `Request failed (${res.status})`,
    };
  }

  return { ok: true, data };
}

/** Fire-and-forget — used after document upload in local dev without Make.com. */
export function invokeEdgeFunctionAsync(name: string, body: Record<string, unknown>): void {
  void invokeEdgeFunction(name, body);
}
