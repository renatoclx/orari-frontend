import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProTermDetail } from "@/components/professional-app/terms/ProTermDetail";
import { isUuid } from "@/lib/uuid";
import { ApiError } from "@/services/api";
import { getProfessionalMe } from "@/services/app-pro.service";
import { getProMySignature, getProTerm } from "@/services/app-pro-term.service";
import { getAppSessionKind } from "@/services/app-session";
import { canAccess } from "@/utils/access";
import type { AppTermDetail } from "@/types/app-term";

export const metadata: Metadata = { title: "Documento" };

/** Termo do profissional no app: ler e assinar. */
export default async function AppProTermPage({
  params,
}: PageProps<"/app/termos/[id]">) {
  if ((await getAppSessionKind()) !== "professional") notFound();
  const { id } = await params;
  if (!isUuid(id)) notFound();

  let term: AppTermDetail;
  try {
    term = await getProTerm(id);
  } catch (error) {
    // Termo de outro profissional: a API responde 404.
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
  const [me, signature] = await Promise.all([
    getProfessionalMe(),
    // Se falhar, segue como "sem assinatura": o toque leva ao cadastro.
    getProMySignature().catch((error: unknown) => {
      if (error instanceof ApiError) return { image: null, style: null };
      throw error;
    }),
  ]);
  return (
    <ProTermDetail
      term={term}
      savedImage={signature.image}
      suggestedName={me.name}
      canEditSignature={canAccess(me.access, "terms", "edit")}
    />
  );
}
