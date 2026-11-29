import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, type LucideIcon } from "lucide-react";
import { PageEntry } from "@/components/design-system/motion";
import { Card } from "@/components/ui/card";

export function PageHeader({ title, description }: {
  title: string;
  description: string;
}) {
  return (
    <PageEntry>
      <h1>{title}</h1>
      <p className="page-description">{description}</p>
    </PageEntry>
  );
}

export function Panel({ title, description, icon: Icon, children }: {
  title: string;
  description?: string;
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <Card className="panel">
      <div className="panel-heading">
        <span className="icon-tile"><Icon size={19} aria-hidden="true" /></span>
        <div>
          <h2>{title}</h2>
          {description && <p>{description}</p>}
        </div>
      </div>
      {children}
    </Card>
  );
}

export function Status({ children, tone = "neutral" }: {
  children: ReactNode;
  tone?: "neutral" | "warning";
}) {
  return <span className="status" data-tone={tone}><span aria-hidden="true" />{children}</span>;
}

export function EmptyState({ icon: Icon, title, description }: {
  icon: LucideIcon;
  title: string;
  description: string;
}) {
  return (
    <div className="empty-state">
      <Icon size={22} aria-hidden="true" />
      <strong>{title}</strong>
      <p>{description}</p>
    </div>
  );
}

export function ActionLink({ href, children, primary = false }: {
  href: string;
  children: ReactNode;
  primary?: boolean;
}) {
  return (
    <Link className={primary ? "button-link" : "text-link"} href={href}>
      {children}<ArrowRight size={16} aria-hidden="true" />
    </Link>
  );
}

export function DetailList({ items }: { items: { label: string; value: string }[] }) {
  return (
    <dl className="detail-list">
      {items.map(({ label, value }) => (
        <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
      ))}
    </dl>
  );
}
