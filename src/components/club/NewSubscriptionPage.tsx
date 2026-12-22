import { SubscriptionForm } from "@/components/club/SubscriptionForm";
import { getCurrentUser } from "@/services/auth.service";
import { listClubs } from "@/services/club.service";
import { listPeople } from "@/services/people.service";
import { toDateString } from "@/utils/time";

// Inscrição de um cliente em um clube: carrega as opções no servidor.
export async function NewSubscriptionPage() {
  const [{ company }, clubs, clients] = await Promise.all([
    getCurrentUser(),
    listClubs({ isActive: true, page: 1, limit: 100 }),
    // Primeiros 100 clientes; o campo busca o restante pelo nome.
    listPeople({ type: "CLIENT", isActive: true, page: 1, limit: 100 }),
  ]);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">Inscrever cliente</h1>
      </div>
      <SubscriptionForm
        clients={clients.items.map(({ id, name }) => ({ id, name }))}
        clubs={clubs.items}
        timeZone={company.timezone}
        today={toDateString(new Date(), company.timezone)}
      />
    </div>
  );
}
