import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { AccountForm } from "@/components/account/account-form";
import { credentialSchemas, type AuthScreen } from "@/lib/account/contracts";
import { supabaseConfig } from "@/lib/account/config";

export const metadata: Metadata = { title: "Account", robots: { index: false, follow: false } };

export default async function AuthPage({ params, searchParams }: {
  params: Promise<{ screen: string }>;
  searchParams: Promise<{ link?: string }>;
}) {
  const { screen } = await params;
  if (!Object.hasOwn(credentialSchemas, screen)) notFound();
  return <AccountForm screen={screen as AuthScreen} configured={!!supabaseConfig()}
    invalidLink={(await searchParams).link === "invalid"} />;
}
