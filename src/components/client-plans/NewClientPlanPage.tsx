import { notFound } from "next/navigation";
import {
  ClientPlanForm,
  type ReplacingPlan,
} from "@/components/client-plans/ClientPlanForm";
import { clientPlanStatus } from "@/components/client-plans/client-plan-status";
import { ApiError } from "@/services/api";
import { getClientPlan } from "@/services/client-plan.service";
import { toCents } from "@/components/plans/plan-pricing";
import { getCurrentUser } from "@/services/auth.service";
import { listClassGroups } from "@/services/class-group.service";
import { listPeople } from "@/services/people.service";
import { listPlans } from "@/services/plan.service";
import { listServices } from "@/services/service.service";
import { canAccess } from "@/utils/access";
import { timeToMinutes, toDateString, toTimeString } from "@/utils/time";

// Tela de nova contratação (ou de troca de plano, com `replacingId`): carrega
// as opções no servidor.
export async function NewClientPlanPage({
  replacingId,
}: { replacingId?: string } = {}) {
  const currentUser = await getCurrentUser();
  const { company } = currentUser;
  const now = new Date();
  const today = toDateString(now, company.timezone);

  // Troca: só de uma contratação vigente que ainda não foi trocada.
  let replacing: ReplacingPlan | undefined;
  if (replacingId) {
    const current = await getClientPlan(replacingId).catch((error: unknown) => {
      if (error instanceof ApiError && error.status === 404) notFound();
      throw error;
    });
    if (clientPlanStatus(current, today) !== "active" || current.replacedById) {
      notFound();
    }
    replacing = {
      id: current.id,
      client: { id: current.client.id, name: current.client.name },
      planName: current.plan.name,
      startDate: current.startDate,
      endDate: current.endDate,
      billingType: current.billingType,
      totalAmount: current.totalAmount,
    };
  }

  const [clients, professionals, plans, services, classGroups] =
    await Promise.all([
      // RASCUNHO: primeiros 100 clientes; o campo busca o restante pelo nome.
      listPeople({ type: "CLIENT", page: 1, limit: 100 }),
      listPeople({ type: "PROFESSIONAL", page: 1, limit: 100 }),
      listPlans({ isActive: true, page: 1, limit: 100 }),
      listServices({ page: 1, limit: 100 }),
      // Turmas ativas: cada serviço do plano pode entrar numa (só o ADMIN as consulta).
      currentUser.type === "ADMIN" &&
      canAccess(currentUser.access, "class-groups")
        ? listClassGroups({ isActive: true, page: 1, limit: 100 })
        : null,
    ]);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">
          {replacing ? "Trocar plano" : "Nova contratação"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {replacing
            ? `Troque o plano de ${replacing.client.name}: a contratação atual termina e a nova começa na data da troca.`
            : "Contrate um plano para o cliente: as agendas e os pagamentos são gerados de uma vez."}
        </p>
      </div>

      <ClientPlanForm
        clients={
          // Na troca, o cliente é fixo: só ele na lista.
          replacing
            ? [replacing.client]
            : clients.items
                .filter((item) => item.deletedAt === null)
                .map((item) => ({ id: item.id, name: item.name }))
        }
        replacing={replacing}
        // Contratável: ativo, com período e com todos os serviços ativos.
        plans={plans.items.filter(
          (plan) =>
            plan.periods.length > 0 &&
            plan.services.every((service) => service.isActive),
        )}
        professionals={professionals.items
          .filter((item) => item.deletedAt === null)
          .map((item) => ({ id: item.id, name: item.name }))
          .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))}
        services={Object.fromEntries(
          services.items.map((service) => [
            service.id,
            {
              duration: service.duration,
              priceCents:
                service.price === null ? null : toCents(service.price),
              allowsClasses: service.allowsClasses,
            },
          ]),
        )}
        classGroups={classGroups?.items ?? []}
        today={today}
        nowMinutes={timeToMinutes(
          toTimeString(now.toISOString(), company.timezone),
        )}
      />
    </div>
  );
}
