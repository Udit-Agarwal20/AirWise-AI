"use client";

import { useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  CalendarDays, ChartNoAxesColumnIncreasing, House, LayoutDashboard, MapPin,
  MessageCircle, Route, UserRound,
} from "lucide-react";
import { DemoBanner } from "@/components/profile/demo-controls";
import { Brand } from "@/components/brand";
import { useAirLocation } from "@/components/dashboard/air-location";
import { useProfile } from "@/components/profile/profile-provider";

const destinations = [
  { href: "/dashboard", label: "Dashboard", mobile: "Home", icon: LayoutDashboard },
  { href: "/plan", label: "Daily plan", mobile: "Plan", icon: CalendarDays },
  { href: "/indoor", label: "Indoor guidance", mobile: "Indoor", icon: House },
  { href: "/alternatives", label: "Sustainable choices", icon: Route },
  { href: "/impact", label: "Impact comparison", mobile: "Impact", icon: ChartNoAxesColumnIncreasing },
  { href: "/assistant", label: "Assistant", icon: MessageCircle },
  { href: "/settings", label: "Settings & profile", mobile: "Profile", icon: UserRound },
];

type Destination = (typeof destinations)[number];

function NavLink({ destination, active, mobile }: {
  destination: Destination;
  active: boolean;
  mobile?: boolean;
}) {
  const { href, label, icon: Icon } = destination;
  const { guardNavigation } = useProfile();
  return (
    <Link href={href} className="nav-link" aria-current={active ? "page" : undefined}
      onNavigate={(event) => { if (!active && !guardNavigation()) event.preventDefault(); }}>
      <Icon aria-hidden="true" size={19} />
      <span>{mobile ? destination.mobile : label}</span>
    </Link>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { profile, state, account, demo, guardNavigation } = useProfile();
  const { city } = useAirLocation();
  const bottomNav = useRef<HTMLElement>(null);
  const current = destinations.find((item) => item.href === pathname);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Brand />
        <nav className="sidebar-nav" aria-label="Primary">
          <p className="eyebrow nav-heading">Workspace</p>
          {destinations.map((destination) => (
            <NavLink key={destination.href} destination={destination} active={pathname === destination.href} />
          ))}
        </nav>
        <div className="sidebar-footer">
          <span className="guest-icon"><UserRound size={17} aria-hidden="true" /></span>
          <span><strong>{account.status === "signed-in" ? "Account workspace" : "AirWise workspace"}</strong>
          <small>{demo ? "Sample demo" : account.status === "signed-in" ? "Cloud profile mode" : profile ? "Profile saved locally" : "Guest preview"}</small></span>
        </div>
      </aside>
      <div className="app-body">
        <header className="topbar">
          <div className="topbar-inner">
            <div className="mobile-brand"><Brand /></div>
            <span className="current-page">{current?.label ?? "Workspace"}</span>
            <div className="topbar-controls">
              <span className="location-label"><MapPin size={15} aria-hidden="true" />{city?.name ?? (state.status === "loading" ? "Loading location…" : "No city selected")}</span>
              <Link className="mobile-assistant" href="/assistant" aria-label="Assistant"
                aria-current={pathname === "/assistant" ? "page" : undefined}
                onNavigate={(event) => { if (pathname !== "/assistant" && !guardNavigation()) event.preventDefault(); }}>
                <MessageCircle size={20} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </header>
        <main id="main-content" tabIndex={-1} className="page-container" onFocusCapture={({ target }) => {
          if (target.tabIndex < 0) return;
          requestAnimationFrame(() => {
            const nav = bottomNav.current?.getBoundingClientRect();
            if (!nav?.height || document.activeElement !== target) return;
            const rect = target.getBoundingClientRect();
            const viewport = window.visualViewport;
            const bottom = Math.min(nav.top, viewport ? viewport.offsetTop + viewport.height : window.innerHeight);
            if (rect.bottom + 4 > bottom || rect.top < (viewport?.offsetTop ?? 0)) {
              target.scrollIntoView({ block: "center" });
            }
          });
        }}><DemoBanner />{children}</main>
      </div>
      <nav ref={bottomNav} className="bottom-nav" aria-label="Primary">
        {destinations.filter(({ mobile }) => mobile).map((destination) => (
          <NavLink key={destination.href} destination={destination} active={pathname === destination.href} mobile />
        ))}
      </nav>
    </div>
  );
}
