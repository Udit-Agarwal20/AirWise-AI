import type { Metadata } from "next";
import { DailyBrief } from "@/components/assistant/explanations";
import { DashboardImpact } from "@/components/impact/dashboard";
import { AccountControls } from "@/components/account/account-controls";
import { IntelligenceSummary } from "@/components/intelligence/workspace-summary";
import { DashboardPlan } from "@/components/planner/daily-planner";
import { DashboardProfile } from "@/components/profile/workspace-details";
import { AirQualityDashboard } from "@/components/dashboard/air-quality-dashboard";
import { PageHeader } from "@/components/page-elements";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return (
    <>
      <PageHeader
        title="Air quality and daily choices"
        description="Local air conditions, your daily routine and the choices you can make at home and on the move."
      />
      <AirQualityDashboard dailyBrief={<DailyBrief />} />
      <div className="dashboard-grid">
        <DashboardPlan />
        <DashboardProfile />
      </div>
      <AccountControls signedInOnly />
      <section className="dashboard-section" aria-labelledby="explore-heading">
        <h2 id="explore-heading" className="section-title">Explore your workspace</h2>
        <div className="explore-grid">
          <IntelligenceSummary />
          <DashboardImpact />
        </div>
      </section>
    </>
  );
}
