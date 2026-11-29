"use client";

import { useEffect, useState } from "react";
import { createDraft, type ProfileDraft } from "@/lib/profile/model";
import { useProfile } from "./profile-provider";

type EditSession = { draft: ProfileDraft; initial: string; revision: string | null };

export function useProfileDraft(extraDirty = false) {
  const { profile, record, setDirty } = useProfile();
  const [session, setSession] = useState<EditSession | null>(null);
  const sessionDirty = !!session && JSON.stringify(session.draft) !== session.initial;
  const activeSession = sessionDirty || extraDirty ? session : null;
  const draft = activeSession?.draft ?? createDraft(profile);
  const revision = activeSession ? activeSession.revision : record?.revision ?? null;
  const dirty = extraDirty || sessionDirty;

  useEffect(() => {
    setDirty(dirty);
    if (!dirty) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener("beforeunload", warn);
    return () => {
      setDirty(false);
      window.removeEventListener("beforeunload", warn);
    };
  }, [dirty, setDirty]);

  function update(patch: Partial<ProfileDraft>) {
    setSession({ draft: { ...draft, ...patch }, initial: activeSession?.initial ?? JSON.stringify(draft), revision });
  }

  return { draft, update, revision, dirty, discard: () => setSession(null) };
}
