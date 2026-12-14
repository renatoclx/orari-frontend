"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Eye, Send, Signature, TriangleAlert, X } from "lucide-react";
import { toast } from "sonner";
import type { ClientOption } from "@/app/(admin)/appointment-actions";
import {
  getMergedFieldsAction,
  getMySignatureAction,
  saveMySignatureAction,
  previewTermsAction,
  sendTermsAction,
} from "@/app/(admin)/term-actions";
import { useClientSearch } from "@/components/recurrences/useClientSearch";
import { Combobox } from "@/components/shared/Combobox";
import { DatePicker } from "@/components/shared/DatePicker";
import { FormField } from "@/components/shared/FormField";
import { FormFooter } from "@/components/shared/FormFooter";
import { showNoAppNotice } from "@/components/terms/send/client-app-notice";
import { buildMissingNotices } from "@/components/terms/send/missing-data";
import { MySignatureDialog } from "@/components/terms/signature/MySignatureDialog";
import {
  buildFieldValues,
  validateSendForm,
  type SendFormErrors,
} from "@/components/terms/send/send-terms-form";
import { TermsPreviewDialog } from "@/components/terms/send/TermsPreviewDialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { MergedField, TermPreviewItem } from "@/types/term-document";

type SendTermsFormProps = {
  clients: ClientOption[];
  professionals: { id: string; name: string }[];
  templates: { id: string; name: string; description: string | null }[];
  /** Cliente da URL; `missingData` = sem CPF ou nascimento. */
  picked?: ClientOption & { missingData: boolean };
  /** Profissional vinculado ao usuário logado, se houver. */
  loggedProfessionalId: string | null;
  /** Tem "Edita" em termos: sem ele a API recusa assinar no envio. */
  canSign: boolean;
  /** Nome do usuário logado: sugestão da assinatura digitada. */
  userName: string;
  /** Pode abrir o cadastro de clientes / de profissionais ("Edita"). */
  canEditClients: boolean;
  canEditProfessionals: boolean;
  /** Empresa com o app do cliente no plano; sem ele não há o que avisar. */
  clientAppEnabled: boolean;
};

/** Falha da API no envio; `missingFields` diz de quem é cada dado faltando. */
type Warning = { message: string; missingFields?: string[] };

// Erros da API que se resolvem no cadastro do cliente.
const CLIENT_DATA_ERRORS = ["Cadastre o CPF", "Falta no cadastro"];
const MISSING_DATA_MESSAGE =
  "Cadastre o CPF e a data de nascimento do cliente antes de enviar";

// Daqui a 10 anos: datas do atendimento podem ser futuras (ex.: retorno).
const maxFieldDate = () => {
  const date = new Date();
  date.setFullYear(date.getFullYear() + 10);
  return date;
};

/**
 * Envio de termos: cliente, profissional, modelos e campos do atendimento (os
 * campos dos modelos escolhidos vêm unidos da API, sem repetição). Enviar grava
 * o texto já preenchido; quem é o profissional escolhido pode assinar no ato.
 */
