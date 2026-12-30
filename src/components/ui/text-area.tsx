import { useId, type ComponentProps } from "react";

type TextAreaProps = Omit<ComponentProps<"textarea">, "id"> & { label: string; hint?: string };

export function TextArea({ label, hint, className = "", ...props }: TextAreaProps) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="block font-medium">
        {label}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-muted">
          {hint}
        </p>
      )}
      <textarea
        id={id}
        rows={3}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="mt-1 block w-full rounded-md border border-control bg-page px-3 py-2"
        {...props}
      />
    </div>
  );
}
