import type { Metadata } from "next";
import { AccountForm } from "@/components/account/account-form";
import { supabaseConfig } from "@/lib/account/config";

export const metadata: Metadata = { title: "Confirm email action", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default function AuthCallback() {
  return <AccountForm screen="confirm" configured={!!supabaseConfig()} />;
}
