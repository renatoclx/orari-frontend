import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAppSessionKind } from "@/services/app-session";
import { MenuSubpageHeader } from "@/components/client-app/MenuSubpageHeader";
import { AppTermList } from "@/components/client-app/terms/AppTermList";
import { listClientTerms } from "@/services/app-term.service";

export const metadata: Metadata = { title: "Termos" };

/** Menu → Termos (screens/app-cliente.md): os termos dos locais, a assinar e assinados. */
export default async function AppTermsPage() {
  // Termos do cliente: o profissional tem os dele em /app/termos.
  if ((await getAppSessionKind()) === "professional") notFound();
  const terms = await listClientTerms();
  return (
    <>
      <MenuSubpageHeader
        title="Termos"
        description="Os documentos que os estabelecimentos enviaram para você."
      />
      <AppTermList terms={terms} />
    </>
  );
}
