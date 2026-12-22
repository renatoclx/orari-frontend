import type { Metadata } from "next";
import { SendTermsPage } from "@/components/terms/send/SendTermsPage";

export const metadata: Metadata = {
  title: "Enviar documentos | Orari",
};

export default async function SendTermsRoute({
  searchParams,
}: PageProps<"/termos/enviar">) {
  // searchParams é assíncrono: `cliente` pré-seleciona o cliente (vindo da ficha dele).
  const { cliente } = await searchParams;
  return (
    <SendTermsPage
      clientId={typeof cliente === "string" ? cliente : undefined}
    />
  );
}
