"use client";

import { useTransition } from "react";
import { SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import { applySegmentAccessAction } from "@/app/(admin)/subscription-actions";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { companySegmentLabel } from "@/components/subscriptions/subscription-catalog";
import type { CompanySegment } from "@/types/company-segment";

type ApplySegmentAccessDialogProps = {
  open: boolean;
  /** Fechou, tendo aplicado ou não: o que foi salvo antes continua salvo. */
  onClose: () => void;
  company: { id: string; name: string; segment: CompanySegment };
  /** Aviso a mais (ex.: revisar o valor da assinatura). */
  note?: string;
};

/**
 * Pergunta se a empresa passa a ter os acessos e limites do segmento. Nunca é
 * automático: aplicar desfaz os ajustes feitos à mão. Usado ao trocar o
 * segmento (Empresas) e ao salvar a assinatura.
 */
export function ApplySegmentAccessDialog({
  open,
  onClose,
  company,
  note,
}: ApplySegmentAccessDialogProps) {
  const [pending, startTransition] = useTransition();

  function apply() {
    startTransition(async () => {
      const result = await applySegmentAccessAction(company.id);
      if (!result.ok) {
        toast.error("Não foi possível aplicar os acessos.", {
          description: result.message,
        });
        return;
      }
      toast.success("Acessos e limites aplicados.", {
        description: company.name,
      });
      onClose();
    });
  }

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !pending) onClose();
      }}
      title={`Aplicar os acessos do Orari ${companySegmentLabel(company.segment)}?`}
      description={
        <>
          {company.name} passa a ter o que esse segmento inclui (telas e número
          de profissionais). Ajustes feitos à mão para essa empresa serão
          desfeitos.{note && ` ${note}`}
        </>
      }
      confirmLabel="Aplicar"
      pendingLabel="Aplicando…"
      cancelLabel="Agora não"
      pending={pending}
      icon={SlidersHorizontal}
      onConfirm={apply}
    />
  );
}
