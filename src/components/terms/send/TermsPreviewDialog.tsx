"use client";

import { Square, X } from "lucide-react";
import { TermContent } from "@/components/terms/TermContent";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { TermPreviewItem } from "@/types/term-document";

type TermsPreviewDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: TermPreviewItem[];
};

// Os termos como o cliente vai ler, já com os dados reais; nada foi gravado.
export function TermsPreviewDialog({
  open,
  onOpenChange,
  items,
}: TermsPreviewDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Pré-visualização</DialogTitle>
          <DialogDescription>
            É assim que o cliente vai ler. Nada foi enviado ainda.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-6">
          {items.map((item) => (
            <article
              key={item.templateId}
              className="space-y-3 border-t border-border pt-4 first:border-t-0 first:pt-0"
            >
              {item.subtitle && (
                <p className="text-xs text-muted-foreground">{item.subtitle}</p>
              )}
              <h3 className="text-lg font-semibold text-balance">
                {item.title}
              </h3>
              <TermContent doc={item.body} />
              {item.checkItems.length > 0 && (
                <ul className="space-y-2 border-t border-border pt-3 text-sm">
                  {item.checkItems.map((check) => (
                    <li key={check.key} className="flex items-start gap-2">
                      {/* Desmarcado: quem marca é o cliente, ao assinar. */}
                      <Square
                        className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <span>{check.label}</span>
                    </li>
                  ))}
                </ul>
              )}
            </article>
          ))}
        </div>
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
