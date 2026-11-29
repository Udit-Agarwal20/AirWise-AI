"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { AccountFormFields } from "./account-form-fields";
import { submitAccount } from "@/lib/account/browser";
import { confirmationSchema, credentialSchemas, type AuthScreen } from "@/lib/account/contracts";
import { InteractionMotion } from "@/components/design-system/motion";
import { AtmosphericFlow } from "@/components/design-system/atmospheric-flow";
import { ActionLink, PageHeader, Panel } from "@/components/page-elements";
import { fieldErrors, type FieldErrors } from "@/components/profile/fields";
import { useProfile } from "@/components/profile/profile-provider";

const screens = {
  "sign-in": ["Sign in", "Open the profile and routine saved to your account.", "Sign in"],
  "sign-up": ["Create an account", "An account lets you save and access your profile across devices.", "Create account"],
  "forgot-password": ["Recover your account", "Request an email with a password recovery link.", "Send recovery email"],
  "reset-password": ["Choose a new password", "Open this screen from a valid recovery email.", "Update password"],
  confirm: ["Confirm email action", "Continue only if you requested this email for your own account.", "Confirm and continue"],
} as const;

export function AccountForm({ screen, configured, invalidLink }: { screen: AuthScreen; configured: boolean; invalidLink?: boolean }) {
  const [title, description, action] = screens[screen];
  const [errors, setErrors] = useState<FieldErrors>({});
  const [notice, setNotice] = useState<{ text: string; error?: boolean } | undefined>(
    invalidLink ? { text: "This link is invalid or expired. Request a new email to try again.", error: true } : undefined,
  );
  const [working, setWorking] = useState(false);
  const { accountChanged, account } = useProfile();
  const [confirmation, setConfirmation] = useState<{ token_hash: string; type: "email" | "signup" | "recovery" } | null>();
  useEffect(() => {
    if (screen !== "confirm" || account.status === "loading") return;
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      const parts = new URLSearchParams(window.location.hash.slice(1));
      const parsed = confirmationSchema.safeParse({ token_hash: parts.get("token_hash"), type: parts.get("type") });
      window.history.replaceState(window.history.state, "", window.location.pathname);
      setConfirmation(parsed.success ? parsed.data : null);
    });
    return () => { active = false; };
  }, [account.status, screen]);
  const router = useRouter();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (working) return;
    const raw = Object.fromEntries(new FormData(event.currentTarget));
    let input: unknown = {};
    if (screen === "confirm") {
      if (!confirmation) return;
      input = confirmation;
    } else {
      const parsed = credentialSchemas[screen].safeParse(raw);
      if (!parsed.success) {
        setErrors(fieldErrors(parsed.error.issues));
        setNotice({ text: "Check the highlighted fields.", error: true });
        return;
      }
      input = parsed.data;
    }
    setWorking(true);
    setErrors({});
    setNotice(undefined);
    const result = await submitAccount(screen, input);
    setWorking(false);
    if (!result.ok) {
      setNotice({ text: result.message, error: true });
    } else if (result.outcome === "check-email") {
      setNotice({ text: "If your email is eligible, you’ll receive a link. Check your inbox and spam folder." });
    } else if (result.outcome === "recovery-ready") {
      await accountChanged();
      router.replace("/auth/reset-password");
    } else if (result.outcome === "password-updated" || result.outcome === "signed-in") {
      await accountChanged();
      router.replace("/dashboard");
    }
  }

  return (
    <InteractionMotion><div className="account-page"><div className="account-form-pane">
      <PageHeader title={title} description={description} />
      <Panel title="AirWise account" icon={ShieldCheck}>
        {configured && account.status === "loading" && <p role="status">Checking your account…</p>}
        {configured && account.status !== "loading" && (
          <form className="profile-stack" noValidate aria-label={title} onSubmit={(event) => void submit(event)}>
            <AccountFormFields screen={screen} errors={errors} />
            {screen === "confirm" && confirmation === null && <p role="alert" className="field-error">Open a current confirmation or recovery email to continue.</p>}
            {notice && <p className={notice.error ? "profile-notice profile-error" : "profile-notice"} role={notice.error ? "alert" : "status"}>{notice.text}</p>}
            <button className="button-link" type="submit" disabled={working || (screen === "confirm" && !confirmation)}>{working ? "Please wait…" : action}</button>
          </form>
        )}
        {!configured && <p>Account and cloud storage are unavailable until Supabase is configured. Guest profiles are available on this browser.</p>}
        <div className="profile-actions">
          {configured && screen !== "sign-in" && <ActionLink href="/auth/sign-in">Sign in</ActionLink>}
          {configured && screen === "sign-in" && <>
            <ActionLink href="/auth/sign-up">Create an account</ActionLink>
            <ActionLink href="/auth/forgot-password">Forgot your password?</ActionLink>
          </>}
          <ActionLink href="/dashboard" primary={!configured}>{account.status === "signed-in" ? "Return to dashboard" : "Continue as guest"}</ActionLink>
        </div>
      </Panel>
    </div><aside className="account-atmosphere"><AtmosphericFlow /><div><h2>Outdoor air, daily plans and choices at home</h2><p>Read the regional model, work around your routine, and explore the evidence behind each choice.</p></div></aside></div></InteractionMotion>
  );
}
