"use client";

import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { ActionLink, Panel } from "@/components/page-elements";
import { useProfile } from "@/components/profile/profile-provider";
import { submitAccount } from "@/lib/account/browser";
import { GuestMigration } from "./guest-migration";

export function AccountControls({ signedInOnly = false }: { signedInOnly?: boolean }) {
  const { account, accountConfigured, accountChanged, guardNavigation, refresh } = useProfile();
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");

  async function signOut() {
    if (working || !guardNavigation()) return;
    setWorking(true);
    setError("");
    const result = await submitAccount("sign-out");
    if (result.ok) await accountChanged();
    else setError(result.message);
    setWorking(false);
  }

  if (signedInOnly && account.status !== "signed-in") return null;
  return (
    <section className="account-panel" aria-label="Account and storage">
      <Panel title="Account and storage" icon={ShieldCheck}>
        {account.status === "loading" && <p role="status">Checking your account…</p>}
        {account.status === "unavailable" && <div className="profile-stack">
          <p>Account status could not be verified. Cloud edits are paused.</p>
          <button type="button" className="outline-button" onClick={() => void refresh()}>Retry account check</button>
        </div>}
        {account.status === "guest" && (
          <>
            <p>{accountConfigured ? "Guest mode. Profiles saved here stay in this browser."
              : "Guest mode. Account and cloud storage are unavailable until Supabase is configured."}</p>
            {accountConfigured && <div className="profile-actions">
              <ActionLink href="/auth/sign-in">Sign in</ActionLink>
              <ActionLink href="/auth/sign-up">Create an account</ActionLink>
            </div>}
          </>
        )}
        {account.status === "signed-in" && (
          <>
            <p>Signed in. Profile changes are saved to your account.</p>
            <button type="button" className="outline-button" disabled={working} onClick={() => void signOut()}>
              {working ? "Signing out…" : "Sign out"}
            </button>
            {error && <p role="alert" className="field-error">{error}</p>}
            <GuestMigration />
          </>
        )}
      </Panel>
    </section>
  );
}
