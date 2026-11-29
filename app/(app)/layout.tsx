import type { ReactNode } from "react";
import { AirLocationProvider } from "@/components/dashboard/air-location";
import { PlanProvider } from "@/components/planner/plan-provider";
import { IntelligenceProvider } from "@/components/intelligence/provider";
import { ImpactProvider } from "@/components/impact/provider";
import { AssistantProvider } from "@/components/assistant/provider";
import { InteractionMotion } from "@/components/design-system/motion";
import { AppShell } from "@/components/app-shell";

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  return <InteractionMotion><AirLocationProvider><PlanProvider><IntelligenceProvider><ImpactProvider><AssistantProvider><AppShell>{children}</AppShell></AssistantProvider></ImpactProvider></IntelligenceProvider></PlanProvider></AirLocationProvider></InteractionMotion>;
}
