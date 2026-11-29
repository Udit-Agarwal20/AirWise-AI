"use client";

import { ChartNoAxesColumnIncreasing, ClipboardList, SlidersHorizontal, Wind } from "lucide-react";
import { useState } from "react";
import { ActionLink, DetailList, Panel, Status } from "@/components/page-elements";
import { useProfile } from "@/components/profile/profile-provider";
import { useAirLocation } from "@/components/dashboard/air-location";
import { SelectedImpactInputs } from "@/components/intelligence/workspace-summary";
import { ImpactInputs } from "@/components/profile/workspace-details";
import { useIntelligence } from "@/components/intelligence/provider";
import { impactCatalogue } from "@/data/emission-factors/catalogue";
import { sustainableGuidance } from "@/data/guidance/sustainable-guidance";
import { modeOptions, numericInput } from "@/lib/profile/model";
import { localTime } from "@/lib/air-quality/freshness";
import { projections, type EmissionEstimate } from "@/lib/impact/contract";
import { factorsForMode, zeroDirectMode, type Factor } from "@/lib/impact/factors";
import { estimateExposure, getOutdoorReference } from "@/lib/impact/exposure";
import { InlineExplanation } from "@/components/assistant/explanations";
import { differenceLabel, impactPrimary, impactValue } from "@/lib/impact/presentation";
import { useImpact, type ImpactDraft } from "./provider";

const percent = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 1 });
const gasLabel = (gas: "CO2" | "CO2e") => gas === "CO2" ? "CO₂" : "CO₂e";

function NumberField({ label, value, change, max, min = 0, step = "any" }: {
  label: string; value: string; change: (next: string) => void; max: number; min?: number; step?: string;
}) {
  return <label className="intel-field">{label}
    <input type="number" inputMode={step === "any" ? "decimal" : "numeric"} min={min} max={max} step={step}
      value={value} onChange={(event) => change(event.target.value)} />
  </label>;
}

