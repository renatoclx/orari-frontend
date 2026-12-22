"use client";

import { ArrowLeft, UserPlus, Users } from "lucide-react";
import { subscribersText } from "@/components/club/club-text";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type ApplyToCurrentDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subscribers: number;
  pending: boolean;
  onChoose: (applyToCurrent: boolean) => void;
};

/** Ao mudar um clube com assinantes: a mudança vale também para eles? */
export function ApplyToCurrentDialog({
  open,
  onOpenChange,
  subscribers,
  pending,
  onChoose,
}: ApplyToCurrentDialogProps) {
  const count = subscribersText(subscribers);
  return (
    <Dialog open={open} onOpenChange={(next) => !pending && onOpenChange(next)}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            Mudar também para {subscribers === 1 ? "o" : "os"} {count}?
          </DialogTitle>
          <DialogDescription>
            Para quem já assina, nada muda na hora.
          </DialogDescription>
        </DialogHeader>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>Mensal: muda no próximo mês.</li>
          <li>Adiantado: muda quando acabar o prazo já pago.</li>
        </ul>
        <p className="rounded-control bg-muted px-3 py-2 text-sm">
          O Orari não avisa os clientes. Fale com eles antes.
        </p>
        <div className="grid gap-2">
          <Button
            className="h-auto min-h-12 whitespace-normal"
            disabled={pending}
            onClick={() => onChoose(true)}
          >
            <Users aria-hidden="true" />
            {pending ? "Salvando…" : "Mudar para todos"}
          </Button>
          <Button
            variant="outline"
            className="h-auto min-h-12 whitespace-normal"
            disabled={pending}
            onClick={() => onChoose(false)}
          >
            <UserPlus aria-hidden="true" />
            Só para quem entrar agora
          </Button>
          <Button
            variant="ghost"
            disabled={pending}
            onClick={() => onOpenChange(false)}
          >
            <ArrowLeft aria-hidden="true" />
            Voltar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
