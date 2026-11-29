"use client";

import { Activity, CalendarDays, ChartNoAxesColumnIncreasing, House, Route, MoveUpRight } from "lucide-react";
import { useState } from "react";
import Link from "next/link";

const modes = [
  { label: "Outdoor air", icon: Activity, href: "/dashboard", title: "Read the atmosphere", note: "Explore regional US AQI, pollutant concentrations and time-stamped forecasts for a supported city." },
  { label: "Daily plan", icon: CalendarDays, href: "/plan", title: "Work around your day", note: "Save a routine and explore practical adaptations while keeping fixed commitments in place." },
  { label: "Indoor choices", icon: House, href: "/indoor", title: "Start with your home", note: "Review evidence-backed actions for cooking, ventilation and filtration based on what you report." },
  { label: "Travel options", icon: Route, href: "/alternatives", title: "Compare ways to travel", note: "Identify which options fit your budget, access and current plans, with uncertainty shown upfront." },
  { label: "Impact", icon: ChartNoAxesColumnIncreasing, href: "/impact", title: "Understand the difference", note: "Compare hypothetical emissions using cited factors and inspect the assumptions behind the result." },
] as const;

export function Workflow() {
  const [active, setActive] = useState(0);
  const step = modes[active];
  return (
    <div className="workflow">
      <div className="workflow-rail">
        <svg viewBox="0 0 800 54" preserveAspectRatio="none" aria-hidden="true">
          <path d="M 75 25 C 177 25 145 44 235 44 S 330 25 400 25 S 500 10 560 10 S 650 25 725 25" />
          <path key={active} className="workflow-signal" pathLength="100" d="M 75 25 C 177 25 145 44 235 44 S 330 25 400 25 S 500 10 560 10 S 650 25 725 25" />
        </svg>
        <div className="workflow-nodes" role="group" aria-label="Explore the workflow">
          {modes.map(({label, icon: Icon}, index) => <button key={label} type="button" aria-pressed={active===index}
            aria-controls="workflow-detail" onClick={() => setActive(index)}><span><Icon size={21} aria-hidden="true" /></span>{label}</button>)}
        </div>
      </div>
      <div id="workflow-detail" className="workflow-detail" key={step.label}>
        <div><h3>{step.title}</h3><p>{step.note}</p></div>
        <Link href={step.href}>Open {step.label} <MoveUpRight size={16} aria-hidden="true" /></Link>
      </div>
    </div>
  );
}
