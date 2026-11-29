import type { Metadata } from "next";
import { PersonalProfileOnly } from "@/components/profile/demo-controls";
import { Onboarding } from "@/components/profile/onboarding";

export const metadata: Metadata = { title: "Workspace setup" };

export default function OnboardingPage() {
  return <PersonalProfileOnly><Onboarding /></PersonalProfileOnly>;
}
