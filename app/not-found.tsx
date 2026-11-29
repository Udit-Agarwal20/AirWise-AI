import { Brand } from "@/components/brand";
import { ActionLink } from "@/components/page-elements";

export default function NotFound() {
  return (
    <div className="public-shell">
      <header className="public-header"><Brand /></header>
      <main id="main-content" tabIndex={-1} className="public-main">
        <header className="page-header">
          <h1>Page not found</h1>
          <p className="page-description">Return to the dashboard to explore the workspace.</p>
        </header>
        <ActionLink href="/dashboard" primary>Open dashboard</ActionLink>
      </main>
    </div>
  );
}
