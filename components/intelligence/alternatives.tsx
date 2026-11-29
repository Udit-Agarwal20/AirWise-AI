"use client";

import { ArrowLeftRight, Bike, BusFront, CarFront, Footprints, House, Route, UsersRound } from "lucide-react";
import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { ActionLink, DetailList, Panel, Status } from "@/components/page-elements";
import { useProfile } from "@/components/profile/profile-provider";
import { ProfileStatus } from "@/components/profile/profile-status";
import { evidence } from "@/data/guidance/phase6-sources";
import { sustainableGuidance, type AlternativeId } from "@/data/guidance/sustainable-guidance";
import { travelOptions, travelSessionSchema } from "@/lib/alternatives/engine";
import { elevated } from "@/lib/planner/environment";
import { budgetOptions, modeOptions } from "@/lib/profile/model";
import { transportDetails } from "@/lib/profile/presentation";
import { InlineExplanation } from "@/components/assistant/explanations";
import { EvidenceLinks } from "./evidence";
import { useIntelligence } from "./provider";

const groups = {
  all: "All available comparisons", commute: "Usual commute", errands: "Optional errands",
  vehicle: "Current vehicle use", household: "Household practices", community: "Waste and community",
} as const;
type Group = keyof typeof groups;
const optionRows = Object.entries(travelOptions) as [keyof typeof travelOptions, string][];

function TravelOptions() {
  const { travel, setTravel } = useIntelligence();
  return <details className="intel-library">
    <summary>Clarify which alternatives are available</summary>
    <p>These optional answers stay in this tab. A saved “No” or fixed commute still limits substitutions. Change those in Settings if your circumstances changed.</p>
    <fieldset className="intel-input-grid">
      <legend>Options you can actually use</legend>
      {optionRows.map(([id, label]) => <label className="intel-field" key={id}>{label}
        <select value={travel[id] ?? "unknown"} onChange={(event) => {
          const parsed = travelSessionSchema.safeParse({ ...travel, [id]: event.target.value });
          if (parsed.success) setTravel(parsed.data);
        }}>
          <option value="unknown">Unknown</option><option value="yes">Yes</option><option value="no">No</option>
        </select></label>)}
    </fieldset>
  </details>;
}

