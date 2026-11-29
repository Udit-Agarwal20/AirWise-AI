"use client";

import { useEffect, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { createId } from "@/lib/profile/id";
import {
  categoryOptions, dayOptions, maxActivities, numericInput, routineActivitySchema,
  scheduleOptions, settingOptions, type RoutineActivity,
} from "@/lib/profile/model";
import { activityDescription, routineOverlaps } from "@/lib/profile/routine";
import { CheckChoices, fieldErrors, SelectField, TextField, type FieldErrors } from "./fields";

type ActivityDraft = Omit<RoutineActivity, "duration"> & { duration: string };

const newActivity = (): ActivityDraft => ({
  id: createId(), label: "", category: "other", start: "", duration: "", days: [], setting: "indoor", schedule: "fixed",
});

const suggestions = [
  { label: "Study time", category: "school", start: "09:00", duration: "60", days: ["mon", "wed"], setting: "indoor", schedule: "fixed" },
  { label: "Evening walk", category: "walking", start: "18:00", duration: "30", days: ["tue", "thu"], setting: "outdoor", schedule: "flexible" },
  { label: "Cook dinner", category: "cooking", start: "19:00", duration: "45", days: ["mon", "wed", "fri"], setting: "indoor", schedule: "flexible" },
] as const;

export function RoutineEditor({ value, onChange, onPendingChange }: {
  value: RoutineActivity[];
  onChange: (value: RoutineActivity[]) => void;
  onPendingChange: (pending: boolean) => void;
}) {
  const [editing, setEditing] = useState<ActivityDraft | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState("");
  const editor = useRef<HTMLDivElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const editingId = editing?.id;

  useEffect(() => {
    if (editingId) editor.current?.querySelector("input")?.focus();
  }, [editingId]);

  function start(activity: ActivityDraft) {
    setEditing(activity);
    setErrors({});
    setMessage("");
    onPendingChange(true);
  }

  function closeEditor() {
    setEditing(null);
    setErrors({});
    onPendingChange(false);
    requestAnimationFrame(() => addButton.current?.focus());
  }

  function saveActivity() {
    if (!editing) return;
    const result = routineActivitySchema.safeParse({ ...editing, duration: numericInput(editing.duration) });
    if (!result.success) {
      setErrors(fieldErrors(result.error.issues));
      setMessage("Check the highlighted activity fields.");
      requestAnimationFrame(() => {
        const field = editor.current?.querySelector<HTMLElement>("input[aria-invalid=true], fieldset[aria-invalid=true] input");
        field?.focus();
      });
      return;
    }
    const item = result.data;
    const exists = value.some(({ id }) => id === item.id);
    onChange(exists ? value.map((old) => old.id === item.id ? item : old) : [...value, item]);
    closeEditor();
    setMessage(exists ? "Activity updated in this draft." : "Activity added to this draft.");
  }

  const overlaps = routineOverlaps(value);
  return (
    <div className="profile-stack">
      {value.length > 0 ? (
        <ul className="routine-list" aria-label="Routine activities">
          {value.map((activity) => (
            <li key={activity.id}>
              <div><strong>{activity.label}</strong><p>{activityDescription(activity)}</p></div>
              <div className="routine-actions">
                <button type="button" className="quiet-button" disabled={!!editing} aria-label={`Edit ${activity.label}`}
                  onClick={() => start({ ...activity, duration: activity.duration.toString() })}>Edit</button>
                <button type="button" className="quiet-button danger-text" disabled={!!editing} aria-label={`Remove ${activity.label}`}
                  onClick={() => {
                    onChange(value.filter(({ id }) => id !== activity.id));
                    addButton.current?.focus();
                    setMessage("Activity removed from this draft.");
                  }}>Remove</button>
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="routine-empty">No activities added. You can continue with an empty routine.</p>}
      {overlaps.length > 0 && <p className="profile-notice" role="status">
        Overlapping activities: {overlaps.slice(0, 3).map(([left, right]) => `${left.label} and ${right.label}`).join("; ")}
        {overlaps.length > 3 ? `; and ${overlaps.length - 3} more` : ""}. You can keep overlapping slots or edit their times.
      </p>}
      {editing && (
        <div className="activity-editor profile-stack" ref={editor}>
          <h3>{value.some(({ id }) => id === editing.id) ? "Edit activity" : "New activity"}</h3>
          <div className="profile-fields-grid">
            <TextField label="Activity label" value={editing.label} maxLength={60} required error={errors.label}
              placeholder="e.g. Walk after dinner" onChange={({ target }) => setEditing({ ...editing, label: target.value })} />
            <SelectField label="Activity category" options={categoryOptions} value={editing.category} optional={false}
              onChange={(category) => category && setEditing({ ...editing, category })} />
            <TextField label="Local start time" type="time" value={editing.start} required error={errors.start}
              onChange={({ target }) => setEditing({ ...editing, start: target.value })} />
            <TextField label="Duration (minutes)" inputMode="numeric" value={editing.duration} maxLength={6} required error={errors.duration}
              onChange={({ target }) => setEditing({ ...editing, duration: target.value })} />
            <SelectField label="Activity setting" options={settingOptions} value={editing.setting} optional={false}
              onChange={(setting) => setting && setEditing({ ...editing, setting })} />
            <SelectField label="Schedule flexibility" options={scheduleOptions} value={editing.schedule} optional={false}
              onChange={(schedule) => schedule && setEditing({ ...editing, schedule })} />
          </div>
          <CheckChoices legend="Days of the week" options={dayOptions} selected={editing.days} short error={errors.days}
            onChange={(days) => setEditing({ ...editing, days })} />
          <TextField label="Schedule constraint (optional)" value={editing.constraint ?? ""} maxLength={160}
            hint="Keep it general. Leave out names, addresses and medical details." error={errors.constraint}
            onChange={({ target }) => setEditing({ ...editing, constraint: target.value || undefined })} />
          <div className="profile-actions">
            <button type="button" className="button-link" onClick={saveActivity}>Save activity</button>
            <button type="button" className="quiet-button" onClick={closeEditor}>Cancel activity</button>
          </div>
        </div>
      )}
      <button className="outline-button" ref={addButton} type="button" disabled={!!editing || value.length >= maxActivities}
        onClick={() => start(newActivity())}><Plus size={16} aria-hidden="true" />Add activity</button>
      {value.length >= maxActivities && <p className="field-hint">The routine can hold up to {maxActivities} activities.</p>}
      {value.length === 0 && !editing && (
        <div className="profile-stack suggestion-block">
          <p>Start with an editable example</p>
          <div className="profile-actions">{suggestions.map((suggestion) => (
            <button type="button" className="quiet-button" key={suggestion.label}
              onClick={() => start({ ...suggestion, id: createId(), days: [...suggestion.days] })}>{suggestion.label}</button>
          ))}</div>
        </div>
      )}
      <p className="sr-only" role="status">{message}</p>
    </div>
  );
}
