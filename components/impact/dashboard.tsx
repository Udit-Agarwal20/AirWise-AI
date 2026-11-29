"use client";

import { ChartNoAxesColumnIncreasing } from "lucide-react";
import { ActionLink, Panel } from "@/components/page-elements";
import { projections } from "@/lib/impact/contract";
import { useImpact } from "./provider";
import { differenceLabel, impactPrimary } from "@/lib/impact/presentation";

export function DashboardImpact() {
  const { outcome } = useImpact();
  return <Panel title="Impact comparison" icon={ChartNoAxesColumnIncreasing}>
    {outcome?.status === "estimate" ? <p>{differenceLabel(outcome.difference)} of {impactPrimary(Math.abs(outcome.difference), outcome.period)}
      {" "}kg {outcome.gas === "CO2" ? "CO₂" : "CO₂e"} per traveller, {projections[outcome.period].toLowerCase()}.
      {" "}This is a scenario estimate.</p> : <p>Compare allocated commute emissions and outdoor time under explicit assumptions.</p>}
    <ActionLink href="/impact">View impact comparison</ActionLink>
  </Panel>;
}
