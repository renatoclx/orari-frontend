"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Plus, Save, X } from "lucide-react";
import { toast } from "sonner";
import { saveClubAction } from "@/app/(admin)/club-actions";
import { ApplyToCurrentDialog } from "@/components/club/ApplyToCurrentDialog";
import { BenefitsField } from "@/components/club/BenefitsField";
import { ClubCommissionField } from "@/components/club/ClubCommissionField";
import {
  firstErrorId,
  hasErrors,
  initialClubValues,
  termsChanged,
  validateClubForm,
  type ClubFormErrors,
  type ClubFormValues,
} from "@/components/club/club-validation";
import { pickExample } from "@/components/club/commission-example";
import { PricesField } from "@/components/club/PricesField";
import { WEEK_DAYS } from "@/components/recurrences/recurrence-schedule";
import { FormField } from "@/components/shared/FormField";
import { FormFooter } from "@/components/shared/FormFooter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { WeekDay } from "@/types/business-hour";
import type { Club } from "@/types/club";
import type { ServiceItem } from "@/types/service";

const BASE_PATH = "/clube/clubes";

type ClubFormProps = {
  /** Serviços da empresa, ativos e inativos. */
  services: ServiceItem[];
  /** Presente na alteração; sem isso, é o cadastro. */
  club?: Club;
};