export function AlternativesWorkspace() {
  const { profile } = useProfile();
  const { assessment, comparisons, outdoor, setHandoff } = useIntelligence();
  const [group, setGroup] = useState<Group>("all");
  const [picked, setPicked] = useState<AlternativeId>();
  const [occupancy, setOccupancy] = useState("");
  const router = useRouter();
  const tableTitle = useId();
  const options = comparisons.filter(({ id }) => group === "all" || sustainableGuidance[id].group === group);
  const comparison = options.find(({ id }) => id === picked) ?? options[0];
  const entry = comparison ? sustainableGuidance[comparison.id] : null;
  const elevatedOutdoor = !!outdoor && elevated(outdoor);
  const parsedOccupancy = occupancy === "" ? null : Number(occupancy);
  const badOccupancy = parsedOccupancy !== null && (!Number.isInteger(parsedOccupancy) || parsedOccupancy < 1 || parsedOccupancy > 99);
  const baseline = entry?.group === "commute" || entry?.group === "vehicle"
    ? (profile?.transport.mode ? modeOptions[profile.transport.mode] : "Usual travel") : groups[entry?.group ?? group];
  const alternativeIcons = { transit: BusFront, carpool: UsersRound, active: Bike, walk: Footprints, remote: House };
  const AlternativeIcon = comparison ? alternativeIcons[comparison.id as keyof typeof alternativeIcons] ?? Route : Route;
  const BaselineIcon = profile?.transport.mode === "car" ? CarFront : Route;
  return <div className="intel-stack mobility-workspace">
    <Panel title="Your usual trip" icon={Route}>
      <ProfileStatus />
      {profile ? <>
        <DetailList items={[...transportDetails(profile), {
          label: "Budget", value: profile.budget ? budgetOptions[profile.budget] : "Not specified",
        }]} />
        <ActionLink href="/settings#transportation">Edit commute preferences</ActionLink>
        <TravelOptions />
      </> : <><p>Add a profile to compare options that fit your commitments and budget.</p>
        <ActionLink href="/onboarding" primary>Set up your profile</ActionLink></>}
    </Panel>
    {assessment.emergency ? <Panel title="Immediate safety concern reported" icon={Route}>
      <p>Address the immediate household concern before comparing routine options.</p>
      <ActionLink href="/indoor">Return to household safety guidance</ActionLink>
    </Panel> : profile && <>
      <Panel title="Exposure and emissions" icon={BusFront}>
        <Status>{elevatedOutdoor ? (outdoor?.source === "observed" ? "Elevated outdoor observation" : "Elevated modeled outdoor context") : outdoor?.aqi ? "Regional outdoor context available"
          : outdoor?.freshness === "stale" ? "Stale outdoor context" : "Current local conditions unverified"}</Status>
        <p>{elevatedOutdoor ? "Walking and cycling are withheld as commute options in this elevated regional context."
          : "Walking and cycling require a suitable route, access, equipment where needed, and reliable local conditions."}</p>
        <p>A change that reduces vehicle emissions can still increase time outdoors or physical exertion. Regional AQI cannot identify a safer route or time.</p>
        <a className="text-link" href={evidence.cpcb.url}>Check CPCB monitoring</a>
      </Panel>
      <Panel title="Compare alternatives" icon={ArrowLeftRight}>
        <div className="intel-input-grid">
          <label className="intel-field">Choose a baseline
            <select value={group} onChange={(event) => {
              setGroup(event.target.value as Group); setPicked(undefined); setOccupancy("");
            }}>{Object.entries(groups).map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select>
          </label>
          <label className="intel-field">Alternative to compare
            <select value={comparison?.id ?? ""} disabled={!options.length} onChange={(event) => {
              setPicked(event.target.value as AlternativeId); setOccupancy("");
            }}>
              {!options.length && <option value="">None available</option>}
              {options.map(({ id }) => <option key={id} value={id}>{sustainableGuidance[id].title}</option>)}
            </select>
          </label>
        </div>
        {comparison && entry ? <article className="intel-comparison">
          <div className="transport-figure" aria-hidden="true">
            <span><BaselineIcon size={28} />Usual choice</span><ArrowLeftRight size={18} />
            <span><AlternativeIcon size={28} />Alternative</span>
          </div>
          <div className="intel-inline">
            <h3 id={tableTitle}>{entry.title}</h3>
            <Status>{comparison.feasibility === "reported" ? "You reported availability" : "Conditional option"}</Status>
          </div>
          <p>{entry.conditions}</p>
          <table aria-labelledby={tableTitle}>
            <thead><tr><th scope="col">Dimension</th><th scope="col">What to compare</th></tr></thead>
            <tbody>{[
              ["Baseline", baseline], ["Emissions", entry.emissions], ["Personal exposure", entry.exposure],
              ["Cost", entry.cost === "free" ? "No additional purchase if existing access suffices." : "Check actual fares or costs."],
              ["Convenience", entry.convenience], ["Unknown information", entry.unknowns],
            ].map(([key, value]) => <tr key={key}><th scope="row">{key}</th><td>{value}</td></tr>)}</tbody>
          </table>
          <details className="intel-library"><summary>Evidence and applicability</summary><EvidenceLinks ids={entry.evidence} />
            <p>Keep essential commitments. AirWise has no verified fares, routes, and travel times for this comparison.</p>
          </details>
          <InlineExplanation topic="alternatives" label="Explain this comparison" selection={{ alternativeId: comparison.id }} />
          {comparison.impactEligible && <>
            {comparison.id === "carpool" && <label className="intel-field intel-occupancy">People in the shared vehicle (optional)
              <input type="number" inputMode="numeric" min="1" max="99" step="1" value={occupancy}
                onChange={(event) => setOccupancy(event.target.value)} aria-invalid={badOccupancy} />
            </label>}
            <button type="button" className="button-link" disabled={badOccupancy} onClick={() => {
              if (setHandoff(comparison, comparison.id === "carpool" ? parsedOccupancy : null)) router.push("/impact");
            }}>Use this comparison in Impact</button>
            <p className="intel-note">Impact uses the known inputs and asks for any missing assumptions.</p>
          </>}
        </article> : <p>No feasible options match this baseline. Review availability in your profile or choose another comparison.</p>}
        <details className="intel-library"><summary>Browse all applicable options</summary>
          {options.length ? <ul>{options.map(({ id, feasibility }) =>
            <li key={id}>{sustainableGuidance[id].title} · {feasibility === "reported" ? "Reported available" : "Conditional"}</li>)}</ul>
            : <p>No options in this category.</p>}
        </details>
      </Panel>
    </>}
  </div>;
}
