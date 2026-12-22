import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAppSessionKind } from "@/services/app-session";
import { AppTermDetail } from "@/components/client-app/terms/AppTermDetail";
import { isUuid } from "@/lib/uuid";
import { ApiError } from "@/services/api";
import { getClientSignature, getClientTerm } from "@/services/app-term.service";
import type { ClientTermDetail } from "@/types/app-term";

export const metadata: Metadata = { title: "Documento" };

/** Detalhe do termo no app: ler, assinar, baixar o PDF e revogar. */
export default async function AppTermPage({
  params,
}: PageProps<"/app/menu/termos/[id]">) {
  // Termos do cliente: o profissional tem os dele em /app/termos.
  if ((await getAppSessionKind()) === "professional") notFound();
  const { id } = await params;
  if (!isUuid(id)) notFound();

  // A assinatura guardada é um extra: se falhar, o termo abre sem a opção
  // "Usar a mesma assinatura" em vez de dar erro na tela.
  const signature = getClientSignature().catch(() => null);
  let term: ClientTermDetail;
  try {
    term = await getClientTerm(id);
  } catch (error) {
    // Termo de outra conta ou de local sem a funcionalidade: a API responde 404.
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
  const saved = await signature;
  return (
    <AppTermDetail
      term={term}
      savedSignature={
        saved?.image
          ? { image: saved.image, style: saved.style ?? "DRAWN" }
          : null
      }
    />
  );
}
