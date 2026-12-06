import { Suspense } from "react";
import { RecapLoader } from "@/components/site/RecapLoader";
import { parseSlide, RecapScreen, recapMetadata } from "@/components/site/RecapRoute";

type Props = PageProps<"/u/[name]/[profile]">;

export async function generateMetadata({ params }: Props) {
  const { name, profile } = await params;
  return recapMetadata(name, profile);
}

// Its own boundary: switching profiles is a navigation inside /u/[name], so a parent loading file would not show.
export default function ProfileRecapPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<RecapLoader />}>
      <Recap params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Recap({ params, searchParams }: Pick<Props, "params" | "searchParams">) {
  const [{ name, profile }, query] = await Promise.all([params, searchParams]);
  return <RecapScreen name={name} profile={profile} slide={parseSlide(query)} />;
}
