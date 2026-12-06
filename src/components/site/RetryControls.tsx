"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { button, CONDENSED, LABEL } from "./styles";

function useRetry() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return { pending, retry: () => startTransition(() => router.refresh()) };
}

export function RetryButton({ label = "Try again", className }: { label?: string; className?: string }) {
  const { pending, retry } = useRetry();
  return (
    <button type="button" onClick={retry} disabled={pending} className={button("primary", className)}>
      {pending ? "Trying" : label}
    </button>
  );
}

/** Counts down Hypixel's retry-after, then tries once by itself. */
export function RetryCountdown({ seconds }: { seconds: number }) {
  const { pending, retry } = useRetry();
  const total = Math.max(1, Math.ceil(seconds));
  const [left, setLeft] = useState(total);
  const fired = useRef(false);

  useEffect(() => {
    const started = Date.now();
    const id = setInterval(() => {
      const remaining = Math.max(0, total - Math.floor((Date.now() - started) / 1000));
      setLeft(remaining);
      if (remaining === 0) clearInterval(id);
    }, 250);
    return () => clearInterval(id);
  }, [total]);

  useEffect(() => {
    if (left === 0 && !fired.current) {
      fired.current = true;
      retry();
    }
  }, [left, retry]);

  const done = left === 0;
  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-end">
      <div aria-live="polite">
        <p className={clsx(LABEL, "text-sm")}>{done ? "Trying again" : "Trying again in"}</p>
        <p className={clsx(CONDENSED, "text-8xl leading-none tabular-nums sm:text-9xl")}>
          {done ? "0" : left}
          <span className="text-4xl sm:text-5xl">s</span>
        </p>
      </div>
      <button type="button" onClick={retry} disabled={!done || pending} className={button("primary", "disabled:opacity-40")}>
        {pending ? "Trying" : "Try again"}
      </button>
    </div>
  );
}
