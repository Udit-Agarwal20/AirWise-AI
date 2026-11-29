import Link from "next/link";
import { Activity, ArrowDown, CalendarDays, ChartNoAxesColumnIncreasing, House, MessageCircle, MoveUpRight, Route } from "lucide-react";
import { DemoEntry } from "@/components/profile/demo-controls";
import { ActionLink } from "@/components/page-elements";
import { AtmosphericFlow } from "@/components/design-system/atmospheric-flow";
import { Workflow } from "@/components/design-system/workflow";

const capabilities = [
  { title: "Read local air conditions", copy: "Regional modeled AQI, particulate forecasts and clearly labeled source and validity times.", href: "/dashboard", icon: Activity },
  { title: "Plan around commitments", copy: "A daily timeline that uses your routine and keeps fixed activities intact.", href: "/plan", icon: CalendarDays },
  { title: "Make practical changes at home", copy: "Guidance based on cooking, ventilation and the equipment you report.", href: "/indoor", icon: House },
  { title: "Explore travel options", copy: "Compare alternatives against access, cost, convenience and personal exposure considerations.", href: "/alternatives", icon: Route },
  { title: "Compare potential impact", copy: "See the estimated difference, underlying assumptions and historical CO₂ factors side by side.", href: "/impact", icon: ChartNoAxesColumnIncreasing },
  { title: "Ask for the evidence", copy: "A rule-based Assistant that explains approved environmental data and decisions.", href: "/assistant", icon: MessageCircle },
] as const;

export default function LandingPage() {
  return (
    <>
      <section className="landing-hero atmospheric-hero" aria-labelledby="landing-title">
        <div className="air-art" aria-hidden="true" />
        <div className="landing-instrument"><AtmosphericFlow /><span className="instrument-caption">Decorative atmospheric contours</span></div>
        <div className="landing-copy">
          <p className="hero-kicker"><Activity size={15} aria-hidden="true" /> Atmospheric intelligence</p>
          <h1 id="landing-title">The air changes.<br /><em>Your day can adapt.</em></h1>
          <p className="hero-description">Turn regional air-quality forecasts into practical choices for your routine, home and commute.</p>
          <div className="landing-actions">
            <ActionLink href="/dashboard" primary>Explore your air</ActionLink>
            <DemoEntry />
          </div>
          <div className="landing-setup"><ActionLink href="/onboarding">Start profile setup</ActionLink><ActionLink href="/auth/sign-in">Sign in</ActionLink></div>
        </div>
        <a className="hero-down" href="#workflow" aria-label="Explore how AirWise works"><ArrowDown size={18} aria-hidden="true" /></a>
      </section>
      <section id="workflow" className="landing-section" aria-labelledby="workflow-heading">
        <header><h2 id="workflow-heading">From air conditions to daily choices</h2></header>
        <Workflow />
      </section>
      <section id="capabilities" className="landing-section" aria-labelledby="capabilities-heading">
        <header><h2 id="capabilities-heading">Explore your workspace</h2></header>
        <div className="capability-grid">{capabilities.map(({ title, copy, href, icon: Icon }) => (
          <Link href={href} key={href} className="capability">
            <Icon size={25} aria-hidden="true" /><div><h3>{title}</h3><p>{copy}</p></div><MoveUpRight size={18} aria-hidden="true" />
          </Link>
        ))}</div>
      </section>
      <footer className="landing-footer">
        <p>Outdoor estimates are regional models from Open-Meteo and CAMS, produced by ECMWF. Indoor air remains unmeasured. Impact scenarios are hypothetical.</p>
        <nav aria-label="Sources"><a href="https://open-meteo.com/en/docs/air-quality-api">Data and attribution</a><a href="https://github.com/Udit-Agarwal20/AirWise-AI">Project repository</a></nav>
      </footer>
    </>
  );
}
