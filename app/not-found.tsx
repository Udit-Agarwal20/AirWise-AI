import { Brand } from "@/components/brand";
import { ActionLink, PageHeader } from "@/components/page-elements";

export default function NotFound() {
  return (
    <div className="public-shell">
      <header className="public-header"><Brand /></header>
      <main id="main-content" tabIndex={-1} className="public-main">
        <PageHeader title="Page not found" description="Return to the dashboard to explore the workspace." />
        <ActionLink href="/dashboard" primary>Open dashboard</ActionLink>
      </main>
    </div>
  );
}
