import type { Metadata } from "next";
import { AlternativesWorkspace } from "@/components/intelligence/alternatives";
import { PageHeader } from "@/components/page-elements";

export const metadata: Metadata = { title: "Sustainable choices" };

export default function AlternativesPage() {
  return <>
    <PageHeader title="Sustainable choices" description="Compare practical options for travel and household routines around your budget, commitments and access." />
    <AlternativesWorkspace />
  </>;
}