function ScenarioSide({ side, label }: { side: "baseline" | "alternative"; label: string }) {
  const { draft, update } = useImpact();
  const value = draft[side];
  const factors = value.mode ? factorsForMode(value.mode, impactCatalogue.factors) : [];
  const selected = factors.find(({ id }) => id === value.factor);
  const zero = value.mode && zeroDirectMode(value.mode);
  const untravelled = value.mode === "remote" || value.mode === "none";
  const change = (fields: Partial<ImpactDraft[typeof side]>) => update({ [side]: { ...value, ...fields } });
  return <fieldset className="impact-side">
    <legend>{label}</legend>
    <label className="intel-field">{label} mode
      <select value={value.mode} onChange={(event) => change({
        mode: event.target.value as typeof value.mode, factor: "", occupancy: "",
      })}>
        <option value="">Choose a mode</option>
        {Object.entries(modeOptions).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select>
    </label>
    {!untravelled && <NumberField label={`${label} one-way distance (km)`} value={value.distance} max={500}
      change={(distance) => change({ distance })} />}
    {!zero && <label className="intel-field">{label} emission factor
      <select value={value.factor} disabled={!factors.length} onChange={(event) => change({ factor: event.target.value })}>
        <option value="">{factors.length ? "Choose the matching vehicle or service" : "No verified factor for this mode"}</option>
        {factors.map((factor) => <option key={factor.id} value={factor.id}>{factor.label} · India, {factor.publicationYear}</option>)}
      </select>
    </label>}
    {selected && <p className="impact-factor-label">{selected.label} · India, {selected.publicationYear}</p>}
    {selected?.distanceBasis === "vehicle-km" && <NumberField label={`${label} people in vehicle (including driver)`}
      value={value.occupancy} min={1} max={99} step="1" change={(occupancy) => change({ occupancy })} />}
    {selected?.distanceBasis === "passenger-km" && <p className="intel-note">Passenger occupancy is already reflected in this factor.</p>}
    {zero && <p className="intel-note">{untravelled ? "Only the removed commute is counted. Other emissions remain unknown."
      : "Zero direct tailpipe emissions for this mode. Other emissions remain outside this comparison."}</p>}
  </fieldset>;
}

function Editor() {
  const { draft, update, calculate } = useImpact();
  const annual = draft.period === "month" || draft.period === "year";
  const share = numericInput(draft.replacement);
  return <Panel title="Scenario editor" description="Edit assumptions without changing your saved profile or routine." icon={SlidersHorizontal}>
    <form className="impact-editor" noValidate onSubmit={(event) => { event.preventDefault(); calculate(); }}>
      <div className="impact-sides">
        <ScenarioSide side="baseline" label="Baseline" />
        <ScenarioSide side="alternative" label="Alternative" />
      </div>
      <fieldset className="intel-input-grid">
        <legend>How often you make the trip</legend>
        <label className="intel-field">Journey type
          <select value={draft.journey} onChange={(event) => update({ journey: event.target.value as ImpactDraft["journey"] })}>
            <option value="">Choose one-way or return</option><option value="one-way">One-way per day</option>
            <option value="return">Return trip with two equal-distance legs</option>
          </select>
        </label>
        <NumberField label="Commute days per week" value={draft.dayCount} max={7} step="1" change={(dayCount) => update({ dayCount })} />
        <NumberField label="Journeys replaced (%)" value={draft.replacement} max={100} change={(replacement) => update({ replacement })} />
        <label className="intel-field">Projection period
          <select value={draft.period} onChange={(event) => update({ period: event.target.value as ImpactDraft["period"] })}>
            {Object.entries(projections).map(([id, title]) => <option key={id} value={id}>{title}</option>)}
          </select>
        </label>
        {annual && <NumberField label="Active commute weeks per year" value={draft.activeWeeks} max={52} step="1"
          change={(activeWeeks) => update({ activeWeeks })} />}
      </fieldset>
      <label className="impact-replacement">Adjust replacement share
        <input type="range" min={0} max={100} step="any" value={share ?? 0}
          aria-valuetext={share === undefined || share < 0 || share > 100 ? "Enter a valid replacement percentage" : `${share}% of journeys replaced`}
          onChange={(event) => update({ replacement: event.currentTarget.value })} />
      </label>
      <button type="submit" className="button-link">Calculate emissions</button>
    </form>
  </Panel>;
}

function FactorEvidence({ factor }: { factor: Factor | null }) {
  if (!factor) return <p>Zero direct commute tailpipe emissions by the selected mode or absence of travel. No external factor was applied.</p>;
  return <div className="impact-evidence">
    <strong>{factor.label}</strong>
    <p>{factor.value} {factor.massUnit} {gasLabel(factor.gas)} per {factor.distanceBasis === "vehicle-km" ? "vehicle-km" : "passenger-km"} ·
      {factor.geography === "IN" ? " India" : " United Kingdom"} · {factor.publicationYear} · {factor.version}</p>
    <p>{factor.locator}. {factor.referenceYear === null ? "The study does not specify a single reference year for this factor." : `Reference year ${factor.referenceYear}.`}</p>
    <ul>{[...factor.assumptions, ...factor.limitations].map((item) => <li key={item}>{item}</li>)}</ul>
    <a className="text-link" href={factor.url}>{factor.organization} · Original report and methodology</a>
  </div>;
}

function ResultBars({ result }: { result: EmissionEstimate }) {
  const maximum = Math.max(result.baseline, result.scenarioTotal);
  const unit = `kg ${gasLabel(result.gas)} per traveller`;
  return <figure className="impact-chart">
    <figcaption>Allocated emissions estimates, {projections[result.period].toLowerCase()}</figcaption>
    <div className="impact-bars" aria-hidden="true">
      {[["Baseline", result.baseline], ["With replacement", result.scenarioTotal]].map(([label, value], index) =>
        <div className="impact-bar-row" key={label}>
          <span>{label}</span><div className="impact-bar-track"><div data-alternative={index === 1} style={{ width: maximum ? `${Number(value) / maximum * 100}%` : "0%" }} /></div>
        </div>)}
    </div>
    <DetailList items={[{ label: "Baseline estimate", value: `${impactValue(result.baseline)} ${unit}` },
      { label: "Scenario with replacement", value: `${impactValue(result.scenarioTotal)} ${unit}` },
      { label: "Alternative if every trip were replaced", value: `${impactValue(result.alternativeOnly)} ${unit}` }]} />
  </figure>;
}

function Results() {
  const { outcome } = useImpact();
  return <section id="impact-results" aria-label="Emissions results"><Panel title="Estimated emissions" description="Allocated transport emissions under the scenario assumptions" icon={ChartNoAxesColumnIncreasing}>
    {outcome?.status === "estimate" ? <>
      <div className="impact-headline" data-change={outcome.difference < 0 ? "increase" : outcome.difference > 0 ? "decrease" : "unchanged"} role="status">
        <p>{differenceLabel(outcome.difference)}</p>
        <strong>{impactPrimary(Math.abs(outcome.difference), outcome.period)} <small>kg {gasLabel(outcome.gas)} per traveller</small></strong>
        <p>{projections[outcome.period]} · {outcome.boundary === "direct" ? "Direct tailpipe" : outcome.boundary}
          {outcome.relative !== null ? ` · ${percent.format(Math.abs(outcome.relative))}% of baseline` : " · Relative difference undefined for zero baseline"}</p>
      </div>
      {(outcome.baselineFactor || outcome.alternativeFactor) && <p className="intel-note">Historical reference factors · India GHG Program, 2015. The values describe the study’s vehicle or service categories.</p>}
      <ResultBars result={outcome} />
      <details className="intel-library impact-method">
        <summary>Methodology, assumptions and sources</summary>
        <p>Vehicle-km factors use distance × factor ÷ occupants. Passenger-km factors use distance × factor with no additional division.</p>
        <p>The scenario adds remaining baseline trips and replacement trips. The difference subtracts the scenario result from the baseline estimate.</p>
        <p>Detailed signed difference · {impactValue(outcome.difference)} kg {gasLabel(outcome.gas)} per traveller.</p>
        <p>{outcome.input.replacement}% replaced · {impactValue(outcome.legs)} one-way legs represented · Catalogue {outcome.factorCatalogueVersion}.</p>
        {(outcome.period === "year" || outcome.period === "month") && <p>{outcome.input.activeWeeks} active weeks per year.
          {outcome.period === "month" && " The annual total is divided by 12 to show an average month."}</p>}
        {[...outcome.assumptions, ...outcome.limitations].map((line) => <p key={line}>{line}</p>)}
        <h3>Baseline factor</h3><FactorEvidence factor={outcome.baselineFactor} />
        <h3>Alternative factor</h3><FactorEvidence factor={outcome.alternativeFactor} />
      </details>
    </> : <div className="empty-state" role={outcome ? "status" : undefined}>
      <strong>No emissions estimate</strong>
      <p>{outcome?.message ?? "Choose the journey and matching factors, then enter the missing assumptions."}</p>
    </div>}
    <InlineExplanation topic="impact" label="Explain this estimate" />
  </Panel></section>;
}

function Exposure() {
  const { city: savedCity, record, state: profileState } = useProfile();
  const { city, air } = useAirLocation();
  const { now } = useIntelligence();
  const [state, setState] = useState({ revision: record?.revision, source: "regional" as "regional" | "hypothetical",
    concentration: "", baseline: "", alternative: "" });
  if (state.revision !== record?.revision) setState({ revision: record?.revision, source: "regional", concentration: "", baseline: "", alternative: "" });
  const selected = savedCity ?? city;
  const weather = air.state.status === "ready" ? air.state.context : null;
  const reference = getOutdoorReference(weather, selected?.id, now);
  const checking = state.source === "regional" && (profileState.status === "loading" || air.state.status === "loading" || !now);
  const durations = { unit: "μg/m³", baselineMinutes: numericInput(state.baseline) ?? null,
    alternativeMinutes: numericInput(state.alternative) ?? null } as const;
  const input = state.source === "hypothetical" ? { ...durations, source: state.source, concentration: numericInput(state.concentration) ?? null }
    : { ...durations, source: state.source, cityId: selected?.id };
  const result = state.source === "regional" && !reference ? { status: "unavailable", code: "environment" } as const
    : estimateExposure(input, weather, now);
  return <Panel title="Outdoor concentration-time proxy" description="Explore outdoor minutes under one PM2.5 assumption" icon={Wind}>
    <label className="intel-field">Concentration source
      <select value={state.source} onChange={(event) => setState({ ...state, source: event.target.value as typeof state.source })}>
        <option value="regional">Current regional PM2.5 reference</option>
        <option value="hypothetical">Enter a hypothetical concentration</option>
      </select>
    </label>
    {state.source === "regional" && reference && <div className="impact-reference">
      <Status>{reference.kind === "modeled" ? "Modeled regional reference" : "Station observation reference"}</Status>
      <p>{selected?.name} · {impactValue(reference.value)} μg/m³ · {reference.provider} / {reference.originalSource}
        {selected && <> · <time dateTime={reference.validAt}>{localTime(reference.validAt, selected.timeZone)}</time></>}</p>
      {reference.kind === "modeled" && <p>{reference.resolutionKm ? `Approximate model grid ${reference.resolutionKm} km. ` : ""}
        {reference.issuedAt ? "Model issuance is supplied." : "Model issuance time is unavailable."}</p>}
    </div>}
    {state.source === "hypothetical" && <NumberField label="Hypothetical PM2.5 (μg/m³)" max={10000} value={state.concentration}
      change={(concentration) => setState({ ...state, concentration })} />}
    <div className="intel-input-grid">
      <NumberField label="Baseline outdoor minutes" value={state.baseline} max={1440}
        change={(baseline) => setState({ ...state, baseline })} />
      <NumberField label="Alternative outdoor minutes" value={state.alternative} max={1440}
        change={(alternative) => setState({ ...state, alternative })} />
    </div>
    {result.status === "proxy" ? <div role="status" className="impact-reference">
      <Status>{result.source === "hypothetical" ? "Hypothetical outdoor scenario" : "Regional reference scenario"}</Status>
      <DetailList items={[{ label: "Baseline outdoor component", value: `${impactValue(result.baseline)} ${result.unit}` },
        { label: "Alternative outdoor component", value: `${impactValue(result.alternative)} ${result.unit}` }]} />
    </div> : <p role="status">{checking ? "Checking the regional PM2.5 reference…" : result.code === "environment"
      ? "Current regional PM2.5 is unavailable for this city. You can enter a hypothetical concentration."
      : result.code === "invalid" ? "Check the concentration and minute limits." : "Enter both outdoor durations and a concentration to compare."}</p>}
    <p>PM2.5 concentration × outdoor minutes ÷ 60. Only the outdoor component is included. Indoor and in-vehicle conditions, inhaled dose and health outcomes are outside this comparison.</p>
    <p>This reference does not establish route exposure or a suitable time for activity.</p>
  </Panel>;
}

export function ImpactWorkspace() {
  const { handoff, handoffOutdated } = useIntelligence();
  const { draft } = useImpact();
  const matches = draft.baseline.mode === handoff?.baselineMode && draft.alternative.mode === handoff?.alternativeMode;
  return <div className="intel-stack impact-stack">
    <Panel title="Scenario overview" icon={ClipboardList} description="Compare a usual trip with a proposed change. This session is kept in this tab.">
      {handoffOutdated && <p role="status" className="intel-urgent">The prior comparison is outdated. Refresh it in Sustainable Choices or enter a standalone what-if scenario.</p>}
      {handoff ? <>
        <details className="intel-library" open={matches}><summary>Original Alternatives handoff</summary><SelectedImpactInputs /></details>
        <p><strong>Current scenario:</strong> {draft.baseline.mode ? modeOptions[draft.baseline.mode] : "Choose a baseline"} → {draft.alternative.mode ? modeOptions[draft.alternative.mode] : "Choose an alternative"}</p>
        <Status>{matches && handoff.feasibility === "reported" ? "Availability reported by you" : "Conditional what-if scenario"}</Status>
        <p>{matches ? sustainableGuidance[handoff.alternativeId].conditions : "The edited travel modes differ from the handoff and have unverified feasibility."}</p>
      </> : <ImpactInputs />}
      <p className="intel-note">Saved values prefill the baseline and frequency where known. Add the alternative distance, vehicle details and any other missing inputs yourself.</p>
      <div className="intel-inline"><ActionLink href="/alternatives">View sustainable choices</ActionLink><a className="text-link" href="#impact-results">Jump to results</a></div>
    </Panel>
    <div className="impact-lab"><Editor />
    <Results /></div>
    <Exposure />
  </div>;
}
