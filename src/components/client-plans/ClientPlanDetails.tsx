"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { ArrowLeftRight, Ban } from "lucide-react";
import { toast } from "sonner";
import { cancelClientPlanAction } from "@/app/(admin)/client-plan-actions";
import { clientPlanStatus } from "@/components/client-plans/client-plan-status";
import { CancelClientPlanDialog } from "@/components/client-plans/CancelClientPlanDialog";
import { RecurrenceSessionsDialog } from "@/components/recurrences/RecurrenceSessionsDialog";
import { useAgendaClock } from "@/components/agenda/useAgendaClock";
import {
  ClientPlanInfo,
  ClientPlanPayments,
  ClientPlanSchedules,
} from "@/components/client-plans/ClientPlanParts";
import { ClientPlanProgress } from "@/components/client-plans/ClientPlanProgress";
import { PlanScheduleDialog } from "@/components/client-plans/PlanScheduleDialog";
import { ClientPlanStatusBadge } from "@/components/client-plans/ClientPlanStatusBadge";
import { Button } from "@/components/ui/button";
import { useCan } from "@/components/layout/Access";
import type { ClassGroupItem } from "@/types/class-group";
import type { ClientPlanItem, ClientPlanSchedule } from "@/types/client-plan";
import type { PaymentItem } from "@/types/payment";
import { formatDateOnly } from "@/utils/format";

type ClientPlanDetailsProps = {
  item: ClientPlanItem;
  payments: PaymentItem[];
  timeZone: string;
  /** Instante em que o servidor montou a página (primeiro desenho do relógio). */
  serverNow: number;
  /**
   * "Alterar agenda" (só o ADMIN): turmas ativas e profissionais para fixar
   * dias. Ausente, o botão não aparece.
   */
  scheduleChange?: {
    classGroups: ClassGroupItem[];
    professionals: { id: string; name: string }[];
  };
};

/** Detalhes da contratação: andamento, dados, valores, agendas, parcelas e cancelamento. */
export function ClientPlanDetails({
  item,
  payments,
  timeZone,
  serverNow,
  scheduleChange,
}: ClientPlanDetailsProps) {
  // Relógio da tela: a situação e o que ainda pode mudar acompanham o tempo.
  const { today, nowTime } = useAgendaClock(timeZone, serverNow);
  const [viewing, setViewing] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [changing, setChanging] = useState<ClientPlanSchedule | null>(null);
  const [pending, startTransition] = useTransition();
  const status = clientPlanStatus(item, today);
  // Trocar plano é "Edita"; cancelar é "Exclui/Inativa".
  const canEdit = useCan("contracts", "edit");

  function confirmCancel() {
    startTransition(async () => {
      const result = await cancelClientPlanAction(item.id);
      if (result.ok) {
        toast.success("Contratação cancelada.", {
          description: `${item.client.name} · ${item.plan.name}`,
        });
        setCancelling(false);
      } else {
        toast.error("Não foi possível cancelar a contratação.", {
          description: result.message,
        });
      }
    });
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-auto">
      {/* Andamento no topo: sessões, parcelas e a próxima aula. */}
      {item.progress && (
        <ClientPlanProgress
          progress={item.progress}
          payments={payments}
          timeZone={timeZone}
        />
      )}

      <section className="rounded-card border border-border bg-card p-4 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h2 className="font-semibold">Dados da contratação</h2>
            <ClientPlanStatusBadge status={status} />
          </div>
          {status === "active" && (
            <div className="flex gap-2 max-sm:w-full max-sm:flex-col">
              {canEdit && !item.replacedById && (
                <Button asChild variant="outline" className="max-sm:w-full">
                  <Link href={`/pacotes/contratacoes/${item.id}/trocar`}>
                    <ArrowLeftRight aria-hidden="true" />
                    Trocar plano
                  </Link>
                </Button>
              )}
              <Button
                variant="destructive"
                onClick={() => setCancelling(true)}
                className="max-sm:w-full"
              >
                <Ban aria-hidden="true" />
                Cancelar contratação
              </Button>
            </div>
          )}
        </div>
        {/* Troca de plano: esta termina (ou terminou) na véspera da nova. */}
        {item.replacedById && (
          <p className="mt-3 text-sm text-muted-foreground">
            Plano trocado: esta contratação vai até{" "}
            {formatDateOnly(item.endDate)}.{" "}
            <Link
              href={`/pacotes/contratacoes/${item.replacedById}`}
              className="font-medium text-foreground underline underline-offset-2"
            >
              Ver a contratação nova
            </Link>
          </p>
        )}
        <div className="mt-4">
          <ClientPlanInfo item={item} />
        </div>
      </section>

      <section className="rounded-card border border-border bg-card">
        <h2 className="border-b border-border px-4 py-3 font-semibold md:px-6">
          Agendas
        </h2>
        <ClientPlanSchedules
          item={item}
          onViewSessions={setViewing}
          // Só na contratação vigente: a encerrada ou cancelada não muda.
          onChangeSchedule={
            scheduleChange && status === "active" ? setChanging : undefined
          }
        />
      </section>

      <section className="rounded-card border border-border bg-card">
        <div className="border-b border-border px-4 py-3 md:px-6">
          <h2 className="font-semibold">Parcelas</h2>
          <p className="text-sm text-muted-foreground">
            A baixa dos pagamentos é feita no Financeiro.
          </p>
        </div>
        <ClientPlanPayments payments={payments} />
      </section>

      <RecurrenceSessionsDialog
        recurrenceId={viewing}
        timeZone={timeZone}
        today={today}
        nowTime={nowTime}
        onOpenChange={(open) => !open && setViewing(null)}
      />

      {scheduleChange && (
        <PlanScheduleDialog
          schedule={changing}
          onOpenChange={(open) => !open && setChanging(null)}
          clientId={item.client.id}
          today={today}
          endDate={item.endDate}
          classGroups={scheduleChange.classGroups}
          professionals={scheduleChange.professionals}
          schedules={item.schedules}
        />
      )}

      <CancelClientPlanDialog
        item={cancelling ? item : null}
        pending={pending}
        onOpenChange={setCancelling}
        onConfirm={confirmCancel}
      />
    </div>
  );
}
