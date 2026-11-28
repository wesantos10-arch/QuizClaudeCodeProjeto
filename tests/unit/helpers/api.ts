// Helpers for calling Route Handlers directly in unit tests.

export function jsonRequest(body: unknown, headers: Record<string, string> = {}): Request {
  return new Request("http://localhost:3000/api/test", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": "203.0.113.7", ...headers },
    body: JSON.stringify(body),
  });
}

export async function call(
  handler: (req: Request) => Promise<Response>,
  body: unknown,
  headers?: Record<string, string>,
) {
  const res = await handler(jsonRequest(body, headers));
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- tests assert on loose JSON
  return { status: res.status, json: (await res.json()) as any };
}

/** Recursively collects every object key in a JSON value. */
export function allKeys(value: unknown, out = new Set<string>()): Set<string> {
  if (Array.isArray(value)) value.forEach((v) => allKeys(v, out));
  else if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      out.add(k);
      allKeys(v, out);
    }
  }
  return out;
}
