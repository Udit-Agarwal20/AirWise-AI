"use client";

import { House, Route } from "lucide-react";
import { ActionLink, DetailList, Panel } from "@/components/page-elements";
import { indoorGuidance } from "@/data/guidance/indoor-guidance";
import { sustainableGuidance } from "@/data/guidance/sustainable-guidance";
import { modeOptions } from "@/lib/profile/model";
import { useIntelligence } from "./provider";

export function IntelligenceSummary() {
  const { assessment, indoor, actions, comparisons } = useIntelligence();
  const complete = indoor.recommendations.filter(({ id }) => actions[id] === "completed").length;
  const top = indoor.recommendations[0];
  return <>
    <Panel title="Indoor guidance" icon={House}>
      {assessment.emergency ? <p>Immediate household safety concern reported.</p> : <>
        <p>{Object.values(assessment).some((value) => value && value !== "unknown" && value !== "private")
          ? "Household assessment in progress." : "Use your household preferences and optional assessment."} {complete} applicable actions completed.</p>
        {top && <p>{indoorGuidance[top.id].title}</p>}
      </>}
      <ActionLink href="/indoor">Explore indoor guidance</ActionLink>
    </Panel>
    <Panel title="Sustainable choices" icon={Route}>
      {comparisons.length > 0 ? <p>{comparisons.length} applicable or conditional comparisons. {sustainableGuidance[comparisons[0].id].title}.</p>
        : <p>Explore travel choices that fit your commitments, budget and access.</p>}
      <ActionLink href="/alternatives">Explore travel choices</ActionLink>
    </Panel>
  </>;
}

export function SelectedImpactInputs() {
  const { handoff } = useIntelligence();
  return <>
    {handoff && <section aria-label="Selected alternative inputs">
      <h3>{sustainableGuidance[handoff.alternativeId].title}</h3>
      <DetailList items={[
        { label: "Selected baseline mode", value: modeOptions[handoff.baselineMode] },
        { label: "Selected alternative mode", value: modeOptions[handoff.alternativeMode] },
        { label: "Selected one-way distance", value: handoff.distanceKm === null ? "Unknown" : `${handoff.distanceKm} km` },
        { label: "Selected days per week", value: handoff.daysPerWeek === null ? "Unknown" : String(handoff.daysPerWeek) },
        ...(handoff.alternativeMode === "shared" ? [{ label: "Shared vehicle occupancy", value: handoff.occupancy === null ? "Unknown" : String(handoff.occupancy) }] : []),
        { label: "Outdoor evidence", value: handoff.environmentalSource
          ? `${handoff.environmentalSource === "modeled" ? "Modeled" : "Observed"} · ${handoff.environmentalFreshness}` : "Unavailable" },
      ]} />
    </section>}
  </>;
}
