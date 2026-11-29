import { useId, type ComponentProps } from "react";

type Options = Readonly<Record<string, string>>;
type OptionKey<T extends Options> = Extract<keyof T, string>;

export type FieldErrors = Record<string, string | undefined>;

export function fieldErrors(issues: ReadonlyArray<{ path: PropertyKey[]; message: string }>, prefix?: string): FieldErrors {
  const result: FieldErrors = {};
  for (const { path, message } of issues) {
    if (prefix && path[0] !== prefix) continue;
    const key = prefix ? path[1] : path[0];
    if (typeof key === "string") result[key] ??= message;
  }
  return result;
}

export function TextField({ label, hint, error, ...props }: ComponentProps<"input"> & {
  label: string; hint?: string; error?: string;
}) {
  const id = useId();
  return (
    <div className="profile-field">
      <label htmlFor={id}>{label}</label>
      <input {...props} id={id} aria-invalid={error ? true : undefined} aria-describedby={hint || error ? `${id}-hint` : undefined} />
      {(hint || error) && <p id={`${id}-hint`} className={error ? "field-error" : "field-hint"}>{error ?? hint}</p>}
    </div>
  );
}

export function SelectField<T extends Options>({ label, options, value, onChange, optional = true, error }: {
  label: string;
  options: T;
  value: OptionKey<T> | undefined;
  onChange: (value: OptionKey<T> | undefined) => void;
  optional?: boolean;
  error?: string;
}) {
  const id = useId();
  return (
    <div className="profile-field">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value ?? ""} required={!optional} aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(event) => onChange(event.target.value ? event.target.value as OptionKey<T> : undefined)}>
        {optional && <option value="">Not specified</option>}
        {Object.entries(options).map(([key, title]) => <option key={key} value={key}>{title}</option>)}
      </select>
      {error && <p id={`${id}-error`} className="field-error">{error}</p>}
    </div>
  );
}

export function CheckChoices<T extends Options>({ legend, options, selected, onChange, short, error }: {
  legend: string;
  options: T;
  selected: OptionKey<T>[];
  onChange: (selected: OptionKey<T>[]) => void;
  short?: boolean;
  error?: string;
}) {
  const id = useId();
  return (
    <fieldset className="check-choices" aria-describedby={error ? `${id}-error` : undefined} aria-invalid={error ? true : undefined}>
      <legend>{legend}</legend>
      <div className="check-options">
        {(Object.keys(options) as OptionKey<T>[]).map((value) => (
          <label className="check-option" key={value}>
            <input type="checkbox" checked={selected.includes(value)}
              onChange={({ target }) => onChange(target.checked ? [...selected, value] : selected.filter((item) => item !== value))} />
            <span>{short ? <><span aria-hidden="true">{options[value].slice(0, 3)}</span><span className="sr-only">{options[value]}</span></> : options[value]}</span>
          </label>
        ))}
      </div>
      {error && <p id={`${id}-error`} className="field-error">{error}</p>}
    </fieldset>
  );
}
