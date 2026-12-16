"use client";

import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import {
  FIELD_LABEL_MAX,
  MAX_FIELDS,
} from "@/components/terms/templates/term-template-validation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import type { TermField, TermFieldType } from "@/types/term";

type TermFieldsEditorProps = {
  fields: TermField[];
  onChange: (fields: TermField[]) => void;
  /** Quantas vezes o campo aparece no texto (avisa antes de excluir). */
  usesOf: (key: string) => number;
  /** Excluir também tira as etiquetas do campo do texto. */
  onRemove: (key: string) => void;
  error?: string;
};

// Chave estável do campo: o texto guarda a chave, não o nome, para o campo
// poder ser renomeado sem mexer no texto.
const newFieldKey = () => `f_${crypto.randomUUID().slice(0, 8)}`;

/** Campos que o profissional preenche no envio (ex.: Produto, Nº do lote). */
export function TermFieldsEditor({
  fields,
  onChange,
  usesOf,
  onRemove,
  error,
}: TermFieldsEditorProps) {
  const [removing, setRemoving] = useState<TermField | null>(null);

  const update = (key: string, patch: Partial<TermField>) =>
    onChange(
      fields.map((field) =>
        field.key === key ? { ...field, ...patch } : field,
      ),
    );

  function askRemove(field: TermField) {
    // Campo que não está no texto sai direto; o que está pede confirmação.
    if (usesOf(field.key) === 0) onRemove(field.key);
    else setRemoving(field);
  }

  return (
    <div className="space-y-3">
      {fields.map((field, index) => (
        <div
          key={field.key}
          className="space-y-3 rounded-md border border-border p-3"
        >
          <div className="flex items-end gap-2">
            <div className="min-w-0 flex-1 space-y-2">
              <Label htmlFor={`field-${field.key}-label`}>
                Nome do campo {index + 1}
              </Label>
              <Input
                id={`field-${field.key}-label`}
                value={field.label}
                maxLength={FIELD_LABEL_MAX}
                placeholder="Ex.: Produto"
                onChange={(event) =>
                  update(field.key, { label: event.target.value })
                }
              />
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Excluir o campo ${field.label || index + 1}`}
              onClick={() => askRemove(field)}
            >
              <Trash2 aria-hidden="true" />
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <Select
              value={field.type}
              onValueChange={(type) =>
                update(field.key, { type: type as TermFieldType })
              }
            >
              <SelectTrigger
                className="w-36"
                aria-label={`Tipo do campo ${field.label || index + 1}`}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="TEXT">Texto</SelectItem>
                <SelectItem value="DATE">Data</SelectItem>
              </SelectContent>
            </Select>
            <div className="flex items-center gap-2">
              <Switch
                id={`field-${field.key}-required`}
                checked={field.required}
                onCheckedChange={(required) => update(field.key, { required })}
              />
              <Label htmlFor={`field-${field.key}-required`}>Obrigatório</Label>
            </div>
          </div>
        </div>
      ))}

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <Button
        id="add-field"
        type="button"
        variant="outline"
        disabled={fields.length >= MAX_FIELDS}
        onClick={() =>
          onChange([
            ...fields,
            { key: newFieldKey(), label: "", type: "TEXT", required: true },
          ])
        }
      >
        <Plus aria-hidden="true" />
        Adicionar campo
      </Button>

      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => !open && setRemoving(null)}
        title="Excluir campo?"
        description={`Este campo aparece ${removing ? usesOf(removing.key) : 0} ${
          removing && usesOf(removing.key) === 1 ? "vez" : "vezes"
        } no texto. Excluir o campo tira essas etiquetas do texto.`}
        confirmLabel="Excluir"
        pendingLabel="Excluindo…"
        pending={false}
        destructive
        icon={Trash2}
        onConfirm={() => {
          if (removing) onRemove(removing.key);
          setRemoving(null);
        }}
      />
    </div>
  );
}
