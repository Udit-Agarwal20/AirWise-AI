"use client";

import { CookingPot, House, ListChecks, ShieldAlert, SlidersHorizontal, Wind } from "lucide-react";
import { useState } from "react";
import { ActionLink, DetailList, Panel, Status } from "@/components/page-elements";
import { useProfile } from "@/components/profile/profile-provider";
import { ProfileStatus } from "@/components/profile/profile-status";
import { householdDetails } from "@/lib/profile/presentation";
import { categoryLabels, costLabels, indoorGuidance, type IndoorId } from "@/data/guidance/indoor-guidance";
import { evidence } from "@/data/guidance/phase6-sources";
import { answerLabels, assessmentFields, assessmentSchema, type Assessment } from "@/lib/indoor/engine";
import { aqiLabels } from "@/lib/air-quality/standards";
import { localTime } from "@/lib/air-quality/freshness";
import { useAirLocation } from "@/components/dashboard/air-location";
import { InlineExplanation } from "@/components/assistant/explanations";
import { emergencyInstruction, emergencyLabels, gasInstruction } from "@/lib/indoor/emergency";
import { EvidenceLinks } from "./evidence";
import { useIntelligence } from "./provider";

const purifierTypes = { unknown: "Unknown", mechanical: "Mechanical particle filter", other: "Another type", na: "Not applicable",
  private: "Prefer not to answer" } as const;
const ncr = ["delhi", "noida", "ghaziabad", "gurugram", "faridabad"];
const entries = Object.entries(assessmentFields) as [keyof typeof assessmentFields, string][];

