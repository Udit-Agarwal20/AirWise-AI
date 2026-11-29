"use client";

import Link from "next/link";
import { Wind } from "lucide-react";
import { useProfile } from "@/components/profile/profile-provider";

export function Brand() {
  const { guardNavigation } = useProfile();
  return (
    <Link href="/" className="brand" aria-label="AirWise AI landing page"
      onNavigate={(event) => { if (!guardNavigation()) event.preventDefault(); }}>
      <span className="brand-mark"><Wind size={24} aria-hidden="true" /></span>
      <span>AirWise <span className="brand-ai">AI</span></span>
    </Link>
  );
}
