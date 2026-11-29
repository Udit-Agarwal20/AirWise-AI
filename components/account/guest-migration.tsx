"use client";

import { useEffect, useId, useRef, useState } from "react";
import { LocalProfileRepository } from "@/lib/profile/local-repository";
import { createDraft } from "@/lib/profile/model";
import { ProfileService, type ProfileState } from "@/lib/profile/service";
import { equivalentProfiles } from "@/lib/profile/guest-migration";
import { useProfile } from "@/components/profile/profile-provider";

const repository = new LocalProfileRepository();
const local = new ProfileService(repository);
type Decision = "replace" | "remove";

export function GuestMigration() {
  const { state, record, save, refresh } = useProfile();
  const [guest, setGuest] = useState<ProfileState>({ status: "loading" });
  const [dismissed, setDismissed] = useState(false);
  const [working, setWorking] = useState(false);
  const [result, setResult] = useState<{ text: string; error?: boolean }>();
  const [decision, setDecision] = useState<Decision>("replace");
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    let active = true;
    const load = () => void local.load().then((value) => { if (active) setGuest(value); });
    load();
    const unsubscribe = repository.subscribe(load);
    return () => { active = false; unsubscribe(); };
  }, []);

  const localRecord = guest.status === "ready" ? guest.record : null;
  const alreadyVerified = !!(localRecord && record && equivalentProfiles(localRecord.profile, record.profile));

  function confirm(action: Decision) {
    setDecision(action);
    dialog.current?.showModal();
    cancel.current?.focus();
  }

  async function apply(action: "import" | Decision) {
    if (!localRecord || state.status !== "ready" || working) return;
    setWorking(true);
    setResult(undefined);
    try {
      const currentLocal = await repository.getProfile();
      if (currentLocal?.revision !== localRecord.revision) {
        setGuest(await local.load());
        throw new Error("local-changed");
      }
      if (action === "remove") {
        if (!record) throw new Error("cloud-changed");
        const verified = await refresh();
        if (verified?.status !== "ready" || verified.record?.revision !== record.revision ||
            !equivalentProfiles(localRecord.profile, verified.record.profile)) throw new Error("cloud-changed");
        await repository.deleteProfile(localRecord.revision);
        setGuest({ status: "ready", record: null });
        setResult({ text: "Browser copy deleted. Your cloud profile is kept." });
        return;
      }
      const response = await save(createDraft(localRecord.profile), record?.revision ?? null);
      if (response.status !== "saved") {
        setResult({
          error: true,
          text: response.status === "failed" && response.error === "conflict"
            ? "The cloud profile changed. Review the latest cloud profile before replacing it. Your browser copy was kept."
            : "The import could not be confirmed. Your browser copy was kept. Try again.",
        });
        return;
      }
      const verified = await refresh();
      if (verified?.status !== "ready" || verified.record?.revision !== response.record.revision ||
          !equivalentProfiles(localRecord.profile, verified.record.profile)) throw new Error("verify");
      setResult({ text: "Cloud import verified. You can keep or delete the browser copy." });
    } catch {
      setResult({ text: "The operation could not be confirmed. Check your connection and review both copies before trying again.", error: true });
    } finally {
      setWorking(false);
      dialog.current?.close();
    }
  }

  return (
    <div className="account-decision profile-stack">
      <h3>Browser guest profile</h3>
      {guest.status === "loading" && <p role="status">Checking this browser for a guest profile…</p>}
      {guest.status === "failed" && <p>The browser copy could not be read. It stays on this browser. You can review local data after signing out.</p>}
      {guest.status === "ready" && !localRecord && <p>No guest profile is saved in this browser.</p>}
      {localRecord && state.status !== "ready" && <p>Import choices are available after the account profile loads.</p>}
      {localRecord && state.status === "ready" && dismissed && <div className="profile-stack">
        <p>Your browser copy is preserved. You can review the import choices later.</p>
        <button type="button" className="outline-button" onClick={() => setDismissed(false)}>Review browser copy</button>
      </div>}
      {localRecord && state.status === "ready" && !dismissed && (
        <div className="profile-stack">
          <p>{alreadyVerified
            ? "The browser copy matches the verified cloud profile."
            : record ? "This browser and your account each have a profile. Choose which profile the account should use."
              : "Import your browser profile to this account, or keep it on this browser for guest use."}</p>
          <div className="profile-actions">
            {alreadyVerified
              ? <button type="button" className="outline-button danger-text" disabled={working} onClick={() => confirm("remove")}>Delete browser copy</button>
              : record
                ? <button type="button" className="outline-button" disabled={working || state.status !== "ready"} onClick={() => confirm("replace")}>Replace cloud profile</button>
                : <button type="button" className="button-link" disabled={working || state.status !== "ready"}
                  onClick={() => void apply("import")}>{working ? "Importing…" : "Import browser profile"}</button>}
            {record && !alreadyVerified && <button type="button" className="quiet-button" disabled={working} onClick={() => setDismissed(true)}>Continue with cloud profile</button>}
            <button type="button" className="quiet-button" disabled={working} onClick={() => setDismissed(true)}>Keep browser copy{record && !alreadyVerified ? " and cancel" : ""}</button>
          </div>
          <dialog ref={dialog} className="profile-dialog" aria-labelledby={`${id}-title`} aria-describedby={`${id}-description`}>
            <h2 id={`${id}-title`}>{decision === "replace" ? "Replace your cloud profile?" : "Delete the browser copy?"}</h2>
            <p id={`${id}-description`}>{decision === "replace"
              ? "This replaces the account’s saved city, routine and preferences with the browser copy."
              : "This deletes the guest profile on this browser. Your cloud profile stays in your account."}</p>
            <div className="profile-actions">
              <button ref={cancel} className="outline-button" type="button" disabled={working} onClick={() => dialog.current?.close()}>Cancel</button>
              <button className="button-link danger-button" type="button" disabled={working} onClick={() => void apply(decision)}>
                {working ? "Working…" : decision === "replace" ? "Confirm cloud replacement" : "Confirm browser deletion"}
              </button>
            </div>
          </dialog>
        </div>
      )}
      {result && <p className="profile-notice" role={result.error ? "alert" : "status"}>{result.text}</p>}
    </div>
  );
}
