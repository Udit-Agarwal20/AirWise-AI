import type { Metadata } from "next";
import { headers } from "next/headers";
import { AssistantWorkspace } from "@/components/assistant/workspace";
import { PageHeader } from "@/components/page-elements";
import { getDemoConfig } from "@/lib/ai/config";

export const metadata: Metadata = { title: "Assistant" };

export default async function AssistantPage() {
  const authority = await headers();
  const local = /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/.test(authority.get("host") ?? "");
  return <>
    <PageHeader title="Assistant" description="Understand your air-quality data, daily choices and the evidence behind them." />
    <AssistantWorkspace demoAvailable={local && !!getDemoConfig(process.env)} />
  </>;
}
