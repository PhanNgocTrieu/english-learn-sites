import type { Choice } from "@/db/schema";

type ChoicePickerProps = {
  legend: string;
  name: string;
  choices: Choice[];
  value: string | null;
  disabled?: boolean;
  onChange: (key: string) => void;
};

export function ChoicePicker({ legend, name, choices, value, disabled, onChange }: ChoicePickerProps) {
  return (
    <fieldset disabled={disabled} className="grid gap-2">
      <legend className="sr-only">{legend}</legend>
      {choices.map(({ key, text }) => (
        <label
          key={key}
          className="flex min-h-12 cursor-pointer items-center gap-3 rounded-md border border-control px-4 py-2 has-checked:border-accent has-checked:bg-accent-soft has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent has-disabled:cursor-not-allowed"
        >
          <input
            type="radio"
            name={name}
            value={key}
            checked={value === key}
            onChange={() => onChange(key)}
            className="size-5 shrink-0 accent-accent focus-visible:outline-none"
          />
          <span className="font-semibold">{key}</span>
          <span lang="en">{text}</span>
        </label>
      ))}
    </fieldset>
  );
}
