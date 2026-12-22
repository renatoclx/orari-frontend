"use client";

import Link from "next/link";
import { useState } from "react";
import { Ban, Download, EllipsisVertical, Eye, Undo2 } from "lucide-react";
import { Hint } from "@/components/shared/Hint";
import { ListCard } from "@/components/shared/ListCard";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  TermReasonDialog,
  type TermReasonKind,
} from "@/components/terms/documents/TermReasonDialog";
import { TermStatusBadge } from "@/components/terms/documents/TermStatusBadge";
import { downloadTermPdf } from "@/components/terms/documents/term-pdf";
import {
  canCancelTerm,
  canRevokeTerm,
  formatTermDateTime,
} from "@/components/terms/documents/term-status";
import type { TermListItem } from "@/types/term-document";

type TermListProps = {
  terms: TermListItem[];
  timeZone: string;
  /** "Exclui/Inativa" liberado: cancelar e registrar revogação. */
  canRemove: boolean;
  /** Há filtro aplicado, para a mensagem de lista vazia. */
  filtered: boolean;
  footer: React.ReactNode;
};

type Pending = { term: TermListItem; kind: TermReasonKind } | null;

// Coluna Ações: "Visualizar" em destaque; o resto no menu de três pontos.
function TermActions({
  term,
  canRemove,
  onReason,
}: {
  term: TermListItem;
  canRemove: boolean;
  onReason: (kind: TermReasonKind) => void;
}) {
  const showCancel = canRemove && canCancelTerm(term.status);
  const showRevoke = canRemove && canRevokeTerm(term.status);
  const hasMenu = term.pdfReady || showCancel || showRevoke;

  return (
    <div className="flex shrink-0 items-center justify-start gap-1">
      <Hint label={`Visualizar ${term.title}`}>
        <Button
          asChild
          variant="ghost"
          size="icon"
          aria-label={`Visualizar ${term.title}`}
        >
          <Link href={`/termos/${term.id}`}>
            <Eye aria-hidden="true" />
          </Link>
        </Button>
      </Hint>

      {hasMenu && (
        // modal={false}: o menu fecha antes do diálogo abrir, sem travar a página.
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <Hint label={`Mais ações para ${term.title}`}>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Mais ações para ${term.title}`}
              >
                <EllipsisVertical aria-hidden="true" />
              </Button>
            </Hint>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {term.pdfReady && (
              <DropdownMenuItem onSelect={() => downloadTermPdf(term.id)}>
                <Download aria-hidden="true" />
                Baixar
              </DropdownMenuItem>
            )}
            {showCancel && (
              <DropdownMenuItem onSelect={() => onReason("cancel")}>
                <Ban aria-hidden="true" />
                Cancelar
              </DropdownMenuItem>
            )}
            {showRevoke && (
              <DropdownMenuItem onSelect={() => onReason("revoke")}>
                <Undo2 aria-hidden="true" />
                Registrar revogação
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}

/** Termos enviados: tabela (computador) ou lista empilhada (celular). */
export function TermList({
  terms,
  timeZone,
  canRemove,
  filtered,
  footer,
}: TermListProps) {
  const [pending, setPending] = useState<Pending>(null);
  const actions = (term: TermListItem) => (
    <TermActions
      term={term}
      canRemove={canRemove}
      onReason={(kind) => setPending({ term, kind })}
    />
  );

  return (
    <ListCard
      columns={[
        "Documento",
        "Cliente",
        "Profissional",
        "Enviado em",
        "Situação",
        "Ações",
      ]}
      emptyMessage={
        terms.length === 0
          ? filtered
            ? "Nenhum documento encontrado para o filtro."
            : "Nenhum documento enviado ainda."
          : undefined
      }
      cards={terms.map((term) => (
        <li key={term.id} className="space-y-1 p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="font-medium">{term.title}</p>
            {actions(term)}
          </div>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-sm">
            <dt className="text-muted-foreground">Cliente</dt>
            <dd>{term.client.name}</dd>
            <dt className="text-muted-foreground">Profissional</dt>
            <dd>{term.professional.name}</dd>
            <dt className="text-muted-foreground">Enviado em</dt>
            <dd className="tabular-nums">
              {formatTermDateTime(term.sentAt, timeZone)}
            </dd>
            <dt className="text-muted-foreground">Situação</dt>
            <dd>
              <TermStatusBadge status={term.status} />
            </dd>
          </dl>
        </li>
      ))}
      rows={terms.map((term) => (
        <tr key={term.id} className="hover:bg-background">
          <td className="px-4 py-3 font-medium">{term.title}</td>
          <td className="px-4 py-3">{term.client.name}</td>
          <td className="px-4 py-3">{term.professional.name}</td>
          <td className="px-4 py-3 whitespace-nowrap tabular-nums">
            {formatTermDateTime(term.sentAt, timeZone)}
          </td>
          <td className="px-4 py-3">
            <TermStatusBadge status={term.status} />
          </td>
          <td className="px-4 py-2">{actions(term)}</td>
        </tr>
      ))}
      footer={footer}
    >
      <TermReasonDialog
        term={pending?.term ?? null}
        kind={pending?.kind ?? "cancel"}
        onClose={() => setPending(null)}
      />
    </ListCard>
  );
}
