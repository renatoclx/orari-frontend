"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Eye, Info, Plus, Save, X } from "lucide-react";
import { toast } from "sonner";
import {
  createTermTemplateAction,
  updateTermTemplateAction,
} from "@/app/(admin)/term-template-actions";
import { TermEditor } from "@/components/terms/editor/TermEditor";
import {
  countFieldUses,
  emptyTermDoc,
  removeFieldPlaceholders,
} from "@/components/terms/term-content";
import { TermCheckItemsEditor } from "@/components/terms/templates/TermCheckItemsEditor";
import { TermFieldsEditor } from "@/components/terms/templates/TermFieldsEditor";
import { TermPreviewDialog } from "@/components/terms/templates/TermPreviewDialog";
import {
  DESCRIPTION_MAX,
  hasErrors,
  NAME_MAX,
  SUBTITLE_MAX,
  TITLE_MAX,
  validateTermTemplateForm,
  type TermTemplateFormErrors,
  type TermTemplateFormValues,
} from "@/components/terms/templates/term-template-validation";
import { FormField } from "@/components/shared/FormField";
import { FormFooter } from "@/components/shared/FormFooter";
import { FormSection } from "@/components/shared/FormSection";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { TermTemplateItem } from "@/types/term";

const BASE_PATH = "/termos/modelos";

function initialValues(template?: TermTemplateItem): TermTemplateFormValues {
  const version = template?.currentVersion;
  return {
    name: template?.name ?? "",
    description: template?.description ?? "",
    title: version?.title ?? "",
    subtitle: version?.subtitle ?? "",
    body: version?.body ?? emptyTermDoc(),
    fields: version?.fields ?? [],
    checkItems: version?.checkItems ?? [],
  };
}

// Ordem da tela, para levar o foco ao primeiro erro.
const ERROR_TARGETS: [keyof TermTemplateFormErrors, string][] = [
  ["name", "term-name"],
  ["title", "term-title"],
  ["body", "term-body"],
  ["fields", "add-field"],
  ["checkItems", "add-check-item"],
];

/**
 * Cadastro e alteração de modelo de termo (página): à esquerda os dados e o
 * texto; à direita os campos do atendimento e os itens de marcar. Mudar o
 * conteúdo cria uma nova versão; renomear não.
 */
