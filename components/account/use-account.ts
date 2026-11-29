"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { notifyAccountChanged, readAccount, subscribeAccount } from "@/lib/account/browser";

export type AccountState =
  | { status: "guest" | "loading" | "unavailable" }
  | { status: "signed-in"; id: string };

export function useAccount(enabled: boolean) {
  const [account, setAccount] = useState<AccountState>({ status: enabled ? "loading" : "guest" });
  const epoch = useRef(0);
  const invalidate = useCallback(() => { ++epoch.current; }, []);

  const refresh = useCallback(async () => {
    if (!enabled) return;
    const ticket = ++epoch.current;
    let next: AccountState;
    try {
      next = await readAccount();
    } catch {
      next = { status: "unavailable" };
    }
    if (epoch.current === ticket) setAccount(next);
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    void refresh();
    const unsubscribe = subscribeAccount(() => { setAccount({ status: "loading" }); void refresh(); });
    function onVisible() { if (document.visibilityState === "visible") void refresh(); }
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      invalidate();
      unsubscribe();
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [enabled, invalidate, refresh]);

  async function changed() {
    notifyAccountChanged();
    setAccount({ status: "loading" });
    await refresh();
  }

  return { account, refresh, changed };
}
