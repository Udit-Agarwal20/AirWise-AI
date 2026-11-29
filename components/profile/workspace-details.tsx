"use client";

import { UserRound } from "lucide-react";
import { ActionLink, DetailList, Panel, Status } from "@/components/page-elements";
import { lifestyleOptions, travels } from "@/lib/profile/model";
import { transportDetails, unspecified } from "@/lib/profile/presentation";
import { useProfile } from "./profile-provider";
import { ProfileStatus } from "./profile-status";

export function ProfileCity() {
  const { city, state } = useProfile();
  return city?.name ?? (state.status === "loading" ? "Loading location…" : "No city selected");
}

export function DashboardProfile() {
  const { profile, state, account, demo } = useProfile();
  const cloud = account.status === "signed-in";
  return (
    <section className="dashboard-profile">
      <Panel title="Your profile" icon={UserRound}>
        <ProfileStatus />
        {state.status === "ready" && (
          profile ? (
            <>
              <Status>{demo ? "Synthetic profile" : "Setup complete"}</Status>
              <p>{profile.lifestyle.role ? lifestyleOptions[profile.lifestyle.role] : "Typical day not specified"} · {profile.timeZone}</p>
              {!profile.lifestyle.role && <p>Add your lifestyle preferences to give future plans more context.</p>}
              {!profile.routine.length && <p>Add activities you want AirWise to work around.</p>}
              {!demo && <ActionLink href="/settings">Manage your profile</ActionLink>}
            </>
          ) : (
            <>
              <Status>{cloud ? "Account profile pending" : "Guest preview"}</Status>
              <p>{cloud ? "Set your city to create a profile for your account."
                : "Set your city to create a local profile. You can add your routine now or return to it later."}</p>
              <ActionLink href="/onboarding" primary>Start profile setup</ActionLink>
            </>
          )
        )}
      </Panel>
    </section>
  );
}

export function ImpactInputs() {
  const { profile, state } = useProfile();
  if (state.status !== "ready") return <ProfileStatus />;
  const transport = profile?.transport;
  return <DetailList items={[
    { label: "Baseline commute", value: transportDetails(profile)[0].value },
    { label: "One-way baseline distance", value: travels(transport?.mode) && transport?.distanceKm !== undefined ? `${transport.distanceKm} km` : unspecified },
    { label: "Alternative trip", value: unspecified },
    { label: "Occupancy", value: unspecified },
    { label: "Factor source and version", value: "Unavailable" },
  ]} />;
}
