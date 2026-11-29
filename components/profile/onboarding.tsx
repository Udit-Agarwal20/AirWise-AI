"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, CalendarDays, Check, ClipboardCheck, House, MapPin, Route, UserRound, Wind } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { PageHeader } from "@/components/page-elements";
import { AtmosphericFlow } from "@/components/design-system/atmospheric-flow";
import { StepEntry } from "@/components/design-system/motion";
import { Card } from "@/components/ui/card";
import { draftTransport, locationSchema, transportationSchema, validateDraft } from "@/lib/profile/model";
import { storageMessages } from "@/lib/profile/service";
import { fieldErrors, type FieldErrors } from "./fields";
import { BudgetField, CityFields, HouseholdFields, LifestyleFields, TransportFields } from "./profile-fields";
import { useProfile } from "./profile-provider";
import { LocalStorageNote, ProfileStatus } from "./profile-status";
import { ProfileSummary } from "./profile-summary";
import { RoutineEditor } from "./routine-editor";
import { useProfileDraft } from "./use-profile-draft";

const steps = [
  { label: "Location", title: "Choose your city", description: "Choose a city to see its regional outdoor air estimates when the provider has data.", icon: MapPin },
  { label: "Lifestyle", title: "Tell us about your day", description: "Choose what fits your life. You can leave every field on this step blank.", icon: UserRound },
  { label: "Daily routine", title: "Build your routine", description: "Add the activities you already do. Fixed commitments and flexible activities stay as you enter them.", icon: CalendarDays },
  { label: "Transportation", title: "How do you get around?", description: "Share your usual commute, if you have one. These details will help compare trips later.", icon: Route },
  { label: "Household", title: "Add household preferences", description: "These optional details will help future guidance fit your home, budget and available options.", icon: House },
  { label: "Review", title: "Review your profile", description: "Check your details before saving. You can update them at any time in Settings.", icon: ClipboardCheck },
];