export function SendTermsForm({
  clients,
  professionals,
  templates,
  picked,
  loggedProfessionalId,
  canSign,
  userName,
  canEditClients,
  canEditProfessionals,
  clientAppEnabled,
}: SendTermsFormProps) {
  const router = useRouter();
  const [clientId, setClientId] = useState(picked?.id ?? "");
  const [professionalId, setProfessionalId] = useState(
    professionals.some((p) => p.id === loggedProfessionalId)
      ? (loggedProfessionalId ?? "")
      : "",
  );
  const [templateIds, setTemplateIds] = useState<string[]>([]);
  const [mergedFields, setMergedFields] = useState<MergedField[]>([]);
  const [loadingFields, setLoadingFields] = useState(false);
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<SendFormErrors>({});
  const [warning, setWarning] = useState<Warning | null>(null);
  const [preview, setPreview] = useState<TermPreviewItem[] | null>(null);
  // Resposta da prévia: o cliente (do `appClientId`) ainda não tem conta no app.
  const [noAppClientId, setNoAppClientId] = useState<string | null>(null);
  const [signatureOpen, setSignatureOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  // Descarta a resposta de campos de uma seleção que já mudou.
  const fieldsRequest = useRef(0);
  // Impede envio duplicado por clique duplo.
  const sending = useRef(false);

  const clientSearch = useClientSearch(clients, clientId, picked);
  const signsNow =
    canSign && professionalId !== "" && professionalId === loggedProfessionalId;
  // Aviso de cadastro incompleto do cliente da URL; some ao trocar de cliente.
  const missingNotice =
    picked?.missingData && clientId === picked.id ? MISSING_DATA_MESSAGE : null;
  // Com `missingFields`, uma linha por dono do dado (cliente, profissional ou
  // empresa), cada uma com o link do cadastro certo. A página do envio é só do
  // ADMIN, que sempre abre as Configurações.
  const missingNotices = warning?.missingFields
    ? buildMissingNotices(
        warning.missingFields,
        { clientId, professionalId },
        {
          client: canEditClients,
          professional: canEditProfessionals,
          company: true,
        },
      )
    : [];
  // Sem `missingFields` (outro erro ou resposta antiga): comportamento anterior.
  const notice =
    missingNotices.length > 0 ? null : (warning?.message ?? missingNotice);
  // A mensagem da API pode já vir com ponto final.
  const noticeText = notice && !/[.!?]$/.test(notice) ? `${notice}.` : notice;
  const showEditLink =
    clientId !== "" &&
    (notice === missingNotice ||
      CLIENT_DATA_ERRORS.some((start) => notice?.startsWith(start)));

  // O aviso só vale para o cliente consultado; trocar de cliente o apaga.
  const showNoApp = showNoAppNotice(
    clientAppEnabled,
    clientSearch.options.find((item) => item.id === clientId),
    noAppClientId !== null && noAppClientId === clientId,
  );
  const appAccessHref = `/clientes?q=${encodeURIComponent(
    clientSearch.options.find((item) => item.id === clientId)?.name ?? "",
  )}`;

  function clear(field: keyof SendFormErrors) {
    setErrors((current) => ({ ...current, [field]: undefined }));
    setWarning(null);
  }

  // Ao mudar a seleção, busca os campos unidos dos modelos escolhidos.
  function toggleTemplate(id: string, checked: boolean) {
    const next = checked
      ? [...templateIds, id]
      : templateIds.filter((item) => item !== id);
    setTemplateIds(next);
    clear("templates");
    clear("fields");

    const request = ++fieldsRequest.current;
    if (next.length === 0) {
      setMergedFields([]);
      setLoadingFields(false);
      return;
    }
    setLoadingFields(true);
    getMergedFieldsAction(next)
      .then((result) => {
        if (request !== fieldsRequest.current) return;
        setLoadingFields(false);
        if (result.ok) setMergedFields(result.fields);
        else toast.error(result.message);
      })
      .catch(() => {
        if (request !== fieldsRequest.current) return;
        setLoadingFields(false);
        setMergedFields([]);
        toast.error("Não foi possível carregar os campos. Tente de novo.");
      });
  }

  const values = { clientId, professionalId, templateIds, fieldValues };
  // Payload da API: sem valores de modelos que saíram da seleção.
  const payload = {
    clientId,
    professionalId,
    templateIds,
    fieldValues: buildFieldValues(fieldValues, mergedFields),
  };

  // Mostra os erros e leva o foco ao primeiro; true se pode seguir.
  function validate(): boolean {
    const found = validateSendForm(values, mergedFields);
    setErrors(found);
    const order: [keyof SendFormErrors, string][] = [
      ["client", "send-client"],
      ["professional", "send-professional"],
      ["templates", "send-templates"],
      ["fields", "send-fields"],
    ];
    const first = order.find(([field]) => found[field]);
    if (first) document.getElementById(first[1])?.focus();
    return !first;
  }

  function handlePreview() {
    setWarning(null);
    if (!validate()) return;
    startTransition(async () => {
      const result = await previewTermsAction(payload);
      if (result.ok) {
        setPreview(result.items);
        setNoAppClientId(result.clientHasApp ? null : clientId);
      } else setWarning(result);
    });
  }

  // Envia (dentro de uma transição). Sem assinatura salva, abre o cadastro dela;
  // ao salvar, o envio continua sozinho (handleSignatureSaved).
  async function runSend() {
    try {
      if (signsNow) {
        // Sem assinatura salva a API recusa: cadastra antes, na própria tela.
        const saved = await getMySignatureAction();
        if (!saved.ok) {
          toast.error(saved.message);
          return;
        }
        if (!saved.image) {
          toast.info("Cadastre sua assinatura para assinar.");
          setSignatureOpen(true);
          return;
        }
      }

      const result = await sendTermsAction({ ...payload, signNow: signsNow });
      if (!result.ok) {
        setWarning(result);
        return;
      }
      toast.success("Termos enviados.");
      router.push(
        result.documents.length === 1
          ? `/termos/${result.documents[0].id}`
          : `/termos?lote=${result.batchId}`,
      );
    } catch {
      // Falha de rede: sem isso a tela ficaria presa em "Enviando…".
      toast.error(
        "Não foi possível enviar. Verifique a conexão e tente de novo.",
      );
    } finally {
      sending.current = false;
    }
  }

  // Trava síncrona: o segundo clique chega antes de a tela marcar "pending".
  function startSend() {
    if (sending.current) return;
    sending.current = true;
    startTransition(runSend);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setWarning(null);
    if (!validate()) return;
    startSend();
  }

  function handleSignatureSaved() {
    setSignatureOpen(false);
    startSend();
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="flex min-h-0 flex-1 flex-col rounded-card border border-border bg-card"
    >
      {/* relative: o input escondido do Radix (Select) fica preso aqui. */}
      <div className="relative min-h-0 flex-1 overflow-auto p-4 md:p-6">
        <div className="space-y-6">
          {(notice || missingNotices.length > 0) && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-control border border-border bg-muted px-3 py-2 text-sm"
            >
              <TriangleAlert
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <div className="space-y-1">
                {missingNotices.map((line) => (
                  <p key={line.text}>
                    {line.text}{" "}
                    {line.link && (
                      <Link
                        href={line.link.href}
                        className="font-medium text-primary hover:underline"
                      >
                        {line.link.label}
                      </Link>
                    )}
                  </p>
                ))}
                {notice && (
                  <p>
                    {noticeText}{" "}
                    {showEditLink && (
                      <Link
                        href={`/clientes/${clientId}/editar`}
                        className="font-medium text-primary hover:underline"
                      >
                        Alterar cadastro
                      </Link>
                    )}
                  </p>
                )}
              </div>
            </div>
          )}

          {showNoApp && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-control border border-border bg-muted px-3 py-2 text-sm"
            >
              <TriangleAlert
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <p>
                Este cliente ainda não usa o app. O termo fica esperando até ele
                entrar.{" "}
                {canEditClients && (
                  <Link
                    href={appAccessHref}
                    // Nova aba: o formulário já preenchido não se perde.
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-primary hover:underline"
                  >
                    Gerar acesso ao app
                    <span className="sr-only"> (abre em nova aba)</span>
                  </Link>
                )}
              </p>
            </div>
          )}

          <div className="grid gap-x-12 gap-y-5 md:grid-cols-2">
            <FormField
              id="send-client"
              label="Cliente"
              required
              error={errors.client}
            >
              <Combobox
                id="send-client"
                options={clientSearch.options.map((item) => ({
                  value: item.id,
                  label: item.name,
                }))}
                value={clientId}
                onValueChange={(next) => {
                  clientSearch.pick(next);
                  setClientId(next);
                  clear("client");
                }}
                placeholder="Selecione o cliente…"
                searchPlaceholder="Buscar cliente…"
                emptyMessage="Nenhum cliente encontrado."
                loading={clientSearch.loading}
                onSearchChange={clientSearch.search}
              />
            </FormField>
            <FormField
              id="send-professional"
              label="Profissional responsável"
              required
              error={errors.professional}
            >
              <Select
                value={professionalId || undefined}
                onValueChange={(next) => {
                  setProfessionalId(next);
                  clear("professional");
                }}
              >
                <SelectTrigger id="send-professional" className="w-full">
                  <SelectValue placeholder="Selecione o profissional…" />
                </SelectTrigger>
                <SelectContent>
                  {professionals.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
          </div>

          <div className="space-y-2">
            <Label id="send-templates-label">
              <span>
                Termos
                <span className="ml-0.5 text-destructive" aria-hidden="true">
                  *
                </span>
              </span>
            </Label>
            {templates.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Não há modelo de termo ativo.{" "}
                <Link
                  href="/termos/modelos"
                  className="font-medium text-primary hover:underline"
                >
                  Ver modelos de termo
                </Link>
              </p>
            ) : (
              <ul
                id="send-templates"
                tabIndex={-1}
                aria-labelledby="send-templates-label"
                className="grid gap-2 md:grid-cols-2"
              >
                {templates.map((template) => (
                  <li key={template.id}>
                    <Label className="flex cursor-pointer items-start gap-3 rounded-control border border-border p-3 font-normal">
                      <Checkbox
                        checked={templateIds.includes(template.id)}
                        onCheckedChange={(checked) =>
                          toggleTemplate(template.id, checked === true)
                        }
                        className="mt-0.5"
                      />
                      <span className="min-w-0">
                        <span className="block text-sm font-medium">
                          {template.name}
                        </span>
                        {template.description && (
                          <span className="block text-xs text-muted-foreground">
                            {template.description}
                          </span>
                        )}
                      </span>
                    </Label>
                  </li>
                ))}
              </ul>
            )}
            {errors.templates && (
              <p role="alert" className="text-sm text-destructive">
                {errors.templates}
              </p>
            )}
          </div>

          {(loadingFields || mergedFields.length > 0) && (
            <section
              id="send-fields"
              tabIndex={-1}
              className="space-y-3"
              aria-labelledby="send-fields-title"
            >
              <div className="space-y-1">
                <h2 id="send-fields-title" className="text-base font-semibold">
                  Campos do atendimento
                </h2>
                <p className="text-xs text-muted-foreground">
                  Valem para todos os termos escolhidos.
                </p>
              </div>
              {loadingFields ? (
                <p className="text-sm text-muted-foreground">Carregando…</p>
              ) : (
                <div className="grid gap-x-12 gap-y-5 md:grid-cols-2">
                  {mergedFields.map((field, index) => {
                    const id = `send-field-${index}`;
                    return (
                      <FormField
                        key={field.mergeKey}
                        id={id}
                        label={field.label}
                        required={field.required}
                      >
                        {field.type === "DATE" ? (
                          <DatePicker
                            id={id}
                            name={id}
                            maxDate={maxFieldDate()}
                            initialValue={fieldValues[field.mergeKey]}
                            onValueChange={(value) => {
                              setFieldValues((current) => ({
                                ...current,
                                [field.mergeKey]: value,
                              }));
                              clear("fields");
                            }}
                          />
                        ) : (
                          <Input
                            id={id}
                            value={fieldValues[field.mergeKey] ?? ""}
                            maxLength={200}
                            autoComplete="off"
                            onChange={(event) => {
                              setFieldValues((current) => ({
                                ...current,
                                [field.mergeKey]: event.target.value,
                              }));
                              clear("fields");
                            }}
                          />
                        )}
                      </FormField>
                    );
                  })}
                </div>
              )}
              {errors.fields && (
                <p role="alert" className="text-sm text-destructive">
                  {errors.fields}
                </p>
              )}
            </section>
          )}
        </div>
      </div>

      <FormFooter
        note={
          <>
            <span className="text-destructive">*</span> Campos obrigatórios
          </>
        }
      >
        <Button
          type="button"
          variant="outline"
          onClick={handlePreview}
          disabled={pending || loadingFields}
        >
          <Eye aria-hidden="true" />
          Pré-visualizar
        </Button>
        <Button asChild variant="outline">
          <Link href="/termos">
            <X aria-hidden="true" />
            Cancelar
          </Link>
        </Button>
        <Button type="submit" disabled={pending || loadingFields}>
          {signsNow ? (
            <Signature aria-hidden="true" />
          ) : (
            <Send aria-hidden="true" />
          )}
          {pending ? "Enviando…" : signsNow ? "Assinar e enviar" : "Enviar"}
        </Button>
      </FormFooter>

      <TermsPreviewDialog
        open={preview !== null}
        onOpenChange={(open) => !open && setPreview(null)}
        items={preview ?? []}
      />
      <MySignatureDialog
        open={signatureOpen}
        onOpenChange={setSignatureOpen}
        canEdit={canSign}
        suggestedName={userName}
        save={saveMySignatureAction}
        onSaved={handleSignatureSaved}
      />
    </form>
  );
}
