import type { ReactNode } from "react";
import Link from "next/link";
import clsx from "clsx";
import type { RecapError } from "@/lib/recap/types";
import { recapPath } from "./config";
import { ErrorScreen } from "./ErrorScreen";
import { NameForm } from "./NameForm";
import { RetryButton, RetryCountdown } from "./RetryControls";
import { button, LABEL } from "./styles";

const demoLink = (variant: "primary" | "secondary" = "primary") => (
  <Link href="/demo" className={button(variant)}>
    Watch the demo
  </Link>
);

const homeLink = (
  <Link href="/" className={button("secondary")}>
    Back home
  </Link>
);

/** One designed screen per RecapErrorCode, each with the call to action that helps. */
export function RecapErrorState({ error, typedName, profile }: { error: RecapError; typedName: string; profile?: string }) {
  const name = error.playerName ?? typedName;

  switch (error.code) {
    case "missing_api_key":
    case "invalid_api_key":
      // Same visitor-facing story for both: the operator's key is not usable yet.
      return (
        <ErrorScreen
          palette="gold"
          label="Live lookups: coming soon"
          title="Your recap is almost here."
          actions={
            <>
              {demoLink()}
              {homeLink}
            </>
          }
        >
          <p>Live lookups switch on as soon as our Hypixel API key is approved. Meanwhile, watch the demo.</p>
        </ErrorScreen>
      );

    case "invalid_name":
      return (
        <ErrorScreen palette="pink" label="Invalid name" title="That name can't exist.">
          <p>Minecraft names are up to 16 letters, digits or underscores. Try another.</p>
          <NameForm size="compact" submitLabel="Search" className="mt-8 max-w-xl" autoFocus />
        </ErrorScreen>
      );

    case "player_not_found":
      return (
        <ErrorScreen palette="ocean" label="Player not found" title="Nobody by that name.">
          <p>
            We couldn&apos;t find a Minecraft account called <Name>{typedName}</Name>. Check the spelling and try again.
          </p>
          <NameForm size="compact" submitLabel="Search" className="mt-8 max-w-xl" autoFocus />
        </ErrorScreen>
      );

    case "no_profiles":
      return (
        <ErrorScreen
          palette="aqua"
          label="No SkyBlock profiles"
          title="No island here yet."
          actions={
            <>
              {demoLink()}
              {homeLink}
            </>
          }
        >
          <p>
            <Name>{name}</Name> has a Minecraft account but has never set foot on a SkyBlock island. Or has every
            profile switched off in the API settings.
          </p>
        </ErrorScreen>
      );

    case "profile_not_found": {
      const profiles = error.profileNames ?? [];
      return (
        <ErrorScreen palette="violet" label="Profile not found" title={`No ${profile ?? "such"} profile.`}>
          <p>
            <Name>{name}</Name> has no profile called {profile ? <Name>{profile}</Name> : "that"}.
            {profiles.length ? " Pick one of theirs:" : ""}
          </p>
          {profiles.length ? (
            <ul className="mt-6 flex flex-wrap gap-3">
              {profiles.map((p) => (
                <li key={p}>
                  <Link href={recapPath(name, p)} className={button("secondary")}>
                    {p}
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
          <Link href={recapPath(name)} className={clsx(LABEL, "mt-6 inline-block text-sm underline underline-offset-4")}>
            Or open their main profile
          </Link>
        </ErrorScreen>
      );
    }

    case "rate_limited":
      return (
        <ErrorScreen palette="ember" label="Too many lookups" title="Hypixel needs a breather.">
          <p>Lots of people are recapping right now and we hit Hypixel&apos;s request limit. Hang tight.</p>
          <div className="mt-8">
            <RetryCountdown seconds={error.retryAfterSeconds ?? 30} />
          </div>
        </ErrorScreen>
      );

    case "hypixel_unavailable":
      return (
        <ErrorScreen
          palette="moss"
          label="Hypixel unavailable"
          title="Hypixel isn't answering."
          actions={
            <>
              <RetryButton />
              {demoLink("secondary")}
            </>
          }
        >
          <p>The Hypixel API is down, slow or in maintenance. Give it a minute and try again.</p>
        </ErrorScreen>
      );

    default:
      return (
        <ErrorScreen
          palette="cream"
          label="Something broke"
          title="That one's on us."
          actions={
            <>
              <RetryButton />
              {demoLink("secondary")}
            </>
          }
        >
          <p>Something went wrong while building this recap. Try again, or watch the demo while we sort it out.</p>
        </ErrorScreen>
      );
  }
}

function Name({ children }: { children: ReactNode }) {
  return <span className="bg-ink px-1.5 text-bg">{children}</span>;
}
