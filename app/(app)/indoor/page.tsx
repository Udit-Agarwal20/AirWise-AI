import type { Metadata } from "next";
import { IndoorWorkspace } from "@/components/intelligence/indoor";
import { PageHeader } from "@/components/page-elements";

export const metadata: Metadata = { title: "Indoor guidance" };

export default function IndoorPage() {
  return <>
    <PageHeader title="Indoor guidance" description="Identify sources at home and find practical actions that fit your household." />
    <IndoorWorkspace />
  </>;
}