/** Cadastro e alteração do clube (página). */
export function ClubForm({ services, club }: ClubFormProps) {
  const router = useRouter();
  const [values, setValues] = useState(() => initialClubValues(club));
  const [errors, setErrors] = useState<ClubFormErrors>({});
  const [asking, setAsking] = useState(false);
  const [pending, startTransition] = useTransition();
  const nextKey = useRef(1);
  const newKey = () => `new-${nextKey.current++}`;

  const active = services.filter((service) => service.isActive);
  // Serviço do clube que saiu dos ativos: aparece marcado e precisa sair.
  const inactive = (club?.benefits ?? [])
    .flatMap((benefit) => benefit.services)
    .filter(
      (service, index, all) =>
        !active.some((item) => item.id === service.id) &&
        all.findIndex((item) => item.id === service.id) === index,
    );
  const example = pickExample(
    active,
    values.benefits.some((benefit) => benefit.allServices)
      ? "all"
      : values.benefits.flatMap((benefit) => benefit.serviceIds),
  );

  // Alterar um campo tira o erro dele (e o da lista a que pertence).
  function set<K extends keyof ClubFormValues>(
    key: K,
    value: ClubFormValues[K],
  ) {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({
      ...current,
      [key]: undefined,
      ...(key === "benefits" && { benefitList: undefined }),
      ...(key === "upfront" && { monthlyPrice: undefined }),
    }));
  }

  function toggleDay(day: WeekDay) {
    // Mantém a ordem da semana, qualquer que seja a ordem dos cliques.
    set(
      "weekDays",
      WEEK_DAYS.map((item) => item.id).filter((id) =>
        id === day
          ? !values.weekDays.includes(id)
          : values.weekDays.includes(id),
      ),
    );
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validateClubForm(
      values,
      inactive.map((service) => service.id),
    );
    setErrors(found);
    if (hasErrors(found)) {
      document.getElementById(firstErrorId(found) ?? "")?.focus();
      return;
    }
    // Só pergunta quando a mudança mexe no que os assinantes contrataram.
    if (club && club.activeSubscribers > 0 && termsChanged(club, values)) {
      setAsking(true);
      return;
    }
    save(false);
  }

  function save(applyToCurrent: boolean) {
    startTransition(async () => {
      const result = await saveClubAction(values, club?.id, applyToCurrent);
      if (result.ok) {
        toast.success(club ? "Clube atualizado." : "Clube cadastrado.", {
          description: values.name.trim(),
        });
        router.push(BASE_PATH);
        return;
      }
      setAsking(false);
      if (result.field === "name") {
        setErrors({ name: result.message });
        document.getElementById("club-name")?.focus();
      }
      toast.error(
        club ? "O clube não foi atualizado." : "O clube não foi cadastrado.",
        { description: result.message },
      );
    });
  }

  return (
    <>
      <form
        noValidate
        onSubmit={handleSubmit}
        className="flex min-h-0 flex-1 flex-col rounded-card border border-border bg-card"
      >
        {/* relative: os inputs escondidos do Radix são absolutos; presos aqui,
            não aumentam a altura da página. */}
        <div className="relative min-h-0 flex-1 overflow-auto p-4 md:p-6">
          <div className="grid gap-x-12 gap-y-8 md:grid-cols-2">
            <div className="space-y-6">
              <section className="space-y-4">
                <h2 className="font-semibold">Dados do clube</h2>
                <FormField
                  id="club-name"
                  label="Nome"
                  required
                  error={errors.name}
                >
                  <Input
                    id="club-name"
                    value={values.name}
                    onChange={(event) => set("name", event.target.value)}
                    autoComplete="off"
                    placeholder="Ex.: Clube Flex"
                    aria-invalid={errors.name ? true : undefined}
                  />
                </FormField>
                <FormField
                  id="club-days"
                  label="Dias que vale"
                  required
                  error={errors.weekDays}
                >
                  <div
                    id="club-days"
                    tabIndex={-1}
                    role="group"
                    aria-label="Dias que vale"
                    className="grid grid-cols-4 gap-2 outline-none sm:grid-cols-7"
                  >
                    {WEEK_DAYS.map((day) => (
                      <Button
                        key={day.id}
                        type="button"
                        variant="outline"
                        className="px-0 aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary"
                        aria-pressed={values.weekDays.includes(day.id)}
                        aria-label={day.long}
                        onClick={() => toggleDay(day.id)}
                      >
                        {day.short}
                      </Button>
                    ))}
                  </div>
                </FormField>
                <FormField
                  id="club-description"
                  label="Descrição"
                  error={errors.description}
                >
                  <Textarea
                    id="club-description"
                    rows={4}
                    value={values.description}
                    onChange={(event) => set("description", event.target.value)}
                    placeholder="Ex.: 4 cortes por mês, de segunda a quarta"
                    aria-invalid={errors.description ? true : undefined}
                  />
                </FormField>
              </section>

              <ClubCommissionField
                value={values.commissionPercent}
                onChange={(next) => set("commissionPercent", next)}
                error={errors.commissionPercent}
                example={example}
              />

              <div className="flex items-start justify-between gap-4">
                <div>
                  <Label htmlFor="club-show-in-app">
                    Mostrar no app do cliente
                  </Label>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Ainda não aparece no app. Marque para entrar quando chegar.
                  </p>
                </div>
                <Switch
                  id="club-show-in-app"
                  checked={values.showInApp}
                  onCheckedChange={(checked) => set("showInApp", checked)}
                />
              </div>
            </div>

            <div className="space-y-6">
              <section className="space-y-4">
                <div>
                  <h2 className="font-semibold">O que está incluso</h2>
                  <p className="text-sm text-muted-foreground">
                    O que não for usado não acumula.
                  </p>
                </div>
                <BenefitsField
                  value={values.benefits}
                  onChange={(benefits) => set("benefits", benefits)}
                  errors={errors.benefits}
                  listError={errors.benefitList}
                  services={active}
                  inactive={inactive}
                  newKey={newKey}
                />
              </section>
              <section className="space-y-4 border-t border-border pt-6">
                <h2 className="font-semibold">Preço</h2>
                <PricesField
                  monthlyPrice={values.monthlyPrice}
                  onMonthlyChange={(digits) => set("monthlyPrice", digits)}
                  monthlyError={errors.monthlyPrice}
                  upfront={values.upfront}
                  onUpfrontChange={(options) => set("upfront", options)}
                  upfrontErrors={errors.upfront}
                  newKey={newKey}
                />
              </section>
            </div>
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
          <Button type="submit" disabled={pending}>
            {club ? <Save aria-hidden="true" /> : <Plus aria-hidden="true" />}
            {club
              ? pending
                ? "Salvando…"
                : "Salvar alterações"
              : pending
                ? "Cadastrando…"
                : "Cadastrar"}
          </Button>
        </FormFooter>
      </form>

      {/* Fora do <form>: um botão daqui não pode enviar o formulário de trás. */}
      <ApplyToCurrentDialog
        open={asking}
        onOpenChange={setAsking}
        subscribers={club?.activeSubscribers ?? 0}
        pending={pending}
        onChoose={save}
      />
    </>
  );
}
