import { SubscriptionForm } from "@/components/club/SubscriptionForm";
import { ApiError } from "@/services/api";
import { getCurrentUser } from "@/services/auth.service";
import { listClubs } from "@/services/club.service";
import { getPerson, listPeople } from "@/services/people.service";
import { toDateString } from "@/utils/time";

// Endereço antigo ou alterado não derruba a tela: abre sem cliente escolhido.
async function findActiveClient(id: string) {
  try {
    const { name, type, deletedAt } = await getPerson(id);
    return type === "CLIENT" && deletedAt === null ? { id, name } : undefined;
  } catch (error) {
    if (error instanceof ApiError && [400, 404].includes(error.status)) {
      return undefined;
    }
    throw error;
  }
}

// Inscrição de um cliente em um clube: carrega as opções no servidor.
export async function NewSubscriptionPage({
  clientId,
}: {
  /** ?cliente=: quem vem do histórico já chega com o cliente escolhido. */
  clientId?: string;
}) {
  const [{ company }, clubs, clients, client] = await Promise.all([
    getCurrentUser(),
    listClubs({ isActive: true, page: 1, limit: 100 }),
    // Primeiros 100 clientes; o campo busca o restante pelo nome.
    listPeople({ type: "CLIENT", isActive: true, page: 1, limit: 100 }),
    clientId ? findActiveClient(clientId) : undefined,
  ]);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">Inscrever cliente</h1>
      </div>
      <SubscriptionForm
        clients={clients.items.map(({ id, name }) => ({ id, name }))}
        initialClient={client}
        clubs={clubs.items}
        timeZone={company.timezone}
        today={toDateString(new Date(), company.timezone)}
      />
    </div>
  );
}
