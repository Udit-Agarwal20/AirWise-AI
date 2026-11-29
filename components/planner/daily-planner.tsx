"use client";

import { CalendarDays, CloudSun, Leaf } from "lucide-react";
import { useState } from "react";
import { ActionLink, DetailList, Panel, Status } from "@/components/page-elements";
import { useAirLocation } from "@/components/dashboard/air-location";
import { useProfile } from "@/components/profile/profile-provider";
import { routineSummary } from "@/lib/profile/presentation";
import { ProfileStatus } from "@/components/profile/profile-status";
import { SavedRoutine } from "@/components/profile/profile-summary";
import { guidance, localGuidance } from "@/data/guidance/planner-guidance";
import { aqiLabels } from "@/lib/air-quality/standards";
import { localTime } from "@/lib/air-quality/freshness";
import { expandRoutine, shiftDate } from "@/lib/planner/activities";
import type { ActionStatus, DailyPlan, PlanEnvironment } from "@/lib/planner/contract";
import { assessPlanningEnvironment } from "@/lib/planner/environment";
import { setPlanStatus } from "@/lib/planner/repository";
import { categoryOptions, scheduleOptions, settingOptions } from "@/lib/profile/model";
import { InlineExplanation } from "@/components/assistant/explanations";
import { useDailyPlan } from "./plan-provider";

const environmentCopy = {
  current: "Current outdoor context", partial: "Limited environmental context",
  stale: "Stale air data · General guidance", unknown: "Air-data freshness unknown · General guidance",
  unavailable: "Air-quality planning unavailable", mismatch: "City differs from your profile",
  "unsupported-standard": "Air data could not be verified · General guidance",
  "other-date": "General guidance for the selected date",
};

function EnvironmentPanel({ environment, displayZone }: { environment: PlanEnvironment; displayZone: string }) {
  return <Panel title="Environmental context" icon={CloudSun}>
    <Status tone={environment.mode === "contextual" ? "neutral" : "warning"}>{environmentCopy[environment.reason]}</Status>
    {environment.source && <p>{environment.sourceName} · {environment.source === "modeled" ? "Modeled estimate" : "Station observation"}
      {environment.validAt && <> · <time dateTime={environment.validAt}>{localTime(environment.validAt, displayZone)}</time></>}</p>}
    {environment.aqi && <p><strong>{environment.aqi.value} {aqiLabels[environment.aqi.standard]}</strong> · {environment.aqi.category}</p>}
    {environment.mode === "general-guidance" && <p>The planner uses general guidance and your routine without describing current pollution for this plan.</p>}
    <p>{environment.source === "modeled" && !environment.issuedAt && "The provider does not report the model issuance time. "}
      AirWise does not suggest lower-pollution hours. Check nearby readings and official guidance before deciding when to change an outdoor activity.</p>
    <a className="text-link" href={localGuidance.url}>Check CPCB monitoring</a>
  </Panel>;
}

