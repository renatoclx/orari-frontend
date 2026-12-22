"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Ban, EllipsisVertical, Pencil, RotateCcw, Users } from "lucide-react";
import { toast } from "sonner";
import { setClubActiveAction } from "@/app/(admin)/club-actions";
import {
  benefitText,
  clubTitle,
  priceText,
  subscribersText,
  weekDaysText,
} from "@/components/club/club-text";
import { useCan } from "@/components/layout/Access";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Hint } from "@/components/shared/Hint";
import { ListCard } from "@/components/shared/ListCard";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Club } from "@/types/club";

type RowHandlers = {
  onDeactivate: (club: Club) => void;
  onActivate: (club: Club) => void;
  /** Há uma reativação em andamento. */
  busy: boolean;
};

// Clube não é excluído: só inativado e reativado.
function ClubActions({
  club,
  onDeactivate,
  onActivate,
  busy,
}: { club: Club } & RowHandlers) {
  const canEdit = useCan("club", "edit");
  const canRemove = useCan("club", "remove");
  return (
    <div className="flex shrink-0 items-center gap-1">
      {canEdit && (
        <Hint label={`Alterar ${club.name}`}>
          <Button
            asChild
            variant="ghost"
            size="icon"
            aria-label={`Alterar ${club.name}`}
          >
            <Link href={`/clube/clubes/${club.id}/editar`}>
              <Pencil aria-hidden="true" />
            </Link>
          </Button>
        </Hint>
      )}
      {/* modal={false}: o menu fecha antes do diálogo abrir, sem travar a página. */}
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Hint label={`Mais ações para ${club.name}`}>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Mais ações para ${club.name}`}
            >
              <EllipsisVertical aria-hidden="true" />
            </Button>
          </Hint>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem asChild>
            <Link href={`/clube/assinantes?club=${club.id}`}>
              <Users aria-hidden="true" />
              Ver assinantes
            </Link>
          </DropdownMenuItem>
          {canRemove &&
            (club.isActive ? (
              <DropdownMenuItem onSelect={() => onDeactivate(club)}>
                <Ban aria-hidden="true" />
                Inativar
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem
                disabled={busy}
                onSelect={() => onActivate(club)}
              >
                <RotateCcw aria-hidden="true" />
                Reativar
              </DropdownMenuItem>
            ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

// Um por linha: juntos numa frase, benefícios e preços ficam difíceis de ler.
function Lines({ items }: { items: { id: string; text: string }[] }) {
  return (
    <ul className="space-y-0.5 tabular-nums">
      {items.map((item) => (
        <li key={item.id}>{item.text}</li>
      ))}
    </ul>
  );
}

const benefitsOf = (club: Club) =>
  club.benefits.map((item) => ({ id: item.id, text: benefitText(item) }));
const pricesOf = (club: Club) =>
  club.prices.map((item) => ({ id: item.id, text: priceText(item) }));
const daysOf = (club: Club) => {
  const text = weekDaysText(club.weekDays);
  return text.charAt(0).toUpperCase() + text.slice(1);
};

type ClubListProps = {
  clubs: Club[];
  /** Há busca ou filtro aplicado, para a mensagem de lista vazia. */
  filtered: boolean;
  footer: React.ReactNode;
};

/** Clubes da empresa: tabela no computador, cartões no celular. */
export function ClubList({ clubs, filtered, footer }: ClubListProps) {
  const [deactivating, setDeactivating] = useState<Club | null>(null);
  const [pending, startTransition] = useTransition();

  function setActive(club: Club, isActive: boolean) {
    startTransition(async () => {
      const result = await setClubActiveAction(club.id, isActive);
      if (result.ok) {
        toast.success(isActive ? "Clube reativado." : "Clube inativado.", {
          description: club.name,
        });
        setDeactivating(null);
        return;
      }
      toast.error(
        isActive ? "O clube não foi reativado." : "O clube não foi inativado.",
        { description: result.message },
      );
    });
  }

  const handlers: RowHandlers = {
    onDeactivate: setDeactivating,
    onActivate: (club) => setActive(club, true),
    busy: pending,
  };

  return (
    <ListCard
      columns={[
        "Nome",
        "Incluso",
        "Dias",
        "Preços",
        "Assinantes",
        "Status",
        "Ações",
      ]}
      emptyMessage={
        clubs.length > 0
          ? undefined
          : filtered
            ? "Nenhum clube com esse filtro."
            : "Você ainda não tem clubes."
      }
      footer={footer}
      cards={clubs.map((club) => (
        <li key={club.id} className="space-y-1 p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="font-medium">{club.name}</p>
            <ClubActions club={club} {...handlers} />
          </div>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
            <dt className="text-muted-foreground">Incluso</dt>
            <dd>
              <Lines items={benefitsOf(club)} />
            </dd>
            <dt className="text-muted-foreground">Dias</dt>
            <dd>{daysOf(club)}</dd>
            <dt className="text-muted-foreground">Preços</dt>
            <dd>
              <Lines items={pricesOf(club)} />
            </dd>
            <dt className="text-muted-foreground">Assinantes</dt>
            <dd className="tabular-nums">{club.activeSubscribers}</dd>
            <dt className="text-muted-foreground">Status</dt>
            <dd>
              <StatusBadge active={club.isActive} />
            </dd>
          </dl>
        </li>
      ))}
      rows={clubs.map((club) => (
        <tr key={club.id} className="hover:bg-background">
          <td className="px-4 py-3 font-medium">{club.name}</td>
          <td className="px-4 py-3">
            <Lines items={benefitsOf(club)} />
          </td>
          <td className="px-4 py-3">{daysOf(club)}</td>
          <td className="px-4 py-3">
            <Lines items={pricesOf(club)} />
          </td>
          <td className="px-4 py-3 tabular-nums">{club.activeSubscribers}</td>
          <td className="px-4 py-3">
            <StatusBadge active={club.isActive} />
          </td>
          <td className="px-4 py-2">
            <ClubActions club={club} {...handlers} />
          </td>
        </tr>
      ))}
    >
      <ConfirmDialog
        open={deactivating !== null}
        onOpenChange={(open) => !open && setDeactivating(null)}
        title="Inativar clube?"
        description={
          deactivating &&
          `Ninguém mais entra no ${clubTitle(deactivating.name)}. ${
            deactivating.activeSubscribers > 0
              ? `Quem já está continua (${subscribersText(deactivating.activeSubscribers)}).  `
              : ""
          }Dá para reativar depois.`
        }
        confirmLabel="Inativar"
        pendingLabel="Inativando…"
        icon={Ban}
        pending={pending}
        onConfirm={() => deactivating && setActive(deactivating, false)}
      />
    </ListCard>
  );
}
