import { connection } from "next/server";
import { CreateFlow } from "@/components/forms/CreateFlow";
import { catalogTemplateDef, getCatalog } from "@/lib/template-catalog";
import type { TemplateDef } from "@/lib/templates";

export function CreateFlowSkeleton({ stage }: { stage: "occasion" | "design" }) {
  return (
    <div className="flex flex-col gap-6" aria-busy="true">
      <div className="h-16 animate-pulse rounded-[1.5rem] bg-cream" />
      {stage === "design" ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-[380px] animate-pulse rounded-[1.5rem] bg-cream" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-[168px] animate-pulse rounded-[1.25rem] bg-cream sm:h-[210px]" />
          ))}
        </div>
      )}
    </div>
  );
}

export async function CreateFlowLoader({ stage }: { stage: "occasion" | "design" }) {
  await connection();
  const catalog = await getCatalog();
  const templates: TemplateDef[] = catalog.map(catalogTemplateDef);
  return <CreateFlow stage={stage} templates={templates} />;
}
