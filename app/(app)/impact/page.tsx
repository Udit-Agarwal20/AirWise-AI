import type { Metadata } from "next";
import { ImpactWorkspace } from "@/components/impact/workspace";
import { PageHeader } from "@/components/page-elements";

export const metadata: Metadata = { title: "Impact comparison" };

export default function ImpactPage() {
  return <>
    <PageHeader title="Impact comparison" description="Compare a usual trip with a what-if scenario. Explore outdoor concentration and time separately." />
    <ImpactWorkspace />
  </>;
}
