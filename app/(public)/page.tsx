import { CalendarDays, ChartNoAxesColumnIncreasing, House } from "lucide-react";
import { DemoEntry } from "@/components/profile/demo-controls";
import { ActionLink, Panel } from "@/components/page-elements";

export default function LandingPage() {
  return (
    <>
      <section className="landing-hero" aria-labelledby="landing-title">
        <div className="air-art" aria-hidden="true" />
        <div className="landing-copy">
          <h1 id="landing-title">Make sense of the air around you.</h1>
          <p>AirWise AI brings local air quality, daily routines and lower-emission choices into one workspace for urban households.</p>
          <div className="landing-actions">
            <ActionLink href="/onboarding" primary>Start profile setup</ActionLink>
            <ActionLink href="/dashboard">Explore as a guest</ActionLink>
            <DemoEntry />
            <ActionLink href="/auth/sign-in">Sign in</ActionLink>
          </div>
        </div>
      </section>
      <div className="explore-grid">
        <Panel title="Daily routines" icon={CalendarDays}><p>Keep fixed commitments and explore adaptations for flexible activities.</p></Panel>
        <Panel title="Indoor air" icon={House}><p>Review evidence-backed actions for cooking, ventilation and filtration.</p></Panel>
        <Panel title="Trip impact" icon={ChartNoAxesColumnIncreasing}><p>Compare hypothetical travel emissions and a separate outdoor concentration-time estimate.</p></Panel>
      </div>
    </>
  );
}
