import { DetailList } from "@/components/page-elements";
import { profileSections } from "@/lib/profile/presentation";
import { activityDescription } from "@/lib/profile/routine";
import type { RoutineActivity, UserProfile } from "@/lib/profile/model";

export function SavedRoutine({ items, withConstraints = true }: { items: RoutineActivity[]; withConstraints?: boolean }) {
  if (!items.length) return <p className="routine-empty">No activities saved.</p>;
  return (
    <ul className="routine-list" aria-label="Saved activities">
      {items.map((activity) => (
        <li key={activity.id}>
          <div>
            <strong>{activity.label}</strong>
            <p>{activityDescription(activity)}</p>
            {withConstraints && activity.constraint && <p>{activity.constraint}</p>}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function ProfileSummary({ profile, onEdit }: { profile: UserProfile; onEdit: (step: number) => void }) {
  const details = profileSections(profile);
  return (
    <div className="review-grid">
      {[
        { title: "Location", items: details.location, step: 0 },
        { title: "Lifestyle", items: details.lifestyle, step: 1 },
        { title: "Daily routine", step: 2 },
        { title: "Transportation", items: details.transport, step: 3 },
        { title: "Household and budget", items: details.household, step: 4 },
      ].map(({ title, items, step }) => (
        <section className="review-section" key={title}>
          <div className="review-heading">
            <h3>{title}</h3>
            <button type="button" className="quiet-button" aria-label={`Edit ${title.toLowerCase()}`} onClick={() => onEdit(step)}>Edit</button>
          </div>
          {items ? <DetailList items={items} /> : <SavedRoutine items={profile.routine} />}
        </section>
      ))}
    </div>
  );
}
