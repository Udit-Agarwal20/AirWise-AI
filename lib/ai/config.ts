import { timingSafeEqual } from "node:crypto";

export const verifiedModel = "gemini-3.5-flash-lite";
export type DemoConfig = { apiKey: string; model: typeof verifiedModel; token: string };
type Env = Record<string, string | undefined>;

export function getDemoConfig(env: Env): DemoConfig | null {
  const key = env.GEMINI_API_KEY;
  const token = env.AIRWISE_GEMINI_DEMO_TOKEN;
  if (env.AIRWISE_GEMINI_ENABLED !== "true" || env.GEMINI_MODEL !== verifiedModel ||
    !key || !/^[A-Za-z0-9_-]{20,200}$/.test(key) || !token || !/^[a-f0-9]{64}$/.test(token)) return null;
  return { apiKey: key, model: verifiedModel, token };
}

function loopbackHost(value: string | null) {
  return value !== null && /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/.test(value);
}

export function authorizedDemo(request: Request, config: DemoConfig) {
  const authority = request.headers;
  if (!loopbackHost(new URL(request.url).host) || !loopbackHost(authority.get("host"))
    || authority.has("forwarded") || (authority.has("x-forwarded-host") && !loopbackHost(authority.get("x-forwarded-host")))) return false;
  // Next may supply the direct loopback IP. Reject external ingress/proxy chains.
  const ip = authority.get("x-forwarded-for");
  if (ip && !["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(ip)) return false;
  const header = authority.get("authorization");
  if (!header || !/^Bearer [a-f0-9]{64}$/.test(header)) return false;
  return timingSafeEqual(Buffer.from(header.slice(7)), Buffer.from(config.token));
}