export function Onboarding() {
  const router = useRouter();
  const { state, record, save, guardNavigation, setDirty, account } = useProfile();
  const [step, setStep] = useState(0);
  const [furthest, setFurthest] = useState(0);
  const [returnToReview, setReturnToReview] = useState(false);
  const [routinePending, setRoutinePending] = useState(false);
  const { draft, update: updateDraft, revision, dirty, discard } = useProfileDraft(routinePending);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [notice, setNotice] = useState("");
  const [working, setWorking] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const previousStep = useRef(step);
  const { label, title, description, icon: Icon } = steps[step];
  const reviewing = step === steps.length - 1;
  const validated = reviewing ? validateDraft(draft) : null;
  const stale = state.status === "ready" && revision !== (record?.revision ?? null);

  useEffect(() => {
    if (step !== previousStep.current) {
      heading.current?.focus();
      previousStep.current = step;
    }
  }, [step]);

  function update(patch: Parameters<typeof updateDraft>[0]) {
    setErrors({});
    setNotice("");
    updateDraft(patch);
  }

  function go(next: number) {
    setErrors({});
    setNotice("");
    setStep(next);
    setFurthest(Math.max(next, furthest));
  }

  function checkCurrentStep() {
    if (routinePending) {
      setNotice("Save or cancel the open activity before leaving this step.");
      return false;
    }
    const result = step === 0
      ? locationSchema.safeParse({ cityId: draft.cityId, timeZone: draft.timeZone })
      : step === 3 ? transportationSchema.safeParse(draftTransport(draft.transport)) : null;
    if (result && !result.success) {
      setErrors(fieldErrors(result.error.issues));
      setNotice(step === 0 ? "Check your city and time zone." : "Check the highlighted commute fields.");
      requestAnimationFrame(() => {
        const field = content.current?.querySelector<HTMLElement>("[aria-invalid=true]")
          ?? content.current?.querySelector<HTMLElement>("input[type=search]");
        field?.focus();
      });
      return false;
    }
    return true;
  }

  async function advance() {
    if (working || state.status !== "ready" || (reviewing && (stale || !validated?.success))) return;
    if (!checkCurrentStep()) return;
    if (!reviewing) {
      go(returnToReview ? steps.length - 1 : step + 1);
      setReturnToReview(false);
      return;
    }
    setWorking(true);
    setNotice("");
    const result = await save(draft, revision);
    setWorking(false);
    if (result.status === "saved") {
      discard();
      setDirty(false);
      router.replace("/dashboard");
    } else {
      setNotice(result.status === "failed" ? storageMessages[result.error] : "Some details need attention. Edit the highlighted section before saving.");
    }
  }

  function resetDraft() {
    setRoutinePending(false);
    discard();
    go(0);
    setFurthest(0);
    setReturnToReview(false);
  }

  return (
    <>
      <PageHeader title="Set up your workspace" description="Add a city and share as much of your routine as you’d like." />
      <div className="onboarding-layout">
        <aside className="onboarding-rail" aria-label="Setup progress">
          <AtmosphericFlow />
          <div className="rail-title"><Wind size={19} aria-hidden="true" /><strong>{account.status === "signed-in" ? "Account profile" : "Guest profile"}</strong></div>
          <ol className="setup-steps">
            {steps.map(({ label, icon: StepIcon }, index) => (
              <li data-active={index === step} key={label} aria-current={index === step ? "step" : undefined}>
                {index < furthest && index !== step ? <Check size={17} aria-hidden="true" /> : <StepIcon size={17} aria-hidden="true" />}
                {label}{index < furthest && index !== step && <span className="sr-only"> (visited)</span>}
              </li>
            ))}
          </ol>
          <LocalStorageNote />
        </aside>
        <Card className="onboarding-card">
          <div className="step-progress">
            <span className="eyebrow">Step {step + 1} of {steps.length} · {label}</span>
            <progress className="setup-progress" value={step + 1} max={steps.length} aria-label="Onboarding progress" />
          </div>
          <header className="step-header">
            <span className="icon-tile"><Icon size={21} aria-hidden="true" /></span>
            <div><h2 ref={heading} tabIndex={-1}>{title}</h2><p>{description}</p></div>
          </header>
          <ProfileStatus recover onReset={resetDraft} />
          {stale && <div className="profile-notice profile-stack"><p>A newer saved profile is available. Your edits are still in this form.</p>
            <button type="button" className="outline-button" onClick={() => {
              if (!dirty || window.confirm("Replace the current edits with the latest saved profile?")) resetDraft();
            }}>Load latest saved profile</button>
          </div>}
          {(state.status === "ready" || dirty) && (
            <>
              <form className="profile-stack" aria-label={`${label} step`} noValidate onSubmit={(event) => { event.preventDefault(); void advance(); }}>
                <div ref={content} className="step-content"><StepEntry key={step}>
                  {step === 0 && <CityFields draft={draft} update={update} errors={errors} />}
                  {step === 1 && <LifestyleFields value={draft.lifestyle} onChange={(lifestyle) => update({ lifestyle })} />}
                  {step === 2 && <RoutineEditor value={draft.routine} onChange={(routine) => update({ routine })}
                    onPendingChange={(pending) => { if (pending) update({}); setRoutinePending(pending); }} />}
                  {step === 3 && <TransportFields value={draft.transport} onChange={(transport) => update({ transport })} errors={errors} />}
                  {step === 4 && <div className="profile-stack"><HouseholdFields value={draft.household} onChange={(household) => update({ household })} />
                    <BudgetField value={draft.budget} onChange={(budget) => update({ budget })} /></div>}
                  {reviewing && (
                    <div className="profile-stack">
                      {validated?.success ? <ProfileSummary profile={validated.data} onEdit={(next) => { setReturnToReview(true); go(next); }} />
                        : <button type="button" className="outline-button" onClick={() => go(0)}>Return to setup to review your details</button>}
                      <LocalStorageNote />
                    </div>
                  )}
                </StepEntry></div>
                {notice && <p role="alert" className="profile-notice profile-error">{notice}</p>}
                <div className="step-actions">
                  {step > 0 && <button className="outline-button" type="button" disabled={working} onClick={() => {
                    if (routinePending) {
                      setNotice("Save or cancel the open activity before leaving this step.");
                      return;
                    }
                    go(returnToReview ? steps.length - 1 : step - 1);
                    setReturnToReview(false);
                  }}><ArrowLeft size={16} aria-hidden="true" />Back</button>}
                  <button className="button-link" type="submit" disabled={working || state.status !== "ready" || (reviewing && (stale || !validated?.success))}>
                    {working ? "Saving…" : reviewing ? "Save profile and finish" : returnToReview ? "Back to review" : "Continue"}
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                </div>
              </form>
            </>
          )}
          <Link className="text-link guest-link" href="/dashboard"
            onNavigate={(event) => { if (!guardNavigation()) event.preventDefault(); }}>
            {record || account.status === "signed-in" ? "Return to dashboard" : "Explore as a guest"}
          </Link>
        </Card>
      </div>
    </>
  );
}
