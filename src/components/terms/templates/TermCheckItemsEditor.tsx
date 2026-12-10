"use client";

import { Plus, Trash2 } from "lucide-react";
import {
  CHECK_ITEM_MAX,
  MAX_CHECK_ITEMS,
} from "@/components/terms/templates/term-template-validation";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { TermCheckItem } from "@/types/term";

type TermCheckItemsEditorProps = {
  items: TermCheckItem[];
  onChange: (items: TermCheckItem[]) => void;
  error?: string;
};

// Chave estável: o Plano 2 grava a escolha do cliente por ela.
const newItemKey = () => `c_${crypto.randomUUID().slice(0, 8)}`;

/** Itens que o cliente marca ou não ao assinar (ex.: uso de imagem). */
export function TermCheckItemsEditor({
  items,
  onChange,
  error,
}: TermCheckItemsEditorProps) {
  return (
    <div className="space-y-3">
      {items.map((item, index) => (
        <div key={item.key} className="flex items-start gap-2">
          <div className="min-w-0 flex-1 space-y-2">
            <Label htmlFor={`check-${item.key}`}>Item {index + 1}</Label>
            <Textarea
              id={`check-${item.key}`}
              rows={2}
              value={item.label}
              maxLength={CHECK_ITEM_MAX}
              placeholder="Ex.: Autorizo o uso das minhas imagens para fins científicos"
              onChange={(event) =>
                onChange(
                  items.map((current) =>
                    current.key === item.key
                      ? { ...current, label: event.target.value }
                      : current,
                  ),
                )
              }
            />
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="mt-7"
            aria-label={`Excluir o item ${index + 1}`}
            onClick={() =>
              onChange(items.filter((current) => current.key !== item.key))
            }
          >
            <Trash2 aria-hidden="true" />
          </Button>
        </div>
      ))}

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <Button
        id="add-check-item"
        type="button"
        variant="outline"
        disabled={items.length >= MAX_CHECK_ITEMS}
        onClick={() => onChange([...items, { key: newItemKey(), label: "" }])}
      >
        <Plus aria-hidden="true" />
        Adicionar item
      </Button>
    </div>
  );
}
