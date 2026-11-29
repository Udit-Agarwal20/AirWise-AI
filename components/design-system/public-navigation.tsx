"use client";

import Link from "next/link";
import { useProfile } from "@/components/profile/profile-provider";

export function PublicNavigation() {
  const { guardNavigation } = useProfile();
  return <nav aria-label="Product" className="public-nav">
    <Link href="/#workflow" onNavigate={(event) => { if (!guardNavigation()) event.preventDefault(); }}>How it works</Link>
    <Link href="/#capabilities" onNavigate={(event) => { if (!guardNavigation()) event.preventDefault(); }}>What you can do</Link>
  </nav>;
}
