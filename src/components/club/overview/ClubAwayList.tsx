import Link from "next/link";
import { Eye, MessageCircle } from "lucide-react";
import { daysText } from "@/components/club/club-text";
import { firstName } from "@/components/club/coverage-text";
import { whatsAppLink } from "@/components/portal-access/portal-access";
import { Hint } from "@/components/shared/Hint";
import { ListCard } from "@/components/shared/ListCard";
import { PersonAvatar } from "@/components/shared/PersonAvatar";
import { Button } from "@/components/ui/button";
import type { ClubAwayMember } from "@/types/club";
import { formatDateOnly } from "@/utils/format";
import { toDateString } from "@/utils/time";

type ClubAwayListProps = {
  members: ClubAwayMember[];
  timeZone: string;
  /** Sem a tela de clientes liberada, o histórico não abre. */
  canSeeClients: boolean;
  footer: React.ReactNode;
};

/** Quem está sumindo: os próximos a cancelar, do mais sumido ao menos. */
export function ClubAwayList({
  members,
  timeZone,
  canSeeClients,
  footer,
}: ClubAwayListProps) {
  const lastVisit = ({ lastVisitAt }: ClubAwayMember) =>
    lastVisitAt
      ? formatDateOnly(toDateString(new Date(lastVisitAt), timeZone))
      : "Nunca veio";

  // O WhatsApp abre a conversa da empresa; o Orari não envia nada.
  const actions = ({ client }: ClubAwayMember) => (
    <div className="flex shrink-0 items-center gap-1">
      {client.phone && (
        <Hint label="Chamar no WhatsApp">
          <Button variant="ghost" size="icon" asChild>
            <a
              href={whatsAppLink(
                client.phone,
                `Olá, ${firstName(client.name)}!`,
              )}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Chamar ${client.name} no WhatsApp`}
            >
              <MessageCircle aria-hidden="true" />
            </a>
          </Button>
        </Hint>
      )}
      {canSeeClients && (
        <Hint label={`Ver o clube de ${client.name}`}>
          <Button variant="ghost" size="icon" asChild>
            <Link
              href={`/clientes/${client.id}?aba=clube`}
              aria-label={`Ver o clube de ${client.name}`}
            >
              <Eye aria-hidden="true" />
            </Link>
          </Button>
        </Hint>
      )}
    </div>
  );

  const person = ({ client }: ClubAwayMember) => (
    <div className="flex min-w-0 items-center gap-3">
      <PersonAvatar name={client.name} photoUrl={client.photoUrl} />
      <span className="font-medium">{client.name}</span>
    </div>
  );

  return (
    <ListCard
      toolbar={
        <div className="space-y-1 border-b border-border px-4 py-3">
          <h2 className="font-semibold">Quem está sumindo</h2>
          <p className="text-sm text-muted-foreground">
            Sem vir há 30 dias e sem horário marcado.
          </p>
        </div>
      }
      scrollLabel="Quem está sumindo"
      columns={["Cliente", "Clube", "Última visita", "Sem vir há", "Ações"]}
      emptyMessage={
        members.length > 0 ? undefined : "Ninguém sumindo por enquanto."
      }
      rows={members.map((member) => (
        <tr
          key={member.subscriptionId}
          className="tabular-nums hover:bg-background"
        >
          <td className="px-4 py-3">{person(member)}</td>
          <td className="px-4 py-3">{member.clubName}</td>
          <td className="px-4 py-3 whitespace-nowrap">{lastVisit(member)}</td>
          <td className="px-4 py-3 whitespace-nowrap">
            {daysText(member.daysAway)}
          </td>
          <td className="px-4 py-2">{actions(member)}</td>
        </tr>
      ))}
      cards={members.map((member) => (
        <li key={member.subscriptionId} className="space-y-2 p-4">
          <div className="flex items-center justify-between gap-3">
            {person(member)}
            {actions(member)}
          </div>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm tabular-nums">
            <dt className="text-muted-foreground">Clube</dt>
            <dd>{member.clubName}</dd>
            <dt className="text-muted-foreground">Última visita</dt>
            <dd>{lastVisit(member)}</dd>
            <dt className="text-muted-foreground">Sem vir há</dt>
            <dd>{daysText(member.daysAway)}</dd>
          </dl>
        </li>
      ))}
      footer={footer}
    />
  );
}
