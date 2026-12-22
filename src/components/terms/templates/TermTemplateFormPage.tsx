import { notFound } from "next/navigation";
import { TermTemplateForm } from "@/components/terms/templates/TermTemplateForm";
import { isUuid } from "@/lib/uuid";
import { requireTermTemplatesAdmin } from "@/lib/terms-guard";
import { ApiError } from "@/services/api";
import { getTermTemplate } from "@/services/term-template.service";

type TermTemplateFormPageProps = {
  /** Na alteração, o modelo; sem ele, é o cadastro. */
  id?: string;
};

// Cadastro e alteração de modelo de termo (só ADMIN): na alteração, busca o
// modelo com a versão vigente e entrega ao formulário.
export async function TermTemplateFormPage({ id }: TermTemplateFormPageProps) {
  await requireTermTemplatesAdmin();
  if (id !== undefined && !isUuid(id)) notFound();
  const template = id
    ? await getTermTemplate(id).catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 404) notFound();
        throw error;
      })
    : undefined;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">
          {template
            ? "Alterar modelo de documento"
            : "Novo modelo de documento"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {template
            ? `Atualize ${template.name}. Mudar o conteúdo vale para os próximos envios; os documentos já enviados não mudam.`
            : "Escreva o documento e insira os dados que serão preenchidos no envio."}
        </p>
      </div>

      <TermTemplateForm template={template} />
    </div>
  );
}
