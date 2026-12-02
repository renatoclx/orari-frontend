"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Info } from "lucide-react";
import {
  listActiveClientPlansAction,
  type ActiveClientPlan,
} from "@/app/(admin)/client-plan-actions";
import { formatDateOnly } from "@/utils/format";

/**
 * Aviso abaixo do campo Cliente da nova contratação: as contratações que ele
 * já tem vigentes. Só informa (o cliente pode ter planos de serviços
 * diferentes); falha na busca não mostra nada.
 */
export function ActiveClientPlansHint({ clientId }: { clientId: string }) {
  // O resultado guarda o cliente a que se refere: outro cliente = nada a mostrar.
  const [loaded, setLoaded] = useState<{
    clientId: string;
    items: ActiveClientPlan[];
  }>();

  useEffect(() => {
    if (!clientId) return;
    let cancelled = false;
    listActiveClientPlansAction(clientId).then((result) => {
      if (!cancelled && result.ok) {
        setLoaded({ clientId, items: result.items });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [clientId]);

  const items = loaded?.clientId === clientId ? loaded.items : [];
  if (!clientId || items.length === 0) return null;

  return (
    <p
      role="status"
      className="flex items-start gap-1.5 text-sm text-muted-foreground"
    >
      <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span>
        {items.length === 1
          ? "Já tem 1 contratação vigente: "
          : `Já tem ${items.length} contratações vigentes: `}
        {items.map((item, index) => (
          <span key={item.id}>
            {index > 0 && "; "}
            {/* Abre em outra aba, para não perder o que já foi preenchido. */}
            <Link
              href={`/pacotes/contratacoes/${item.id}`}
              target="_blank"
              className="font-medium text-foreground underline underline-offset-2"
            >
              {item.planName}
            </Link>{" "}
            até {formatDateOnly(item.endDate)}
          </span>
        ))}
        .
      </span>
    </p>
  );
}
