"use client";

import { Square, X } from "lucide-react";
import { TermContent } from "@/components/terms/TermContent";
import { fillForPreview } from "@/components/terms/term-content";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { TermCheckItem, TermDoc, TermField } from "@/types/term";

type PreviewContent = {
  title: string;
  subtitle: string | null;
  body: TermDoc;
  fields: TermField[];
  checkItems: TermCheckItem[];
};

/** O termo como o cliente vai ler, com dados de exemplo no lugar dos reais. */
export function TermPreview({ version }: { version: PreviewContent }) {
  return (
    <article className="space-y-3">
      <DialogHeader>
        {version.subtitle && (
          <p className="text-xs text-muted-foreground">{version.subtitle}</p>
        )}
        <DialogTitle className="text-balance">
          {version.title || "Sem título"}
        </DialogTitle>
        <DialogDescription>Exemplo com dados fictícios.</DialogDescription>
      </DialogHeader>
      <TermContent doc={fillForPreview(version.body, version.fields)} />
      {version.checkItems.length > 0 && (
        <ul className="space-y-2 border-t border-border pt-3 text-sm">
          {version.checkItems.map((item) => (
            <li key={item.key} className="flex items-start gap-2">
              {/* Desmarcado: quem marca é o cliente, ao assinar. */}
              <Square
                className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
              <span>{item.label || "Item sem texto"}</span>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}

type TermPreviewDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  version: PreviewContent;
};

export function TermPreviewDialog({
  open,
  onOpenChange,
  version,
}: TermPreviewDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-auto sm:max-w-2xl">
        {open && <TermPreview version={version} />}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            <X aria-hidden="true" />
            Fechar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