export function TermTemplateForm({
  template,
}: {
  template?: TermTemplateItem;
}) {
  const router = useRouter();
  const editing = template !== undefined;
  const [values, setValues] = useState(() => initialValues(template));
  const [errors, setErrors] = useState<TermTemplateFormErrors>({});
  const [previewing, setPreviewing] = useState(false);
  const [pending, startTransition] = useTransition();

  function set<K extends keyof TermTemplateFormValues>(
    field: K,
    value: TermTemplateFormValues[K],
  ) {
    setValues((current) => ({ ...current, [field]: value }));
    // Os campos dependem do texto (precisam aparecer nele): limpa os dois.
    setErrors((current) => ({
      ...current,
      [field]: undefined,
      ...((field === "body" || field === "fields") && { fields: undefined }),
    }));
  }

  // Excluir um campo também tira as etiquetas dele do texto.
  function removeField(key: string) {
    setValues((current) => ({
      ...current,
      fields: current.fields.filter((field) => field.key !== key),
      body: removeFieldPlaceholders(current.body, key),
    }));
    setErrors((current) => ({ ...current, fields: undefined }));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validateTermTemplateForm(values);
    setErrors(found);
    if (hasErrors(found)) {
      const target = ERROR_TARGETS.find(([field]) => found[field]);
      if (target) {
        const element = document.getElementById(target[1]);
        // O editor é um contenteditable dentro do bloco: foca ele.
        (
          element?.querySelector<HTMLElement>("[contenteditable]") ?? element
        )?.focus();
      }
      return;
    }

    startTransition(async () => {
      const result = template
        ? await updateTermTemplateAction(template.id, values)
        : await createTermTemplateAction(values);

      if (result.ok) {
        toast.success(editing ? "Modelo atualizado." : "Modelo cadastrado.", {
          description: values.name.trim(),
        });
        router.push(BASE_PATH);
        return;
      }
      if (result.field === "name") {
        setErrors({ name: result.message });
        document.getElementById("term-name")?.focus();
      }
      toast.error(
        editing
          ? "Não foi possível atualizar o modelo."
          : "Não foi possível cadastrar o modelo.",
        { description: result.message },
      );
    });
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="flex min-h-0 flex-1 flex-col rounded-card border border-border bg-card"
    >
      {/* relative: os inputs escondidos do Radix (Switch e Select) ficam presos aqui. */}
      <div className="relative min-h-0 flex-1 overflow-auto p-4 md:p-6">
        <div className="space-y-6">
          {editing && (
            <p
              role="note"
              className="flex items-start gap-2 rounded-control border border-border bg-muted px-3 py-2 text-sm"
            >
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              Mudar o título, o texto, os campos ou os itens cria a versão{" "}
              {template.currentVersion.version + 1} do modelo e vale para os
              próximos envios; os documentos já enviados não mudam.
            </p>
          )}

          {/* Dados do modelo e, abaixo, campos e itens em duas colunas; o texto
              fica por último, na largura toda (usa os campos criados acima). */}
          <div className="grid gap-x-12 gap-y-5 md:grid-cols-2">
            <FormField
              id="term-name"
              label="Nome do modelo"
              required
              error={errors.name}
            >
              <Input
                id="term-name"
                value={values.name}
                maxLength={NAME_MAX}
                onChange={(event) => set("name", event.target.value)}
                autoComplete="off"
                placeholder="Ex.: TCLE Toxina botulínica"
                aria-invalid={errors.name ? true : undefined}
                autoFocus={!editing}
              />
            </FormField>
            <FormField id="term-description" label="Descrição">
              <Input
                id="term-description"
                value={values.description}
                maxLength={DESCRIPTION_MAX}
                onChange={(event) => set("description", event.target.value)}
                placeholder="Para que serve este modelo"
              />
            </FormField>
            <FormField
              id="term-title"
              label="Título do documento"
              required
              error={errors.title}
            >
              <Input
                id="term-title"
                value={values.title}
                maxLength={TITLE_MAX}
                onChange={(event) => set("title", event.target.value)}
                placeholder="Ex.: Termo de consentimento para aplicação de toxina botulínica"
                aria-invalid={errors.title ? true : undefined}
              />
            </FormField>
            <FormField id="term-subtitle" label="Subtítulo">
              <Input
                id="term-subtitle"
                value={values.subtitle}
                maxLength={SUBTITLE_MAX}
                onChange={(event) => set("subtitle", event.target.value)}
                placeholder="Ex.: Ficha de atendimento e exame físico: aplicação TBA"
                aria-describedby="term-subtitle-help"
              />
              <p
                id="term-subtitle-help"
                className="text-xs text-muted-foreground"
              >
                Aparece no cabeçalho, abaixo do nome da empresa.
              </p>
            </FormField>
          </div>

          <div className="grid gap-x-12 md:grid-cols-2">
            <FormSection
              title="Campos do atendimento"
              description="Preenchidos pelo profissional no envio (ex.: produto, lote, data do retorno)"
              defaultOpen
            >
              <TermFieldsEditor
                fields={values.fields}
                onChange={(fields) => set("fields", fields)}
                usesOf={(key) => countFieldUses(values.body, key)}
                onRemove={removeField}
                error={errors.fields}
              />
            </FormSection>
            <FormSection
              title="Itens de marcar"
              description="O cliente marca ou não ao assinar, como a autorização de uso de imagem"
              defaultOpen
            >
              <TermCheckItemsEditor
                items={values.checkItems}
                onChange={(checkItems) => set("checkItems", checkItems)}
                error={errors.checkItems}
              />
            </FormSection>
          </div>
          <div id="term-body" className="space-y-2">
            <Label id="term-body-label">
              <span>
                Texto do documento
                <span className="ml-0.5 text-destructive" aria-hidden="true">
                  *
                </span>
              </span>
            </Label>
            <p className="text-xs text-muted-foreground">
              Use &quot;Inserir campo&quot; para colocar dados do cliente, da
              empresa ou do atendimento; eles são preenchidos no envio.
            </p>
            <TermEditor
              value={values.body}
              onChange={(body) => set("body", body)}
              fields={values.fields}
              invalid={Boolean(errors.body)}
              labelledBy="term-body-label"
            />
            {errors.body && (
              <p role="alert" className="text-sm text-destructive">
                {errors.body}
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
          onClick={() => setPreviewing(true)}
        >
          <Eye aria-hidden="true" />
          Pré-visualizar
        </Button>
        <Button asChild variant="outline">
          <Link href={BASE_PATH}>
            <X aria-hidden="true" />
            Cancelar
          </Link>
        </Button>
        <Button type="submit" disabled={pending}>
          {editing ? <Save aria-hidden="true" /> : <Plus aria-hidden="true" />}
          {editing
            ? pending
              ? "Salvando…"
              : "Salvar alterações"
            : pending
              ? "Cadastrando…"
              : "Cadastrar"}
        </Button>
      </FormFooter>

      <TermPreviewDialog
        open={previewing}
        onOpenChange={setPreviewing}
        version={values}
      />
    </form>
  );
}
