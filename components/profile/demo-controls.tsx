"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ActionLink } from "@/components/page-elements";
import { useProfile } from "./profile-provider";

export function DemoEntry() {
  const router = useRouter();
  const { demo, setDemo } = useProfile();
  return <button className="text-link" type="button" onClick={() => {
    setDemo(true);
    router.push("/dashboard");
  }}>{demo ? "Return to demo" : "Try the sample demo"}</button>;
}

export function DemoBanner() {
  const { demo, setDemo } = useProfile();
  if (!demo) return null;
  return <div className="demo-banner" role="region" aria-label="Sample demo">
    <div><strong>Sample demo</strong><p>Synthetic Delhi profile · Ends on exit or reload.</p></div>
    <button type="button" className="outline-button" onClick={() => setDemo(false)}>Exit demo</button>
  </div>;
}

export function PersonalProfileOnly({ children }: { children: ReactNode }) {
  const { demo, setDemo } = useProfile();
  if (!demo) return children;
  return <div className="intel-stack">
    <p>The sample profile is read-only. You can explore planning, household guidance and trip comparisons within the demo.</p>
    <div className="intel-inline">
      <button className="outline-button" type="button" onClick={() => setDemo(false)}>Use my workspace</button>
      <ActionLink href="/dashboard">Return to sample workspace</ActionLink>
    </div>
  </div>;
}