function Recommendation({ action, plan, updateAllowed }: { action: DailyPlan["actions"][number]; plan: DailyPlan; updateAllowed: boolean }) {
  const { update } = useDailyPlan();
  const entry = guidance[action.ruleId];
  const updateStatus = (value: ActionStatus) => update((latest) => setPlanStatus(latest, plan.planId, action.id, value));
  const status = action.status[0].toUpperCase() + action.status.slice(1);

  return <div className="plan-recommendation">
    <div className="plan-action-title">
      <span className="icon-tile"><Leaf size={16} aria-hidden="true" /></span>
      <h4>{entry.title}</h4>
      <Status>{status}</Status>
    </div>
    <p>{entry.condition}</p>
    <details>
      <summary>Why this recommendation</summary>
      <dl className="plan-explanation">
        <div><dt>Why it fits</dt><dd>{entry.rationale}</dd></div>
        <div><dt>Potential benefit</dt><dd>{entry.benefit}</dd></div>
        <div><dt>Cost</dt><dd>{action.ruleId === "trip-option" ? "Check fare and affordability" : "Free with existing access"}</dd></div>
        <div><dt>Limits</dt><dd>{entry.limitation}</dd></div>
        <div><dt>Evidence</dt><dd>{entry.source ? <a href={entry.source.url}>{entry.source.organization}</a> : "AirWise feasibility rule"}</dd></div>
      </dl>
    </details>
    {updateAllowed && <div className="plan-buttons" aria-label={`Controls for ${entry.title}`}>
      {action.status === "suggested" && <>
        <button type="button" className="outline-button" onClick={() => updateStatus("accepted")}>Accept suggestion</button>
        <button type="button" className="outline-button" onClick={() => updateStatus("skipped")}>Skip suggestion</button>
      </>}
      {action.status === "accepted" && <button type="button" className="outline-button" onClick={() => updateStatus("completed")}>Mark completed</button>}
      {action.status !== "suggested" && <button type="button" className="outline-button" onClick={() => updateStatus("suggested")}>Undo {status.toLowerCase()}</button>}
    </div>}
    <InlineExplanation topic="plan" label="Explain this action" selection={{ plan, review: !updateAllowed, actionId: action.id }} />
    <span className="sr-only" role="status">{entry.title}: {status}</span>
  </div>;
}

function Timeline({ plan, updateAllowed }: { plan: DailyPlan; updateAllowed: boolean }) {
  if (!plan.activities.length) return <p>No activities are scheduled for this date. <ActionLink href="/settings#routine">Edit saved routine</ActionLink></p>;
  return <ol className="plan-timeline" aria-label="Daily activity timeline">
    {plan.activities.map((item) => {
      const action = plan.actions.find(({ occurrenceId }) => occurrenceId === item.occurrenceId);
      const { original } = item;
      return <li key={item.occurrenceId}>
        <div className="plan-time"><time dateTime={original.start}>{original.start}</time>
          {item.startDate !== plan.localDate && <small>Previous day</small>}</div>
        <article className="plan-activity" data-schedule={item.original.schedule}>
          <header><h3>{original.label}</h3><Status>{scheduleOptions[original.schedule]}</Status></header>
          <p>{original.duration} min · {settingOptions[original.setting]} · {categoryOptions[original.category]}
            {item.phase === "elapsed" ? " · Elapsed" : item.phase === "in-progress" ? " · In progress" : ""}</p>
          {item.overlaps && <p className="plan-inline-warning">Overlaps another saved activity. Both are preserved.</p>}
          {original.constraint && <p>Saved constraint: {original.constraint}</p>}
          {original.schedule === "fixed" && <p className="plan-preserved">Original commitment preserved</p>}
          {action && <Recommendation action={action} plan={plan} updateAllowed={updateAllowed} />}
          {(original.category === "cooking" || original.category === "commute" || original.category === "errands" || original.category === "shopping") &&
            <div className="plan-related"><ActionLink href={original.category === "cooking" ? "/indoor" : "/alternatives"}>{
              original.category === "cooking" ? "Review household guidance" : "Compare routine alternatives"}</ActionLink>
              {original.category === "commute" && <ActionLink href="/impact">Explore commute impact</ActionLink>}</div>}
        </article>
      </li>;
    })}
  </ol>;
}

function PlanFeedback() {
  const { error, storageError, busy, cancel, clear, history } = useDailyPlan();
  const [confirm, setConfirm] = useState(false);
  return <>
    {busy && <div className="plan-buttons">
      <p role="status">Generating your plan…</p>
      <button type="button" className="outline-button" onClick={cancel}>Cancel generation</button>
    </div>}
    {error && <p className="plan-inline-warning" role="alert">{error}</p>}
    {storageError && <p className="plan-inline-warning" role="alert">{storageError}</p>}
    {(storageError || history.length > 0) && <div className="plan-reset">
      <button type="button" className="outline-button" onClick={() => setConfirm(!confirm)} aria-expanded={confirm}>Clear saved plans</button>
      {confirm && <div role="group" aria-label="Confirm plan deletion" className="plan-buttons">
        <p>Erase this workspace’s saved plan history?</p>
        <button className="outline-button" type="button" onClick={() => { clear(); setConfirm(false); }}>Confirm plan deletion</button>
        <button className="outline-button" type="button" onClick={() => setConfirm(false)}>Keep plans</button>
      </div>}
    </div>}
  </>;
}

