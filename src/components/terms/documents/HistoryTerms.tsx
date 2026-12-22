import Link from "next/link";
import { Eye, Send } from "lucide-react";
import { ListCard } from "@/components/shared/ListCard";
import { Hint } from "@/components/shared/Hint";
import { TermStatusBadge } from "@/components/terms/documents/TermStatusBadge";
import { formatTermDateTime } from "@/components/terms/documents/term-status";
import { Button } from "@/components/ui/button";
import type { TermListItem } from "@/types/term-document";

type HistoryTermsProps = {
  clientId: string;
  /** "Cria" liberado e cliente ativo: mostra o botão de enviar. */
  canSend: boolean;
  terms: TermListItem[];
  timeZone: string;
  footer: React.ReactNode;
};

/** Termos do cliente, na aba "Termos" do histórico (a gestão fica em /termos). */
export function HistoryTerms({
  clientId,
  canSend,
  terms,
  timeZone,
  footer,
}: HistoryTermsProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      {canSend && (
        <div className="flex justify-end">
          <Button asChild className="max-sm:w-full">
            <Link href={`/termos/enviar?cliente=${clientId}`}>
              <Send aria-hidden="true" />
              Enviar documentos
            </Link>
          </Button>
        </div>
      )}
      <ListCard
        columns={[
          "Documento",
          "Profissional",
          "Enviado em",
          "Situação",
          "Ações",
        ]}
        emptyMessage={
          terms.length === 0
            ? "Nenhum documento enviado a este cliente."
            : undefined
        }
        cards={terms.map((term) => (
          <li key={term.id} className="space-y-1 p-4 text-sm">
            <p className="font-medium">
              <Link href={`/termos/${term.id}`} className="hover:underline">
                {term.title}
              </Link>
            </p>
            <p className="text-muted-foreground tabular-nums">
              {term.professional.name} ·{" "}
              {formatTermDateTime(term.sentAt, timeZone)}
            </p>
            <TermStatusBadge status={term.status} />
          </li>
        ))}
        rows={terms.map((term) => (
          <tr key={term.id}>
            <td className="px-4 py-3 font-medium">{term.title}</td>
            <td className="px-4 py-3">{term.professional.name}</td>
            <td className="px-4 py-3 whitespace-nowrap tabular-nums">
              {formatTermDateTime(term.sentAt, timeZone)}
            </td>
            <td className="px-4 py-3">
              <TermStatusBadge status={term.status} />
            </td>
            <td className="px-4 py-2">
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
            </td>
          </tr>
        ))}
        footer={footer}
      />
    </div>
  );
}
