import type { ReactNode } from "react";
import { Brand } from "@/components/brand";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="public-shell">
      <header className="public-header"><Brand /></header>
      <main id="main-content" tabIndex={-1} className="public-main">{children}</main>
    </div>
  );
}
