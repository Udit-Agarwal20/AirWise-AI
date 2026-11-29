"use client";

import { Laptop, MoonStar, Sun } from "lucide-react";
import { useRef, useSyncExternalStore } from "react";

const key = "airwise-ai:appearance";
const eventName = "airwise:appearance";
type Preference = "system" | "light" | "dark";
const choices = [
  { value: "system", label: "System", icon: Laptop },
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: MoonStar },
] as const;

function getPreference(): Preference {
  const stored = document.documentElement.dataset.theme;
  return stored === "light" || stored === "dark" ? stored : "system";
}

function subscribe(listener: () => void) {
  function handleStorage(event: StorageEvent) {
    if (event.key !== key && event.key !== null) return;
    const value = event.newValue;
    if (value === "light" || value === "dark") document.documentElement.dataset.theme = value;
    else delete document.documentElement.dataset.theme;
    listener();
  }
  window.addEventListener("storage", handleStorage);
  window.addEventListener(eventName, listener);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(eventName, listener);
  };
}

function apply(preference: Preference) {
  if (preference === "system") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = preference;
  try { window.localStorage.setItem(key, preference); } catch { /* Apply for this tab if storage is blocked. */ }
  window.dispatchEvent(new Event(eventName));
}

export function ThemeToggle({ inline = false }: { inline?: boolean }) {
  const preference = useSyncExternalStore(subscribe, getPreference, (): Preference => "system");
  const menu = useRef<HTMLDetailsElement>(null);
  const Icon = choices.find(({value}) => value === preference)?.icon ?? Laptop;
  const options = choices.map(({value, label, icon: ChoiceIcon}) => (
    <button key={value} type="button" aria-pressed={preference === value} onClick={() => apply(value)}>
      <ChoiceIcon size={15} aria-hidden="true" /> {label}
    </button>
  ));
  if (inline) return <div className="appearance-segments" role="group" aria-label="Color theme">{options}</div>;
  return (
    <details className="appearance-control" ref={menu} onKeyDown={(event) => {
      if (event.key !== "Escape" || !menu.current?.open) return;
      menu.current.open = false;
      menu.current.querySelector("summary")?.focus();
      event.stopPropagation();
    }}>
      <summary aria-label="Appearance"><Icon size={18} aria-hidden="true" /></summary>
      <div className="appearance-popover">
        <strong>Appearance</strong>
        <div className="appearance-segments" role="group" aria-label="Color theme">{options}</div>
      </div>
    </details>
  );
}
