import type { Metadata } from "next";
import { PageHeader } from "@/components/page-elements";
import { AccountControls } from "@/components/account/account-controls";
import { PersonalProfileOnly } from "@/components/profile/demo-controls";
import { Settings } from "@/components/profile/settings";

export const metadata: Metadata = { title: "Settings & profile" };

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings & profile" description="Manage your city, routine, preferences and profile storage." />
      <PersonalProfileOnly><AccountControls /><Settings /></PersonalProfileOnly>
    </>
  );
}
