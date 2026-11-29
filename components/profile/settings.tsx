"use client";

import { CalendarDays, House, MapPin, Route, ShieldCheck, SlidersHorizontal, UserRound, Wallet } from "lucide-react";
import { useState } from "react";
import { ActionLink, Panel } from "@/components/page-elements";
import { storageMessages } from "@/lib/profile/service";
import { fieldErrors, type FieldErrors } from "./fields";
import { BudgetField, CityFields, HouseholdFields, LifestyleFields, TransportFields } from "./profile-fields";
import { useProfile } from "./profile-provider";
import { LocalStorageNote, ProfileStatus, ResetProfileButton } from "./profile-status";
import { RoutineEditor } from "./routine-editor";
import { useProfileDraft } from "./use-profile-draft";

const sections = [
  ["location", "Location"], ["lifestyle", "Lifestyle"], ["routine", "Daily routine"],
  ["transportation", "Transportation"], ["household", "Household preferences"],
  ["budget", "Budget preferences"], ["privacy", "Local data and privacy"],
];

export function Settings() {
  const { state, record, save, account } = useProfile();
  const cloud = account.status === "signed-in";
  const [routinePending, setRoutinePending] = useState(false);
  const { draft, update: updateDraft, revision, dirty, discard } = useProfileDraft(routinePending);
  const [editorKey, setEditorKey] = useState(0);
  const [errors, setErrors] = useState<ReturnType<typeof groupIssues>>({});
  const [message, setMessage] = useState<{ text: string; error?: boolean }>();
  const [working, setWorking] = useState(false);
  const stale = state.status === "ready" && revision !== (record?.revision ?? null);

  function update(patch: Parameters<typeof updateDraft>[0]) {
    setMessage(undefined);
    updateDraft(patch);
  }

  function discardEdits(text: string) {
    discard();
    setRoutinePending(false);
    setEditorKey((key) => key + 1);
    setErrors({});
    setMessage({ text });
  }

  async function saveEdits() {
    if (routinePending) {
      setMessage({ text: "Save or cancel the open activity before saving your profile.", error: true });
      document.getElementById("routine")?.scrollIntoView();
      return;
    }
    setWorking(true);
    setMessage(undefined);
    const result = await save(draft, revision);
    setWorking(false);
    if (result.status === "saved") {
      discardEdits(cloud ? "Profile saved to your account." : "Profile saved in this browser.");
    } else if (result.status === "invalid") {
      setErrors(groupIssues(result.issues));
      setMessage({ text: "Check the highlighted fields before saving.", error: true });
      requestAnimationFrame(() => {
        const field = document.querySelector<HTMLElement>("main [aria-invalid=true], main [data-city-error=true] input[type=search]");
        field?.focus();
      });
    } else {
      setMessage({ text: storageMessages[result.error], error: true });
    }
  }

  if ((state.status === "loading" || state.status === "failed") && !dirty) {
    return (
      <div className="profile-stack">
        <ProfileStatus recover onReset={() => discardEdits("Local profile deleted.")} />
        <ActionLink href="/dashboard">Return to dashboard</ActionLink>
      </div>
    );
  }

  if (!record && !dirty) {
    return (
      <Panel title={cloud ? "Cloud data and privacy" : "Local data and privacy"} icon={ShieldCheck}>
        <p role={message ? "status" : undefined}>{message?.text ?? (cloud ? "There’s no saved profile in your account." : "There’s no saved profile on this browser.")}</p>
        <LocalStorageNote />
        <ActionLink href="/onboarding" primary>Start profile setup</ActionLink>
      </Panel>
    );
  }

  return (
    <div className="settings-layout">
      <nav aria-label="Settings sections" className="settings-index">
        <div className="eyebrow settings-index-title"><SlidersHorizontal size={15} aria-hidden="true" />Profile sections</div>
        {sections.map(([id, title]) => <a key={id} href={`#${id}`}>{id === "privacy" && cloud ? "Cloud data and privacy" : title}</a>)}
      </nav>
      <div className="settings-sections">
        <div className="settings-controls">
          <div role={message?.error ? "alert" : "status"} className={message?.error ? "field-error" : undefined}>
            {message?.text ?? (dirty ? "Unsaved profile changes" : cloud ? "Changes are saved to your account." : "Changes are saved on this device.")}
          </div>
          <div className="profile-actions">
            <button type="button" disabled={working || (!dirty && !stale)} className="outline-button"
              onClick={() => {
                if (!stale || !dirty || window.confirm("Replace your edits with the latest saved profile?")) {
                  discardEdits(stale ? "Loaded the latest saved profile." : "Unsaved edits discarded.");
                }
              }}>
              {stale ? "Load latest profile" : "Cancel edits"}
            </button>
            <button type="button" className="button-link" disabled={working || !dirty || stale || state.status !== "ready"}
              onClick={() => void saveEdits()}>
              {working ? "Saving…" : "Save changes"}
            </button>
          </div>
        </div>
        <ProfileStatus recover onReset={() => discardEdits("Local profile deleted.")} />
        {stale && <p className="profile-notice" role="alert">The profile changed in {cloud ? "another session" : "another tab"}. Your edits are here until you choose to load the latest profile.</p>}
        <section id="location" aria-label="Location" data-city-error={!!errors.location?.cityId}>
          <Panel title="Location" icon={MapPin}><CityFields draft={draft} update={update} errors={errors.location ?? {}} /></Panel>
        </section>
        <section id="lifestyle" aria-label="Lifestyle">
          <Panel title="Lifestyle" icon={UserRound}><LifestyleFields value={draft.lifestyle} onChange={(lifestyle) => update({ lifestyle })} /></Panel>
        </section>
        <section id="routine" aria-label="Daily routine">
          <Panel title="Daily routine" icon={CalendarDays} description={`Times follow ${draft.timeZone || "your selected time zone"}`}>
            <RoutineEditor key={editorKey} value={draft.routine} onChange={(routine) => update({ routine })}
              onPendingChange={(pending) => { if (pending) update({}); setRoutinePending(pending); }} />
          </Panel>
        </section>
        <section id="transportation" aria-label="Transportation">
          <Panel title="Transportation" icon={Route}><TransportFields value={draft.transport} onChange={(transport) => update({ transport })} errors={errors.transport ?? {}} /></Panel>
        </section>
        <section id="household" aria-label="Household preferences">
          <Panel title="Household preferences" icon={House}><HouseholdFields value={draft.household} onChange={(household) => update({ household })} /></Panel>
        </section>
        <section id="budget" aria-label="Budget preferences">
          <Panel title="Budget preferences" icon={Wallet}><BudgetField value={draft.budget} onChange={(budget) => update({ budget })} /></Panel>
        </section>
        <section id="privacy" aria-label={cloud ? "Cloud data and privacy" : "Local data and privacy"}>
          <Panel title={cloud ? "Cloud data and privacy" : "Local data and privacy"} icon={ShieldCheck}>
            <LocalStorageNote />
            {record && <ResetProfileButton expected={record.revision} cloud={cloud}
              onReset={() => discardEdits(cloud ? "Cloud profile deleted." : "Local profile deleted.")} />}
          </Panel>
        </section>
      </div>
    </div>
  );
}

function groupIssues(issues: ReadonlyArray<{ path: PropertyKey[]; message: string }>): { location?: FieldErrors; transport?: FieldErrors } {
  return { location: fieldErrors(issues), transport: fieldErrors(issues, "transport") };
}
