"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { UserPlus, X } from "lucide-react";
import { toast } from "sonner";
import type { ClientOption } from "@/app/(admin)/appointment-actions";
import {
  createClubSubscriptionAction,
  listEligibleAppointmentsAction,
  type EligibleAppointmentsResult,
} from "@/app/(admin)/club-actions";
import {
  benefitText,
  clubTitle,
  clubValidity,
} from "@/components/club/club-text";
import { ClubPriceFields } from "@/components/club/ClubPriceFields";
import { EligibleAppointments } from "@/components/club/EligibleAppointments";
import { useClientSearch } from "@/components/recurrences/useClientSearch";
import { Combobox } from "@/components/shared/Combobox";
import { DatePicker } from "@/components/shared/DatePicker";
import { FormField } from "@/components/shared/FormField";
import { FormFooter } from "@/components/shared/FormFooter";
import { Button } from "@/components/ui/button";
import type { Club } from "@/types/club";

const BASE_PATH = "/clube/assinantes";

type SubscriptionFormProps = {
  /** Primeiros clientes ativos; o campo busca o restante. */
  clients: ClientOption[];
  /** Cliente que já vem escolhido (quem abre pelo histórico dele). */
  initialClient?: ClientOption;
  /** Clubes ativos. */
  clubs: Club[];
  timeZone: string;
  /** Hoje no fuso da empresa, "aaaa-mm-dd". */
  today: string;
};

type Values = {
  clientId: string;
  clubId: string;
  priceId: string;
  startDate: string;
};
type Errors = { client?: string; club?: string; price?: string; date?: string };

/** Inscrição do cliente no clube, com os horários já marcados que ele cobre. */
export function SubscriptionForm({
  clients,
  initialClient,
  clubs,
  timeZone,
  today,
}: SubscriptionFormProps) {
  const router = useRouter();
  const [values, setValues] = useState<Values>({
    clientId: initialClient?.id ?? "",
    clubId: "",
    priceId: "",
    startDate: today,
  });
  const [errors, setErrors] = useState<Errors>({});
  /** Nulo enquanto faltam escolhas ou durante a busca. */
  const [eligible, setEligible] = useState<EligibleAppointmentsResult | null>(
    null,
  );
  const [loading, setLoading] = useState(false);
  const [chosen, setChosen] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();
  const request = useRef(0);
  const clientSearch = useClientSearch(clients, values.clientId, initialClient);

  const club = clubs.find((item) => item.id === values.clubId);
  const price = club?.prices.find((item) => item.id === values.priceId);

  // Cliente, preço ou data mudou: os horários oferecidos são outros.
  async function change(patch: Partial<Values>) {
    const next = { ...values, ...patch };
    const { clientId, priceId, startDate } = next;
    const complete = Boolean(clientId && priceId && startDate);
    const current = ++request.current;
    setValues(next);
    setErrors({});
    setEligible(null);
    setChosen([]);
    setLoading(complete);
    if (!complete) return;
    const result = await listEligibleAppointmentsAction({
      clientId,
      priceId,
      startDate,
    });
    // Resposta de uma escolha anterior: ignora.
    if (current !== request.current) return;
    setLoading(false);
    setEligible(result);
    // Já vêm marcados: passar para o clube é o esperado por quem assina.
    if (result.ok) setChosen(result.items.map((item) => item.id));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found: Errors = {
      client: values.clientId ? undefined : "Escolha o cliente.",
      club: values.clubId ? undefined : "Escolha o clube.",
      price:
        values.clubId && !values.priceId
          ? "Escolha a forma de pagar."
          : undefined,
      date: values.startDate ? undefined : "Informe a data de início.",
    };
    setErrors(found);
    const first = (["client", "club", "price", "date"] as const).find(
      (key) => found[key],
    );
    if (first) {
      document.getElementById(`subscribe-${first}`)?.focus();
      return;
    }
    startTransition(async () => {
      const result = await createClubSubscriptionAction({
        ...values,
        appointmentIds: chosen,
      });
      if (result.ok) {
        toast.success("Cliente inscrito no clube.", {
          description: clientSearch.options.find(
            (item) => item.id === values.clientId,
          )?.name,
        });
        router.push(BASE_PATH);
        return;
      }
      if (result.field === "client") {
        setErrors({ client: result.message });
        document.getElementById("subscribe-client")?.focus();
      }
      toast.error("O cliente não foi inscrito.", {
        description: result.message,
      });
    });
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="flex min-h-0 flex-1 flex-col rounded-card border border-border bg-card"
    >
      {/* relative: prende os inputs escondidos do Radix (ver ClubForm). */}
      <div className="relative min-h-0 flex-1 overflow-auto p-4 md:p-6">
        <div className="grid gap-x-12 gap-y-6 md:grid-cols-2">
          <section className="space-y-4">
            <FormField
              id="subscribe-client"
              label="Cliente"
              required
              error={errors.client}
            >
              <Combobox
                id="subscribe-client"
                options={clientSearch.options.map((client) => ({
                  value: client.id,
                  label: client.name,
                }))}
                value={values.clientId}
                onValueChange={(clientId) => {
                  clientSearch.pick(clientId);
                  change({ clientId });
                }}
                placeholder="Selecione o cliente"
                searchPlaceholder="Buscar cliente…"
                emptyMessage="Nenhum cliente encontrado."
                loading={clientSearch.loading}
                onSearchChange={clientSearch.search}
              />
            </FormField>
            <ClubPriceFields
              idPrefix="subscribe"
              clubs={clubs}
              clubId={values.clubId}
              priceId={values.priceId}
              onChange={change}
              errors={errors}
            />
            <FormField
              id="subscribe-date"
              label="Início"
              required
              error={errors.date}
            >
              <DatePicker
                id="subscribe-date"
                name="startDate"
                minDate={new Date(`${today}T12:00:00`)}
                initialValue={today}
                onValueChange={(startDate) => change({ startDate })}
              />
            </FormField>
            {price && (
              <p className="rounded-control bg-muted px-3 py-2 text-sm">
                {price.billing === "MONTHLY"
                  ? "Cobra e renova todo mês, neste mesmo dia."
                  : "Só começa quando você receber o pagamento."}
              </p>
            )}
          </section>

          <section className="space-y-6">
            {club && (
              <div className="space-y-2">
                <h2 className="font-semibold">{clubTitle(club.name)}</h2>
                <ul className="list-disc space-y-1 pl-5 text-sm">
                  {club.benefits.map((benefit) => (
                    <li key={benefit.id}>{benefitText(benefit)}</li>
                  ))}
                  <li>{clubValidity(club)}</li>
                </ul>
              </div>
            )}
            <EligibleAppointments
              loading={loading}
              result={eligible}
              chosen={chosen}
              onChange={setChosen}
              timeZone={timeZone}
            />
          </section>
        </div>
      </div>

      <FormFooter
        note={
          <>
            <span className="text-destructive">*</span> Campos obrigatórios
          </>
        }
      >
        <Button asChild variant="outline">
          <Link href={BASE_PATH}>
            <X aria-hidden="true" />
            Cancelar
          </Link>
        </Button>
        <Button type="submit" disabled={pending || loading}>
          <UserPlus aria-hidden="true" />
          {pending ? "Inscrevendo…" : "Inscrever"}
        </Button>
      </FormFooter>
    </form>
  );
}
