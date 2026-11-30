import { notFound } from "next/navigation";
import { ModuleWorkspace } from "@/components/ModuleWorkspace";
import { getModuleBySlug, NEXORA_MODULES } from "@/lib/modules";

export function generateStaticParams() {
  return NEXORA_MODULES.map((mod) => ({ slug: mod.slug }));
}

export default async function ModulePage({
  params,
}: PageProps<"/modules/[slug]">) {
  const { slug } = await params;
  const mod = getModuleBySlug(slug);

  if (!mod) {
    notFound();
  }

  return <ModuleWorkspace module={mod} />;
}