export function DailyPlanner() {
  const { profile, account, demo } = useProfile();
  const { city, air, select } = useAirLocation();
  const { today, now, history, busy, mismatch, generate, invalidation } = useDailyPlan();
  const [selectedDate, setSelectedDate] = useState("");
  const date = selectedDate || today;
  const plan = history.find(({ localDate }) => localDate === date)
    ?? (!selectedDate && history.length ? history[0] : undefined);
  const review = plan ? invalidation(plan) : [];
  const olderTracked = plan ? [...new Map(history.filter((item) => item.planId !== plan.planId
    && item.localDate === plan.localDate && item.cityId === plan.cityId)
    .flatMap((item) => item.actions.filter((action) => action.status !== "suggested"
      && !plan.actions.some((current) => current.id === action.id && current.status === action.status))
      .map((action) => [action.id, action] as const)).reverse()).values()] : [];
  const environment = city ? assessPlanningEnvironment(air.state.status === "ready" ? air.state.context : null, city.id, now, date === today) : null;
  const cloud = account.status === "signed-in";

  return <div className="planner">
    <Panel title="Build your daily plan" icon={CalendarDays}>
      <ProfileStatus />
      {profile ? <>
        <div className="plan-form">
          <p><strong>{city?.name}</strong> · {profile.timeZone}</p>
          <label>Planning date <input type="date" min={today ? shiftDate(today, -31) : undefined}
            max={today ? shiftDate(today, 31) : undefined} value={date} disabled={!today || busy}
            onChange={(event) => setSelectedDate(event.currentTarget.value)} /></label>
          <button className="button-link" type="button" disabled={!date || busy || mismatch || !profile.routine.length || (demo && air.state.status === "loading")}
            onClick={() => void generate(date)}>{plan?.localDate === date ? "Regenerate plan" : "Generate plan"}</button>
        </div>
        <p className="plan-note">{demo ? "The sample routine and its plan stay in this tab." : cloud
          ? "AirWise uses your saved account profile to generate this plan. Actions stay in this tab during this session."
          : "Generation sends the needed routine and preferences to AirWise temporarily. Saved plans and action states stay in this browser."}</p>
        {mismatch && <div className="plan-inline-warning" role="status">
          <p>The preview city differs from your saved city. Choose your saved city or update the profile before generating.</p>
          <div className="plan-buttons">
            <button type="button" className="outline-button" onClick={() => select(undefined)}>Use saved city</button>
            <ActionLink href="/settings#location">Update profile city</ActionLink>
          </div>
        </div>}
      </> : <ActionLink href="/onboarding" primary>Start profile setup</ActionLink>}
      <PlanFeedback />
    </Panel>
    <aside className="planner-context" aria-label="Planning context" hidden={!environment}>
      {environment && (air.state.status === "loading" ? <p role="status">Checking air-quality context…</p>
        : <EnvironmentPanel environment={environment} displayZone={city!.timeZone} />)}
    </aside>
    {profile && !profile.routine.length && <Panel title="Start with your routine" icon={CalendarDays}>
      <p>Add a fixed commitment or a flexible activity to build a timeline. For general outdoor decisions, start with nearby observations and advisories.</p>
      <ActionLink href="/settings#routine">Add routine activities</ActionLink>
    </Panel>}
    {profile && !!profile.routine.length && !plan && <Panel title="Your saved routine" icon={CalendarDays}>
      <SavedRoutine items={profile.routine} />
      <ActionLink href="/settings#routine">Edit saved routine</ActionLink>
    </Panel>}
    {profile && plan && <Panel title="Daily timeline" description={`${plan.localDate} · ${plan.timeZone}`} icon={CalendarDays}>
      {review.length > 0 && <aside className="plan-inline-warning" role="status"><strong>Plan needs review</strong> {review.join(" ")}
        <p>Generate again to review current suggestions. Your previous actions stay in history.</p></aside>}
      <DetailList items={[
        { label: "Activities", value: String(plan.activities.length) },
        { label: "Fixed commitments preserved", value: String(plan.activities.filter(({ original }) => original.schedule === "fixed").length) },
        { label: "Suggestions", value: String(plan.actions.length) },
        { label: "Accepted or completed", value: String(plan.actions.filter(({ status }) => status === "accepted" || status === "completed").length) },
      ]} />
      {plan.activities.length > 0 && !plan.actions.length && <p>No suggestions fit the saved activities and current constraints.</p>}
      <InlineExplanation topic="plan" label="Explain my plan" selection={{ plan, review: !!review.length }} />
      <Timeline plan={plan} updateAllowed={!review.length && plan.localDate === date} />
      {!!olderTracked.length && <details><summary>Previous tracked actions</summary><ul>
        {olderTracked.map(({ id, ruleId, status }) => <li key={id}>{guidance[ruleId].title} · {status}</li>)}
      </ul></details>}
      <p className="plan-note">Tracking a suggestion keeps your saved weekly routine as entered.</p>
      <ActionLink href="/settings#routine">Edit saved routine</ActionLink>
    </Panel>}
  </div>;
}

