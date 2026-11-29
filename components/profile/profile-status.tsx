"use client";

import { useId, useRef, useState } from "react";
import { AlertCircle, ShieldCheck } from "lucide-react";
import { ActionLink } from "@/components/page-elements";
import { storageMessages } from "@/lib/profile/service";
import { type ExpectedProfile } from "@/lib/profile/repository";
import { useProfile } from "./profile-provider";

export function ResetProfileButton({ expected, onReset, cloud = false }: {
  expected: ExpectedProfile;
  onReset: () => void;
  cloud?: boolean;
}) {
  const { reset } = useProfile();
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const id = useId();

  async function confirm() {
    setWorking(true);
    const result = await reset(expected);
    setWorking(false);
    dialog.current?.close();
    if (result.status === "reset") onReset();
    else setError(storageMessages[result.error]);
  }

  return (
    <div className="reset-control">
      <button className="outline-button danger-text" type="button" onClick={() => {
        setError("");
        dialog.current?.showModal();
        cancel.current?.focus();
      }}>{cloud ? "Delete cloud profile" : "Delete local profile"}</button>
      <dialog ref={dialog} className="profile-dialog" aria-labelledby={`${id}-title`} aria-describedby={`${id}-description`}>
        <h2 id={`${id}-title`}>{cloud ? "Delete your cloud profile?" : "Delete the profile on this browser?"}</h2>
        <p id={`${id}-description`}>{cloud ? "This removes the account’s city, routine and preferences. Your sign-in account and browser copy are kept."
          : "This removes the saved city, routine, preferences, browser plan history and household checklist. This action cannot be undone."}</p>
        <div className="profile-actions">
          <button ref={cancel} type="button" className="outline-button" disabled={working} onClick={() => dialog.current?.close()}>Keep profile</button>
          <button type="button" className="button-link danger-button" disabled={working} onClick={() => void confirm()}>
            {working ? "Deleting…" : "Confirm deletion"}
          </button>
        </div>
      </dialog>
      {error && <p role="alert" className="field-error">{error}</p>}
    </div>
  );
}

export function ProfileStatus({ recover = false, onReset = () => {} }: { recover?: boolean; onReset?: () => void }) {
  const { state, refresh, account } = useProfile();
  if (state.status === "loading") return <p role="status" className="profile-notice">{account.status === "signed-in" ? "Loading cloud profile…"
    : account.status === "loading" ? "Checking your account…" : "Loading local profile…"}</p>;
  if (state.status !== "failed") return null;

  const canDelete = state.error === "corrupt" || state.error === "unsupported";
  return (
    <div className="storage-notice profile-stack">
      <p role="alert"><AlertCircle size={19} aria-hidden="true" />{storageMessages[state.error]}</p>
      {recover ? (
        <div className="profile-actions">
          <button type="button" className="outline-button" onClick={() => void refresh()}>Retry loading</button>
          {canDelete && <ResetProfileButton expected="unreadable" onReset={onReset} />}
        </div>
      ) : <ActionLink href="/settings">Open local data settings</ActionLink>}
    </div>
  );
}

export function LocalStorageNote() {
  const { account } = useProfile();
  return (
    <p className="local-storage-note">
      <ShieldCheck size={19} aria-hidden="true" />
      <span>{account.status === "signed-in" ? "Your profile is saved to your account and can be opened on other devices."
        : "When you save your profile, it stays in this browser. Clearing site data removes it."}</span>
    </p>
  );
}
