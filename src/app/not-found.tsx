import Link from "next/link";
import { ErrorScreen } from "@/components/site/ErrorScreen";
import { button } from "@/components/site/styles";

export default function NotFound() {
  return (
    <ErrorScreen
      palette="violet"
      label="404"
      title="You fell into the void."
      actions={
        <>
          <Link href="/" className={button("primary")}>
            Back to the island
          </Link>
          <Link href="/demo" className={button("secondary")}>
            Watch the demo
          </Link>
        </>
      }
    >
      <p>There&apos;s no page at this address. Let&apos;s get you back on solid ground.</p>
    </ErrorScreen>
  );
}
