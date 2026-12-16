import { Badge } from "@/components/ui/badge";
import {
  TERM_STATUS_LABELS,
  termStatusVariant,
} from "@/components/terms/documents/term-status";
import type { TermStatus } from "@/types/term-document";

/** Selo da situação do termo (cores e textos em term-status.ts). */
export function TermStatusBadge({ status }: { status: TermStatus }) {
  return (
    <Badge variant={termStatusVariant(status)}>
      {TERM_STATUS_LABELS[status]}
    </Badge>
  );
}