function Choice({ label, value, options, change }: {
  label: string; value: string; options: Record<string, string>; change: (value: string) => void;
}) {
  return <label className="intel-field">{label}
    <select value={value} onChange={(event) => change(event.target.value)}>
      {Object.entries(options).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
    </select>
  </label>;
}

function SafetyBoundary() {
  const { assessment, setAssessment } = useIntelligence();
  const danger = assessment.emergency;
  const change = (value: string) => {
    const checked = assessmentSchema.safeParse({ ...assessment, emergency: value || undefined });
    if (checked.success) setAssessment(checked.data);
  };
  return <Panel title="Immediate safety concern" icon={ShieldAlert}>
    <Choice label="Report an immediate safety concern" value={danger ?? ""}
      options={{ "": "No immediate concern reported", ...emergencyLabels }} change={change} />
    {danger && <div className="intel-urgent" role="alert">
      <h3>{emergencyLabels[danger]}</h3>
      <p>{emergencyInstruction.split("112")[0]}<a href="tel:112">112</a>{emergencyInstruction.split("112")[1]}</p>
      {danger === "gas" && <p>{gasInstruction.split("1906")[0]}<a href="tel:1906">1906</a>.</p>}
      <p>Keep alarms active. An air cleaner, a window, or a change in outdoor AQI cannot replace emergency response.</p>
      <EvidenceLinks ids={["emergency", ...(danger === "gas" ? ["gas"] as const : danger === "co" ? ["co"] as const : [])]} />
    </div>}
  </Panel>;
}

function HouseholdAssessment() {
  const { profile } = useProfile();
  const { assessment, setAssessment } = useIntelligence();
  function update(key: keyof Assessment, value: string) {
    const checked = assessmentSchema.safeParse({ ...assessment, [key]: value });
    if (checked.success) setAssessment(checked.data);
  }
  const sources = entries.filter(([key]) => !["purchase", "exhaust"].includes(key) && assessment[key] === "yes");
  const fields = profile?.household.purifier === "yes" ? [...entries.map(([key]) => key), "purifierType", "filterCurrent"] as const : entries.map(([key]) => key);
  const unknowns = fields.filter((key) => !assessment[key] || assessment[key] === "unknown").length;
  return <Panel title="Household assessment" icon={SlidersHorizontal}>
    <p>Your answers are optional and stay in this tab. Saved cooking, purifier and budget preferences come from your profile.</p>
    <fieldset className="intel-input-grid">
      <legend>What applies at home?</legend>
      {entries.map(([key, label]) => <Choice key={key} label={label} value={assessment[key] ?? "unknown"} options={answerLabels}
        change={(value) => update(key, value)} />)}
      {profile?.household.purifier === "yes" && <>
        <Choice label="Purifier type" value={assessment.purifierType ?? "unknown"} options={purifierTypes} change={(value) => update("purifierType", value)} />
        <Choice label="Filter maintenance is current" value={assessment.filterCurrent ?? "unknown"} options={answerLabels}
          change={(value) => update("filterCurrent", value)} />
      </>}
    </fieldset>
    <p className="intel-note" role="status">Reported sources: {sources.length ? sources.map(([, label]) => label.toLowerCase()).join(", ") : "none confirmed"}.
      {" "}{unknowns} unanswered or unknown. Exhaust: {answerLabels[assessment.exhaust ?? "unknown"].toLowerCase()}.</p>
  </Panel>;
}

function OutdoorContext() {
  const { city: savedCity } = useProfile();
  const { city, air } = useAirLocation();
  const { outdoor } = useIntelligence();
  const relevant = savedCity ?? city;
  return <Panel title="Outdoor context" icon={Wind}>
    {air.state.status === "loading" ? <p role="status">Checking outdoor conditions…</p> : <>
      <Status>{outdoor?.reason === "mismatch" ? "Preview city differs from your saved city"
        : outdoor?.freshness === "stale" ? "Stale outdoor data"
          : outdoor?.aqi ? (outdoor.source === "modeled" ? "Modeled outdoor estimate" : "Outdoor station observation")
            : "Current outdoor AQI unavailable"}</Status>
      {outdoor?.aqi && <p>{relevant?.name} · <strong>{outdoor.aqi.value} {aqiLabels[outdoor.aqi.standard]}</strong> · {outdoor.aqi.category}</p>}
      {outdoor?.source && <p>{outdoor.sourceName}{outdoor.sourceId === "open-meteo-cams-global" ? " · CAMS/ECMWF" : ""}
        {outdoor.validAt && relevant && <> · <time dateTime={outdoor.validAt}>{localTime(outdoor.validAt, relevant.timeZone)}</time></>}</p>}
    </>}
    <p>Indoor air quality has not been measured. Regional data cannot tell you when to open windows. Keep required ventilation available.</p>
    <div className="intel-inline">
      <a className="text-link" href={evidence.cpcb.url}>CPCB monitoring</a>
      {relevant && ncr.includes(relevant.id) && <a className="text-link" href={evidence.caqm.url}>Check current Delhi-NCR advisories</a>}
    </div>
  </Panel>;
}

const stateLabels = { suggested: "Suggested", accepted: "Accepted", completed: "Completed", skipped: "Skipped" } as const;

function IndoorAction({ id, conditional }: { id: IndoorId; conditional: boolean }) {
  const entry = indoorGuidance[id];
  const { actions, track } = useIntelligence();
  const state = actions[id] ?? "suggested";
  return <article className="intel-action">
    <header className="intel-inline"><span className="intel-kicker">{categoryLabels[entry.category]}</span><Status>{conditional ? "Conditional" : "Applies to your answers"}</Status></header>
    <h3>{entry.title}</h3>
    <p>{entry.action}</p>
    <div className="intel-inline"><strong>{costLabels[entry.cost]}</strong><span>· {stateLabels[state]}</span></div>
    <details>
      <summary>Why it applies, equipment and evidence</summary>
      <DetailList items={[{ label: "Why it applies", value: entry.condition }, { label: "Equipment", value: entry.equipment },
        { label: "Potential benefit", value: entry.benefit }, { label: "Limits", value: entry.limits }]} />
      <EvidenceLinks ids={entry.evidence} />
    </details>
    <div className="intel-inline">
      {state === "suggested" && <>
        <button type="button" className="outline-button" onClick={() => track(id, "accepted")}>Accept action</button>
        <button type="button" className="outline-button" onClick={() => track(id, "skipped")}>Skip action</button>
      </>}
      {state === "accepted" && <button type="button" className="outline-button" onClick={() => track(id, "completed")}>Mark completed</button>}
      {state !== "suggested" && <button type="button" className="outline-button" onClick={() => track(id, "suggested")}>Undo {stateLabels[state].toLowerCase()}</button>}
    </div>
    <InlineExplanation topic="indoor" label="Explain this household action" selection={{ indoorId: id }} />
    <span className="sr-only" role="status">{entry.title}: {stateLabels[state]}</span>
  </article>;
}

function Checklist() {
  const { indoor, actions, error, resetChecklist } = useIntelligence();
  const { record, account, demo } = useProfile();
  const [confirm, setConfirm] = useState(false);
  const entries = indoor.recommendations;
  const completed = entries.filter(({ id }) => actions[id] === "completed").length;
  return <Panel title="Household checklist" icon={ListChecks}>
    <p role="status">{completed} of {entries.length} applicable actions completed.</p>
    <p>Checklist progress records your actions. It does not indicate measured improvement. {record && !demo && account.status === "guest"
      ? "Checked actions are saved in this browser." : "Checked actions stay in the current tab."}</p>
    {error && <p role="alert" className="intel-urgent">{error}</p>}
    {(error || Object.keys(actions).length > 0) && <>
      <button type="button" className="outline-button" onClick={() => setConfirm(!confirm)} aria-expanded={confirm}>Clear household checklist</button>
      {confirm && <div className="intel-inline">
        <button type="button" className="outline-button" onClick={() => { resetChecklist(); setConfirm(false); }}>Confirm clearing checklist</button>
        <button type="button" className="text-link" onClick={() => setConfirm(false)}>Keep checklist</button>
      </div>}
    </>}
  </Panel>;
}

function HouseholdSchematic() {
  return <section className="household-plan" aria-labelledby="household-plan-heading">
    <svg viewBox="0 0 270 205" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M27 95 117 27l94 68v92H27zM27 96h184M114 97v90M115 139h96M51 121h31m-30 14h30m-30 14h30M174 106v25m10-25v25m10-25v25" />
      <path d="M46 166h52m35-10h38v20h-38zM188 148v31m8-28 8 8-8 8M53 73c10-7 22-7 33 0m-25-10c7-5 14-6 21-2" />
      <circle cx="117" cy="66" r="11" strokeDasharray="3 3" />
    </svg>
    <h2 id="household-plan-heading">Household air pathways</h2>
    <p>Illustrative layout. Your assessment uses only the conditions and equipment you report.</p>
    <nav aria-label="Household guidance areas">
      <a href="#household-assessment">Cooking and other sources</a>
      <a href="#household-outdoor">Ventilation</a>
      <a href="#household-actions">Filtration and actions</a>
    </nav>
  </section>;
}

export function IndoorWorkspace() {
  const { profile, city } = useProfile();
  const { indoor } = useIntelligence();
  const recommendations = indoor.recommendations;
  return <div className="intel-stack">
    <SafetyBoundary />
    {!indoor.emergency && <>
      <div className="intel-columns">
        <HouseholdSchematic />
        <Panel title="Saved household context" icon={House} description={city?.name}>
          <ProfileStatus />
          {profile ? <DetailList items={householdDetails(profile).filter(({ label }) =>
            !["Preferred effort", "Ability to change activities"].includes(label))} /> : <p>Save a profile to bring your household preferences here.</p>}
          <ActionLink href={profile ? "/settings#household" : "/onboarding"}>{profile ? "Edit household preferences" : "Set up a household profile"}</ActionLink>
        </Panel>
        <div className="household-outdoor" id="household-outdoor"><OutdoorContext /></div>
      </div>
      <section id="household-assessment"><HouseholdAssessment /></section>
      <section id="household-actions"><Panel title="Priority actions" icon={CookingPot} description="Start with the sources you identified and the equipment you already have.">
        <div className="intel-cards">{recommendations.slice(0, 4).map(({ id, applicability }) =>
          <IndoorAction key={id} id={id} conditional={applicability === "conditional"} />)}</div>
        {recommendations.length > 4 && <details className="intel-library">
          <summary>More applicable household actions</summary>
          <div className="intel-cards">{recommendations.slice(4).map(({ id, applicability }) =>
            <IndoorAction key={id} id={id} conditional={applicability === "conditional"} />)}</div>
        </details>}
        {profile?.budget === "free" && <p className="intel-note">Your free-only preference keeps purchase options out of these actions.</p>}
        <details className="intel-library"><summary>How household air guidance works</summary>
          <p>Source control comes first. Kitchen or bathroom exhaust serves a specific source. General ventilation can bring outdoor pollution indoors.</p>
          <p>Mechanical filters capture particles that pass through them. Room size and particle CADR help compare options. Particle filtration does not establish gas removal or measure indoor conditions.</p>
          <EvidenceLinks ids={["indoor", "filters"]} />
        </details>
      </Panel></section>
      <Checklist />
    </>}
  </div>;
}
