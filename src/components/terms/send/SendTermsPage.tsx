import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { SendTermsForm } from "@/components/terms/send/SendTermsForm";
import { isUuid } from "@/lib/uuid";
import { requireFeature } from "@/lib/require-feature";
import { canAccess } from "@/utils/access";
import { ApiError } from "@/services/api";
import { getPerson, listPeople } from "@/services/people.service";
import { listTermTemplates } from "@/services/term-template.service";

type SendTermsPageProps = {
  /** Cliente da URL (`?cliente=`), se já escolhido. */
  clientId?: string;
};

// Envio de termos (só ADMIN, com "Cria" liberado): carrega o que o formulário
// precisa — clientes, profissionais e modelos ativos.
export async function SendTermsPage({ clientId }: SendTermsPageProps) {
  const user = await requireFeature("terms", "create");
  if (user.type !== "ADMIN") notFound();

  const [clients, professionals, templates] = await Promise.all([
    listPeople({ type: "CLIENT", isActive: true, page: 1, limit: 20 }),
    listPeople({ type: "PROFESSIONAL", isActive: true, page: 1, limit: 100 }),
    listTermTemplates({ isActive: true, page: 1, limit: 100 }),
  ]);

  // Cliente da URL: inexistente, de outro tipo ou inativo é 404.
  const picked = clientId
    ? isUuid(clientId)
      ? await getPerson(clientId).catch((error: unknown) => {
          if (error instanceof ApiError && error.status === 404) notFound();
          throw error;
        })
      : notFound()
    : undefined;
  if (picked && (picked.type !== "CLIENT" || picked.deletedAt !== null)) {
    notFound();
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <div className="space-y-1">
        <Link
          href="/termos"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
          Documentos a assinar
        </Link>
        <h1 className="text-2xl font-semibold">Enviar documentos</h1>
        <p className="text-sm text-muted-foreground">
          Escolha o cliente, o profissional e os documentos. O texto é
          preenchido e guardado no envio.
        </p>
      </div>

      <SendTermsForm
        clients={clients.items.map((item) => ({
          id: item.id,
          name: item.name,
          clientAccountId: item.clientAccountId,
        }))}
        professionals={professionals.items.map((item) => ({
          id: item.id,
          name: item.name,
        }))}
        templates={templates.items.map((item) => ({
          id: item.id,
          name: item.name,
          description: item.description,
        }))}
        picked={
          picked && {
            id: picked.id,
            name: picked.name,
            clientAccountId: picked.clientAccountId,
            // Sem CPF ou nascimento a API recusa o envio: avisa antes.
            missingData: !picked.document || !picked.birthDate,
          }
        }
        loggedProfessionalId={user.professional?.id ?? null}
        canSign={canAccess(user.access, "terms", "edit")}
        userName={user.name}
        canEditClients={canAccess(user.access, "clients", "edit")}
        canEditProfessionals={canAccess(user.access, "professionals", "edit")}
        // O link leva à lista de clientes, onde fica o "Acesso ao portal".
        clientAppEnabled={canAccess(user.access, "client-portal")}
      />
    </div>
  );
}
