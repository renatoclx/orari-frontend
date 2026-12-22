import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAppSessionKind } from "@/services/app-session";
import { MenuSubpageHeader } from "@/components/client-app/MenuSubpageHeader";
import { AppSavedSignature } from "@/components/client-app/terms/AppSavedSignature";
import { AppTermList } from "@/components/client-app/terms/AppTermList";
import {
  getClientSignature,
  listClientTerms,
} from "@/services/app-term.service";

export const metadata: Metadata = { title: "Documentos" };

/** Menu → Termos (screens/app-cliente.md): os termos dos locais, a assinar e assinados. */
export default async function AppTermsPage() {
  // Termos do cliente: o profissional tem os dele em /app/termos.
  if ((await getAppSessionKind()) === "professional") notFound();
  // A assinatura guardada é um extra: se falhar, a lista abre sem o bloco.
  const [terms, signature] = await Promise.all([
    listClientTerms(),
    getClientSignature().catch(() => null),
  ]);
  return (
    <>
      <MenuSubpageHeader
        title="Documentos"
        description="Os documentos que os estabelecimentos enviaram para você."
      />
      <AppTermList terms={terms} />
      {signature?.image && <AppSavedSignature image={signature.image} />}
    </>
  );
}
