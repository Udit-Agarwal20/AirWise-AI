"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useAccount, type AccountState } from "@/components/account/use-account";
import { supabaseConfig } from "@/lib/account/config";
import { CloudProfileRepository } from "@/lib/profile/cloud-repository";
import { demoProfile } from "@/data/demo-profile";
import { findCity } from "@/data/cities";
import { LocalProfileRepository } from "@/lib/profile/local-repository";
import { type ProfileDraft } from "@/lib/profile/model";
import { type ExpectedProfile } from "@/lib/profile/repository";
import { ProfileService, type ProfileState } from "@/lib/profile/service";

const localService = new ProfileService(new LocalProfileRepository());

interface ProfileContextValue {
  state: ProfileState;
  demo: boolean;
  setDemo: (value: boolean) => void;
  account: AccountState;
  accountConfigured: boolean;
  accountChanged: () => Promise<void>;
  refresh: () => Promise<ProfileState | undefined>;
  save: (draft: ProfileDraft, revision: string | null) => ReturnType<ProfileService["save"]>;
  reset: (expected: ExpectedProfile) => ReturnType<ProfileService["reset"]>;
  guardNavigation: () => boolean;
  setDirty: (dirty: boolean) => void;
}

const ProfileContext = createContext<ProfileContextValue | null>(null);

export function ProfileProvider({ children, service }: { children: ReactNode; service?: ProfileService }) {
  const [demo, setDemo] = useState(false);
  const configured = !service && !!supabaseConfig();
  const { account, refresh, changed } = useAccount(configured);
  const id = account.status === "signed-in" ? account.id : null;
  const cloud = useMemo(() => id ? new ProfileService(new CloudProfileRepository(id)) : null, [id]);

  return <ActiveProfileProvider key={demo ? "sample-demo" : id ?? account.status} demo={demo} setDemo={setDemo} service={cloud ?? service ?? localService}
    account={demo ? { status: "guest" } : account} accountConfigured={!demo && configured} accountChanged={changed} refreshAccount={refresh}>
    {children}
  </ActiveProfileProvider>;
}

function ActiveProfileProvider({ children, service, demo, setDemo, account, accountConfigured, accountChanged, refreshAccount }: {
  children: ReactNode;
  service: ProfileService;
  demo: boolean;
  setDemo: ProfileContextValue["setDemo"];
  account: AccountState;
  accountConfigured: boolean;
  accountChanged: () => Promise<void>;
  refreshAccount: ReturnType<typeof useAccount>["refresh"];
}) {
  const active = !demo && (account.status === "guest" || account.status === "signed-in");
  const [state, setState] = useState<ProfileState>({ status: "loading" });
  const request = useRef(0);
  const dirty = useRef(false);
  const invalidate = useCallback(() => { ++request.current; }, []);

  const refresh = useCallback(async () => {
    if (!active) { if (!demo) await refreshAccount(); return; }
    const id = ++request.current;
    const result = await service.load();
    if (id !== request.current) return;
    setState(result);
    if (result.status === "failed" && result.error === "authentication") await refreshAccount();
    return result;
  }, [active, demo, refreshAccount, service]);

  useEffect(() => {
    if (!active) return;
    const unsubscribe = service.subscribe(() => { void refresh(); });
    void refresh();
    return () => {
      invalidate();
      unsubscribe();
    };
  }, [active, invalidate, refresh, service]);

  const save = async (draft: ProfileDraft, revision: string | null) => {
    if (!active) return { status: "failed", error: "network" } as const;
    const result = await service.save(draft, revision);
    if (result.status === "saved") {
      invalidate();
      setState({ status: "ready", record: result.record });
    } else if (result.status === "failed" && (result.error === "conflict" || result.error === "authentication")) {
      await refresh();
    }
    return result;
  };

  const reset = async (expected: ExpectedProfile) => {
    if (!active) return { status: "failed", error: "network" } as const;
    const result = await service.reset(expected);
    if (result.status === "reset") {
      invalidate();
      setState({ status: "ready", record: null });
    } else if ((result.error === "conflict" || result.error === "authentication")) {
      await refresh();
    }
    return result;
  };

  const setDirty = useCallback((value: boolean) => { dirty.current = value; }, []);
  const guardNavigation = () => !dirty.current || window.confirm("Leave this page and discard unsaved profile changes?");

  const currentState: ProfileState = demo ? { status: "ready", record: demoProfile } : account.status === "unavailable" ? { status: "failed", error: "network" } : state;
  return <ProfileContext.Provider value={{ state: currentState, demo, setDemo, account, accountConfigured, accountChanged, refresh, save, reset, guardNavigation, setDirty }}>
    {children}
  </ProfileContext.Provider>;
}

export function useProfile() {
  const value = useContext(ProfileContext);
  if (!value) throw new Error("ProfileProvider is required");
  const record = value.state.status === "ready" ? value.state.record : null;
  const profile = record?.profile;
  return { ...value, record, profile, city: findCity(profile?.cityId) };
}
