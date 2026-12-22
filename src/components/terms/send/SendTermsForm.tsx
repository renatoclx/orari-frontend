"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import {
  Eye,
  FilePen,
  Pencil,
  Send,
  Signature,
  TriangleAlert,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { ClientOption } from "@/app/(admin)/appointment-actions";
import {
  getMySignatureAction,
  saveMySignatureAction,
  previewTermsAction,
  sendTermsAction,
} from "@/app/(admin)/term-actions";
import { useClientSearch } from "@/components/recurrences/useClientSearch";
import { Combobox } from "@/components/shared/Combobox";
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
import {
  fieldsOfSelection,
  valuesAfterRemoval,
  type FieldsByTemplate,
} from "@/components/terms/send/term-fill";
import {
  TermFillDialog,
  type FillTarget,
} from "@/components/terms/send/TermFillDialog";
import { TermsPreviewDialog } from "@/components/terms/send/TermsPreviewDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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

/**
 * Envio de termos: cliente, profissional e a tabela de termos. Escolher um
 * termo abre o preenchimento dele num dialog; salvo, o termo entra no envio
 * como "Preenchido". Enviar grava o texto já preenchido; quem é o profissional
 * escolhido pode assinar no ato.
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
  // Termos escolhidos = termos preenchidos (salvos no dialog).
  const [templateIds, setTemplateIds] = useState<string[]>([]);
  const [fieldsByTemplate, setFieldsByTemplate] = useState<FieldsByTemplate>(
    {},
  );
  const [filling, setFilling] = useState<FillTarget | null>(null);
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<SendFormErrors>({});
  const [warning, setWarning] = useState<Warning | null>(null);
  const [preview, setPreview] = useState<TermPreviewItem[] | null>(null);
  // Resposta da prévia: o cliente (do `appClientId`) ainda não tem conta no app.
  const [noAppClientId, setNoAppClientId] = useState<string | null>(null);
  const [signatureOpen, setSignatureOpen] = useState(false);
  const [pending, startTransition] = useTransition();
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

  // Campos de todos os termos escolhidos, unidos (o envio manda um só mapa).
  const mergedFields: MergedField[] = fieldsOfSelection(
    fieldsByTemplate,
    templateIds,
  );

  // Marcar abre o preenchimento; desmarcar tira o termo e limpa o que foi
  // digitado nele.
  function toggleTemplate(
    template: { id: string; name: string },
    checked: boolean,
  ) {
    if (checked) {
      setFilling({ id: template.id, name: template.name, filled: false });
      return;
    }
    const remaining = templateIds.filter((item) => item !== template.id);
    setFieldValues((current) =>
      valuesAfterRemoval(current, fieldsByTemplate, template.id, remaining),
    );
    setTemplateIds(remaining);
    setWarning(null);
  }

  // Salvo no dialog: o termo entra no envio com os valores dele.
  function handleFillSaved(
    fields: MergedField[],
    values: Record<string, string>,
  ) {
    if (!filling) return;
    const id = filling.id;
    setFieldsByTemplate((current) => ({ ...current, [id]: fields }));
    setFieldValues((current) => ({ ...current, ...values }));
    setTemplateIds((current) =>
      current.includes(id) ? current : [...current, id],
    );
    clear("templates");
    clear("fields");
    setFilling(null);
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
      toast.success("Documentos enviados.");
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
    <>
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
                  Este cliente ainda não usa o app. O documento fica esperando
                  até ele entrar.{" "}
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
                  Documentos
                  <span className="ml-0.5 text-destructive" aria-hidden="true">
                    *
                  </span>
                </span>
              </Label>
              {templates.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Não há modelo de documento ativo.{" "}
                  <Link
                    href="/termos/modelos"
                    className="font-medium text-primary hover:underline"
                  >
                    Ver modelos de documento
                  </Link>
                </p>
              ) : (
                <div
                  id="send-templates"
                  tabIndex={-1}
                  aria-labelledby="send-templates-label"
                  className="rounded-control border border-border"
                >
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-10">
                          <span className="sr-only">Escolher</span>
                        </TableHead>
                        <TableHead>Documento</TableHead>
                        <TableHead className="w-40">Situação</TableHead>
                        <TableHead className="w-36">Ações</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {templates.map((template) => {
                        const filled = templateIds.includes(template.id);
                        const checkboxId = `send-template-${template.id}`;
                        return (
                          <TableRow key={template.id}>
                            <TableCell>
                              <Checkbox
                                id={checkboxId}
                                checked={filled}
                                onCheckedChange={(checked) =>
                                  toggleTemplate(template, checked === true)
                                }
                              />
                            </TableCell>
                            <TableCell className="whitespace-normal">
                              <Label
                                htmlFor={checkboxId}
                                className="block cursor-pointer font-medium"
                              >
                                {template.name}
                              </Label>
                              {template.description && (
                                <span className="block text-xs text-muted-foreground">
                                  {template.description}
                                </span>
                              )}
                            </TableCell>
                            <TableCell>
                              {filled ? (
                                <Badge variant="success">Preenchido</Badge>
                              ) : (
                                <Badge variant="secondary">
                                  Não preenchido
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell>
                              {/* Ação em todas as linhas: preencher o que falta
                                  ou alterar o que já foi preenchido. Texto à
                                  vista no computador; só o ícone no celular. */}
                              <Button
                                type="button"
                                // O que falta preencher pede ação: cor primária.
                                variant={filled ? "outline" : "default"}
                                size="sm"
                                aria-label={`${filled ? "Alterar" : "Preencher"} ${template.name}`}
                                className="max-sm:size-10 max-sm:p-0"
                                onClick={() =>
                                  setFilling({
                                    id: template.id,
                                    name: template.name,
                                    filled,
                                  })
                                }
                              >
                                {filled ? (
                                  <Pencil aria-hidden="true" />
                                ) : (
                                  <FilePen aria-hidden="true" />
                                )}
                                <span className="max-sm:sr-only">
                                  {filled ? "Alterar" : "Preencher"}
                                </span>
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
              {errors.templates && (
                <p role="alert" className="text-sm text-destructive">
                  {errors.templates}
                </p>
              )}
              {errors.fields && (
                <p role="alert" className="text-sm text-destructive">
                  {errors.fields}
                </p>
              )}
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
          <Button
            type="button"
            variant="outline"
            onClick={handlePreview}
            disabled={pending}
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
          <Button type="submit" disabled={pending}>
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
      {/* Fora do <form>: o envio do form do dialog subiria até este. */}
      <TermFillDialog
        target={filling}
        values={fieldValues}
        onClose={() => setFilling(null)}
        onSave={handleFillSaved}
      />
    </>
  );
}
