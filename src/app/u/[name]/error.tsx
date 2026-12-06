"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ErrorScreen } from "@/components/site/ErrorScreen";
import { button } from "@/components/site/styles";

export default function RecapError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <ErrorScreen
      palette="cream"
      label="Something broke"
      title="That one's on us."
      actions={
        <>
          <button type="button" onClick={() => retry()} className={button("primary")}>
            Try again
          </button>
          <Link href="/demo" className={button("secondary")}>
            Watch the demo
          </Link>
        </>
      }
    >
      <p>Something went wrong while building this recap. Try again, or watch the demo while we sort it out.</p>
    </ErrorScreen>
  );
}
