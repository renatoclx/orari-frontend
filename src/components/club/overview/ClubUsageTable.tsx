import { TriangleAlert } from "lucide-react";
import { shortDate } from "@/components/club/club-text";
import { usageNotes } from "@/components/club/overview/overview-text";
import { ListCard } from "@/components/shared/ListCard";
import type { ClubOverview, ClubUsageByClub } from "@/types/club";
import { formatPrice } from "@/utils/format";

// O destaque é só da comissão acima do pago: ela, sim, sai do caixa. Usar mais
// do que a mensalidade não quer dizer que o clube dê menos do que custa.
function Commissions({ club }: { club: ClubUsageByClub }) {
  if (!club.commissionsAbovePaid) return formatPrice(club.commissions);
  return (
    <span className="inline-flex items-center gap-1.5 font-medium text-destructive dark:text-red-400">
      <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
      {formatPrice(club.commissions)}
    </span>
  );
}

/** Uso por clube, sempre dos últimos 30 dias (screens/clube.md). */
export function ClubUsageTable({ usage }: { usage: ClubOverview["usage"] }) {
  const notes = usage.clubs.map((club) => ({
    id: club.clubId,
    ...usageNotes(club),
  }));
  const hasNotes = notes.some(({ alert, missing }) => alert || missing);

  return (
    <ListCard
      toolbar={
        <div className="space-y-1 border-b border-border px-4 py-3">
          <h2 className="font-semibold">
            Uso por clube nos últimos 30 dias
            <span className="font-normal text-muted-foreground tabular-nums">
              , de {shortDate(usage.from)} a {shortDate(usage.to)}
            </span>
          </h2>
          <p className="text-sm text-muted-foreground">
            Não muda com o período. No adiantado, conta o valor de um mês.
          </p>
        </div>
      }
      scrollLabel="Uso por clube"
      columns={[
        "Clube",
        "Assinantes",
        "Pagaram",
        "Visitas",
        "Se fosse avulso",
        "Comissões",
      ]}
      emptyMessage={
        usage.clubs.length > 0
          ? undefined
          : "Nenhum assinante nos últimos 30 dias."
      }
      rows={usage.clubs.map((club) => (
        <tr key={club.clubId} className="tabular-nums">
          <td className="px-4 py-3 font-medium">{club.clubName}</td>
          <td className="px-4 py-3">{club.subscribers}</td>
          <td className="px-4 py-3 whitespace-nowrap">
            {formatPrice(club.paid)}
          </td>
          <td className="px-4 py-3">{club.visits}</td>
          <td className="px-4 py-3 whitespace-nowrap">
            {formatPrice(club.regularValue)}
          </td>
          <td className="px-4 py-3 whitespace-nowrap">
            <Commissions club={club} />
          </td>
        </tr>
      ))}
      cards={usage.clubs.map((club) => (
        <li key={club.clubId} className="space-y-1 p-4">
          <p className="font-medium">{club.clubName}</p>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm tabular-nums">
            <dt className="text-muted-foreground">Assinantes</dt>
            <dd>{club.subscribers}</dd>
            <dt className="text-muted-foreground">Pagaram</dt>
            <dd>{formatPrice(club.paid)}</dd>
            <dt className="text-muted-foreground">Visitas</dt>
            <dd>{club.visits}</dd>
            <dt className="text-muted-foreground">Se fosse avulso</dt>
            <dd>{formatPrice(club.regularValue)}</dd>
            <dt className="text-muted-foreground">Comissões</dt>
            <dd>
              <Commissions club={club} />
            </dd>
          </dl>
        </li>
      ))}
      footer={
        hasNotes && (
          <ul className="space-y-1 border-t border-border px-4 py-3 text-sm">
            {notes.map(({ id, alert, missing }) => (
              <li key={id} className="space-y-1 empty:hidden">
                {alert && (
                  <p className="text-destructive dark:text-red-400">{alert}</p>
                )}
                {missing && <p className="text-muted-foreground">{missing}</p>}
              </li>
            ))}
          </ul>
        )
      }
    />
  );
}