function completedLabel(plan: DailyPlan) {
  const count = plan.actions.filter(({ status }) => status === "completed").length;
  return `${count} completed ${count === 1 ? "action" : "actions"}`;
}

export function DashboardPlan() {
  const { profile, demo } = useProfile();
  const { air } = useAirLocation();
  const { history, today, now, busy, mismatch, generate, invalidation } = useDailyPlan();
  const plan = history.find(({ localDate }) => localDate === today);
  const review = plan ? invalidation(plan) : [];
  const totals = routineSummary(profile?.routine ?? []);
  const upcoming = profile && today ? expandRoutine(profile.routine, today, profile.timeZone, now).filter(({ phase }) => phase === "upcoming").slice(0, 3) : [];
  return <Panel title="Today’s plan" icon={CalendarDays}>
    {!profile && <p>Save a city and routine to generate a personalized plan.</p>}
    {profile && !profile.routine.length && <><p>Add an activity to build your first timeline.</p><ActionLink href="/settings#routine">Add routine activities</ActionLink></>}
    {profile && !!profile.routine.length && <>
      {!plan && <DetailList items={[{ label: "Fixed activities", value: String(totals.fixed) },
        { label: "Flexible activities", value: String(totals.flexible) }]} />}
      <p>{review.length ? "Plan needs review. " + review.join(" ") : plan ? completedLabel(plan)
        : history.length ? "Generate a new plan for today. Your prior plan remains in the Daily Plan view." : "No plan generated for today."}</p>
      {plan && !review.length && <p>{environmentCopy[plan.environment.reason]}</p>}
      {upcoming.length > 0 && <ul className="plan-preview">{upcoming.map(({ original, occurrenceId }) => <li key={occurrenceId}>{original.start} · {original.label}</li>)}</ul>}
      {plan && !review.length && plan.actions.filter(({ status }) => status === "suggested" || status === "accepted").slice(0, 2)
        .map(({ id, ruleId }) => <p key={id}>{guidance[ruleId].title}</p>)}
      {!plan && !mismatch && <button type="button" className="button-link" disabled={!today || busy || (demo && air.state.status === "loading")} onClick={() => void generate(today)}>Generate today’s plan</button>}
      <PlanFeedback />
    </>}
    {profile && <ActionLink href="/plan">View daily plan</ActionLink>}
  </Panel>;
}
