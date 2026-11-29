import type { Metadata } from "next";
import { DailyPlanner } from "@/components/planner/daily-planner";
import { PageHeader } from "@/components/page-elements";

export const metadata: Metadata = { title: "Daily plan" };

export default function PlanPage() {
  return <>
    <PageHeader title="Daily plan" description="Review your commitments and choose practical adaptations for the day." />
    <DailyPlanner />
  </>;
}
