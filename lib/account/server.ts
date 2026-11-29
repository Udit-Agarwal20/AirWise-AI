import { createServerClient } from "@supabase/ssr";
import type { AuthError } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { supabaseConfig } from "./config";
import type { Database } from "./database.types";

export const privateHeaders = {
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
};

export function reply(body: unknown, status = 200) {
  return Response.json(body, { status, headers: privateHeaders });
}

export function requestOrigin(request: Request) {
  const url = new URL(request.url);
  const host = request.headers.get("host");
  // Next can normalize request.url to its bind hostname. Host is the browser-facing authority.
  if (!host || !/^(?:[a-z0-9.-]+|\[[a-f0-9:]+\])(?::[0-9]{1,5})?$/i.test(host)) return url.origin;
  try {
    return new URL(`${url.protocol}//${host}`).origin;
  } catch {
    return url.origin;
  }
}

export function sameOrigin(request: Request) {
  return request.headers.get("origin") === requestOrigin(request)
    && request.headers.get("content-type")?.split(";")[0] === "application/json";
}

// Bound serialized input independently of Content-Length.
export async function jsonBody(request: Request, maxBytes: number): Promise<unknown> {
  const reader = request.body?.getReader();
  if (!reader) return null;
  try {
    const decoder = new TextDecoder();
    let size = 0;
    let body = "";
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return JSON.parse(body + decoder.decode()) as unknown;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        return null;
      }
      body += decoder.decode(value, { stream: true });
    }
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

export const recoveryCookie = "airwise-auth-recovery";

export async function supabaseServer(request: Request) {
  const config = supabaseConfig();
  if (!config) return null;
  const jar = await cookies();
  const cookieOptions = {
    httpOnly: true, sameSite: "lax" as const, secure: new URL(request.url).protocol === "https:", path: "/",
  };
  const client = createServerClient<Database>(config.url, config.key, {
    cookieOptions,
    global: {
      fetch: (input, init) => {
        const timeout = AbortSignal.timeout(8_000);
        const original = init?.signal;
        const signals = original ? [original, timeout] : [timeout];
        return fetch(input, { ...init, cache: "no-store", signal: AbortSignal.any(signals) });
      },
    },
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (values) => {
        for (const { name, value, options } of values) jar.set(name, value, { ...options, ...cookieOptions });
        // All route responses apply private, no-store, including refresh responses.
      },
    },
  });
  return { client, jar, cookieOptions };
}

export function sessionMissing(error: AuthError | null) {
  return error?.name === "AuthSessionMissingError"
    || ["session_not_found", "refresh_token_not_found", "refresh_token_already_used", "bad_jwt", "user_not_found"].includes(error?.code ?? "");
}
