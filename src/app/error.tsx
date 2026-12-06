"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ErrorScreen } from "@/components/site/ErrorScreen";
import { button } from "@/components/site/styles";

export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <ErrorScreen
      palette="ember"
      label="Something broke"
      title="Well, that crashed."
      actions={
        <>
          <button type="button" onClick={() => retry()} className={button("primary")}>
            Try again
          </button>
          <Link href="/" className={button("secondary")}>
            Back home
          </Link>
        </>
      }
    >
      <p>This page hit an error it couldn&apos;t recover from. Give it another go.</p>
    </ErrorScreen>
  );
}
