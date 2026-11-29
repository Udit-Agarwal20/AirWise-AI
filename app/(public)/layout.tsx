import type { ReactNode } from "react";
import { ThemeToggle } from "@/components/design-system/theme";
import { PublicNavigation } from "@/components/design-system/public-navigation";
import { Brand } from "@/components/brand";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="public-shell">
      <header className="public-header"><Brand />
        <PublicNavigation />
        <ThemeToggle />
      </header>
      <main id="main-content" tabIndex={-1} className="public-main">{children}</main>
    </div>
  );
}
