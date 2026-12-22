import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MenuSubpageHeader } from "@/components/client-app/MenuSubpageHeader";
import { ProTermList } from "@/components/professional-app/terms/ProTermList";
import { listProTerms } from "@/services/app-pro-term.service";
import { getAppSessionKind } from "@/services/app-session";

export const metadata: Metadata = { title: "Documentos para assinar" };

/** Termos esperando a assinatura do profissional (só ele; o cliente tem os dele no Menu). */
export default async function AppProTermsPage() {
  if ((await getAppSessionKind()) !== "professional") notFound();
  const { items } = await listProTerms();
  return (
    <>
      <MenuSubpageHeader
        title="Documentos para assinar"
        description="Toque num documento para ler e assinar"
      />
      <ProTermList items={items} />
    </>
  );
}
