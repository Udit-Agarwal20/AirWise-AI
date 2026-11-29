"use client";

import { useId, useState } from "react";
import { MapPin, Search } from "lucide-react";
import { cities, findCity, type CityId } from "@/data/cities";
import {
  availabilityOptions, budgetOptions, categoryOptions, cookingOptions, effortOptions, flexibilityOptions,
  housingOptions, lifestyleOptions, modeOptions, travels, ventilationOptions,
  type Household, type Lifestyle, type ProfileDraft,
} from "@/lib/profile/model";
import { CheckChoices, SelectField, TextField, type FieldErrors } from "./fields";

const cityAliases: Partial<Record<CityId, string>> = { delhi: "NCR New Delhi", bengaluru: "Bangalore", gurugram: "Gurgaon", kolkata: "Calcutta", mumbai: "Bombay", chennai: "Madras" };
export function CityFields({ draft, update, errors }: {
  draft: ProfileDraft;
  update: (patch: Partial<ProfileDraft>) => void;
  errors: FieldErrors;
}) {
  const id = useId();
  const [query, setQuery] = useState("");
  const search = query.trim().toLowerCase();
  const matches = cities.filter(({ name, region, id }) =>
    `${name} ${region} ${cityAliases[id] ?? ""}`.toLowerCase().includes(search));
  const city = findCity(draft.cityId);

  return (
    <div className="profile-stack">
      <div className="profile-field city-search">
        <label htmlFor={`${id}-search`}>Search supported cities</label>
        <div className="search-input">
          <Search size={17} aria-hidden="true" />
          <input id={`${id}-search`} type="search" autoComplete="off" placeholder="Search by city or state" value={query}
            onChange={({ target }) => setQuery(target.value)} aria-invalid={errors.cityId ? true : undefined}
            aria-describedby={`${id}-city-count${errors.cityId ? ` ${id}-city-error` : ""}`} />
        </div>
        <p className="field-hint" role="status" id={`${id}-city-count`}>
          {matches.length === 0 ? "No supported cities match this search. Try another city or state."
            : `${matches.length} of ${cities.length} supported cities in India`}
        </p>
      </div>
      {city && <p className="current-city"><MapPin size={16} aria-hidden="true" /><span>Selected <strong>{city.name}</strong></span></p>}
      {matches.length > 0 && (
        <fieldset className="city-options" aria-describedby={errors.cityId ? `${id}-city-error` : undefined}>
          <legend className="sr-only">Choose a city (required)</legend>
          {matches.map((item) => (
            <label className="city-option" key={item.id}>
              <input type="radio" name={id} required checked={draft.cityId === item.id}
                onChange={() => update({ cityId: item.id })} />
              <span><strong>{item.name}</strong><small>{item.region}</small></span>
            </label>
          ))}
        </fieldset>
      )}
      {errors.cityId && <p className="field-error" id={`${id}-city-error`}>{errors.cityId}</p>}
      {city && <TextField label="Time zone" value={draft.timeZone} maxLength={80} spellCheck={false}
        autoComplete="off" required hint={`City default is ${city.timeZone}. Routine times follow your selection.`}
        error={errors.timeZone} onChange={({ target }) => update({ timeZone: target.value })} />}
    </div>
  );
}

export function LifestyleFields({ value, onChange }: { value: Lifestyle; onChange: (value: Lifestyle) => void }) {
  return (
    <div className="profile-stack">
      <SelectField label="Typical day" options={lifestyleOptions} value={value.role} onChange={(role) => onChange({ ...value, role })} />
      <CheckChoices legend="Activities you’re interested in (optional)" options={categoryOptions} selected={value.interests}
        onChange={(interests) => onChange({ ...value, interests })} />
    </div>
  );
}

export function TransportFields({ value, onChange, errors }: {
  value: ProfileDraft["transport"];
  onChange: (value: ProfileDraft["transport"]) => void;
  errors: FieldErrors;
}) {
  return (
    <div className="profile-stack">
      <SelectField label="Usual commute mode" options={modeOptions} value={value.mode} error={errors.mode}
        onChange={(mode) => onChange({ ...value, mode })} />
      {travels(value.mode) && (
        <div className="profile-fields-grid">
          <TextField label="One-way commute distance (km)" inputMode="decimal" value={value.distanceKm} maxLength={12}
            hint="Enter the distance for one direction." error={errors.distanceKm}
            onChange={({ target }) => onChange({ ...value, distanceKm: target.value })} />
          <TextField label="Commute days per week" inputMode="numeric" value={value.daysPerWeek} maxLength={4}
            hint="Enter 0 to 7 days." error={errors.daysPerWeek}
            onChange={({ target }) => onChange({ ...value, daysPerWeek: target.value })} />
          <SelectField label="Other transport available to you?" options={availabilityOptions} value={value.alternatives}
            onChange={(alternatives) => onChange({ ...value, alternatives })} />
          <SelectField label="Flexibility to change transport" options={flexibilityOptions} value={value.flexibility}
            onChange={(flexibility) => onChange({ ...value, flexibility })} />
        </div>
      )}
    </div>
  );
}

export function HouseholdFields({ value, onChange }: { value: Household; onChange: (value: Household) => void }) {
  return (
    <div className="profile-fields-grid">
      <SelectField label="Housing type" options={housingOptions} value={value.housing} onChange={(housing) => onChange({ ...value, housing })} />
      <SelectField label="Cooking method" options={cookingOptions} value={value.cooking} onChange={(cooking) => onChange({ ...value, cooking })} />
      <SelectField label="Air purifier available?" options={availabilityOptions} value={value.purifier} onChange={(purifier) => onChange({ ...value, purifier })} />
      <SelectField label="Ventilation options" options={ventilationOptions} value={value.ventilation} onChange={(ventilation) => onChange({ ...value, ventilation })} />
      <SelectField label="Preferred effort" options={effortOptions} value={value.effort} onChange={(effort) => onChange({ ...value, effort })} />
      <SelectField label="Ability to change activities" options={flexibilityOptions} value={value.activityFlexibility}
        onChange={(activityFlexibility) => onChange({ ...value, activityFlexibility })} />
    </div>
  );
}

export function BudgetField({ value, onChange }: { value: ProfileDraft["budget"]; onChange: (value: ProfileDraft["budget"]) => void }) {
  return <SelectField label="Household budget preference" options={budgetOptions} value={value} onChange={onChange} />;
}
