"use client";

import { useId, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { isValidName, recapPath } from "./config";
import { button, LABEL } from "./styles";

export interface NameFormProps {
  defaultValue?: string;
  submitLabel?: string;
  size?: "hero" | "compact";
  className?: string;
  autoFocus?: boolean;
}

export function NameForm({
  defaultValue = "",
  submitLabel = "Recap me",
  size = "hero",
  className,
  autoFocus = false,
}: NameFormProps) {
  const router = useRouter();
  const id = useId();
  const [value, setValue] = useState(defaultValue);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = value.trim();
    if (!name) {
      setError("Type a Minecraft name first.");
      return;
    }
    if (!isValidName(name)) {
      setError("Names are up to 16 letters, digits or underscores.");
      return;
    }
    setError(null);
    startTransition(() => router.push(recapPath(name)));
  }

  const hero = size === "hero";

  return (
    <form onSubmit={onSubmit} noValidate className={clsx("w-full", className)}>
      <label htmlFor={id} className={clsx(LABEL, "mb-2 block text-sm")}>
        Minecraft name
      </label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          id={id}
          name="name"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            if (error) setError(null);
          }}
          placeholder="Your name"
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          maxLength={16}
          autoFocus={autoFocus}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={clsx(
            // Not flex-1 on phones: in the stacked column a zero basis overrides the height and squashes the field.
            "w-full min-w-0 shrink-0 border-[3px] border-ink bg-bg px-4 py-3 font-display leading-none font-bold text-ink outline-none sm:w-auto sm:flex-1",
            "placeholder:text-ink/35 focus:bg-ink focus:text-bg focus:placeholder:text-bg/40",
            hero ? "h-16 min-h-16 text-2xl sm:text-3xl" : "h-14 min-h-14 text-xl",
          )}
        />
        <button type="submit" disabled={pending} className={button("primary", hero ? "h-16 text-lg" : "h-14")}>
          {pending ? "Loading" : submitLabel}
          <Arrow />
        </button>
      </div>
      <p id={`${id}-error`} role="alert" className={clsx(LABEL, "mt-2 min-h-5 text-sm", error ? "" : "invisible")}>
        {error ?? "ok"}
      </p>
    </form>
  );
}

function Arrow() {
  return (
    <svg viewBox="0 0 7 7" className="h-4 w-4" shapeRendering="crispEdges" aria-hidden="true">
      <path d="M0 3h5v1H0zM3 1h1v1H3zM4 2h1v1H4zM5 3h1v1H5zM4 4h1v1H4zM3 5h1v1H3z" fill="currentColor" />
    </svg>
  );
}
