import type { Metadata } from "next";
import { TermTemplateFormPage } from "@/components/terms/templates/TermTemplateFormPage";

export const metadata: Metadata = {
  title: "Alterar modelo de documento | Orari",
};

export default async function EditTermTemplateRoute({
  params,
}: PageProps<"/termos/modelos/[id]/editar">) {
  const { id } = await params;
  return <TermTemplateFormPage id={id} />;
}
