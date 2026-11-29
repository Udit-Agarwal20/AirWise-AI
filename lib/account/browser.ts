import { actionErrorSchema, actionResponseSchema, sessionResponseSchema, type AuthScreen } from "./contracts";

const accountChannel = "airwise-ai:account-changed";

export async function readAccount() {
  const response = await fetch("/api/account", { cache: "no-store" });
  if (!response.ok) throw new Error("account-unavailable");
  return sessionResponseSchema.parse(await response.json());
}

export async function submitAccount(action: AuthScreen | "sign-out", input: unknown = {}, request = fetch) {
  try {
    const response = await request(`/api/account/${action}`, {
      method: "POST", cache: "no-store", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input),
    });
    const value: unknown = await response.json();
    if (response.ok) return { ok: true, ...actionResponseSchema.parse(value) } as const;
    const error = actionErrorSchema.safeParse(value);
    if (error.success) return { ok: false, message: error.data.message } as const;
  } catch {
    // A network or response failure does not establish that an operation succeeded.
  }
  return { ok: false, message: "Account service is unavailable. Try again." } as const;
}

export function subscribeAccount(onChange: () => void) {
  const channel = typeof BroadcastChannel === "function" ? new BroadcastChannel(accountChannel) : null;
  channel?.addEventListener("message", onChange);
  return () => channel?.close();
}

export function notifyAccountChanged() {
  const channel = typeof BroadcastChannel === "function" ? new BroadcastChannel(accountChannel) : null;
  channel?.postMessage("refresh");
  channel?.close();
}
