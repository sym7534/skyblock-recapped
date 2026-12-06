import { Suspense } from "react";
import { RecapLoader } from "@/components/site/RecapLoader";
import { parseSlide, RecapScreen, recapMetadata } from "@/components/site/RecapRoute";

type Props = PageProps<"/u/[name]">;

export async function generateMetadata({ params }: Props) {
  const { name } = await params;
  return recapMetadata(name);
}

// URL data is read inside the boundary, so the loader is the shared shell for every name.
export default function RecapPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<RecapLoader />}>
      <Recap params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Recap({ params, searchParams }: Pick<Props, "params" | "searchParams">) {
  const [{ name }, query] = await Promise.all([params, searchParams]);
  return <RecapScreen name={name} slide={parseSlide(query)} />;
}
