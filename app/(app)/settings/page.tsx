import type { Metadata } from "next";
import { SunMoon } from "lucide-react";
import { ThemeToggle } from "@/components/design-system/theme";
import { PageHeader, Panel } from "@/components/page-elements";
import { AccountControls } from "@/components/account/account-controls";
import { PersonalProfileOnly } from "@/components/profile/demo-controls";
import { Settings } from "@/components/profile/settings";

export const metadata: Metadata = { title: "Settings & profile" };

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings & profile" description="Manage your city, routine, preferences and profile storage." />
      <section className="settings-appearance"><Panel title="Appearance" icon={SunMoon}><ThemeToggle inline /></Panel></section>
      <PersonalProfileOnly><AccountControls /><Settings /></PersonalProfileOnly>
    </>
  );
}
