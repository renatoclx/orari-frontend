"use client";

import { useState } from "react";
import {
  Ban,
  EllipsisVertical,
  Eye,
  HandCoins,
  Replace,
  TriangleAlert,
} from "lucide-react";
import { CancelSubscriptionDialog } from "@/components/club/CancelSubscriptionDialog";
import { ChangeClubDialog } from "@/components/club/ChangeClubDialog";
import {
  balanceText,
  changeLabel,
  renewalText,
  shortDate,
} from "@/components/club/club-text";
import { ClubSubscriptionBadge } from "@/components/club/ClubSubscriptionBadge";
import { SettleClubDialog } from "@/components/club/SettleClubDialog";
import { SubscriptionDetailsDialog } from "@/components/club/SubscriptionDetailsDialog";
import { isOpenSubscription } from "@/components/club/subscription-rules";
import { useCan } from "@/components/layout/Access";
import { EmptyValue } from "@/components/shared/EmptyValue";
import { Hint } from "@/components/shared/Hint";
import { ListCard } from "@/components/shared/ListCard";
import { PersonAvatar } from "@/components/shared/PersonAvatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Club, ClubSubscription } from "@/types/club";
import type { PaymentMethodItem } from "@/types/payment-method";
import { formatPrice } from "@/utils/format";

type DialogKind = "details" | "settle" | "change" | "cancel";
type OpenDialog = (kind: DialogKind, item: ClubSubscription) => void;

function SubscriptionActions({
  item,
  onOpen,
}: {
  item: ClubSubscription;
  onOpen: OpenDialog;
}) {
  const canEdit = useCan("club", "edit");
  const canRemove = useCan("club", "remove");
  // A baixa usa a rota das comandas: a API exige essa permissão.
  const canSettle = useCan("tabs", "edit");
  const { name } = item.client;
  return (
    <div className="flex shrink-0 items-center gap-1">
      {canSettle && item.openPayment && (
        <Button size="sm" onClick={() => onOpen("settle", item)}>
          <HandCoins aria-hidden="true" />
          Receber
        </Button>
      )}
      <Hint label={`Ver a assinatura de ${name}`}>
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Ver a assinatura de ${name}`}
          onClick={() => onOpen("details", item)}
        >
          <Eye aria-hidden="true" />
        </Button>
      </Hint>
      {isOpenSubscription(item) && (canEdit || canRemove) && (
        // modal={false}: o menu fecha antes do diálogo abrir, sem travar a página.
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <Hint label={`Mais ações para ${name}`}>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Mais ações para ${name}`}
              >
                <EllipsisVertical aria-hidden="true" />
              </Button>
            </Hint>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {canEdit && (
              <DropdownMenuItem onSelect={() => onOpen("change", item)}>
                <Replace aria-hidden="true" />
                {changeLabel(item)}
              </DropdownMenuItem>
            )}
            {canRemove && (
              <DropdownMenuItem onSelect={() => onOpen("cancel", item)}>
                <Ban aria-hidden="true" />
                Cancelar assinatura
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}

function Attention({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-start gap-1.5 text-xs text-destructive dark:text-red-400">
      <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

// Badge da situação e, embaixo, o que pede atenção.
function Situation({ item }: { item: ClubSubscription }) {
  return (
    <div className="space-y-1">
      <ClubSubscriptionBadge status={item.status} />
      {item.suggestCancel && <Attention>Suspensa há mais de 30 dias</Attention>}
      {item.endsSoon && (
        <Attention>Está acabando e não renova sozinha</Attention>
      )}
      {item.pendingChange && (
        <p className="text-xs text-muted-foreground">
          Troca para {item.pendingChange.clubName} em{" "}
          {shortDate(item.pendingChange.validFrom)}
        </p>
      )}
    </div>
  );
}

function Balances({ item }: { item: ClubSubscription }) {
  // Sem uso possível, o saldo só confundiria.
  if (
    item.balances.length === 0 ||
    item.status === "SUSPENDED" ||
    item.status === "ENDED" ||
    item.status === "AWAITING_PAYMENT"
  ) {
    return <EmptyValue>{null}</EmptyValue>;
  }
  return (
    <ul className="space-y-0.5 tabular-nums">
      {item.balances.map((balance) => (
        <li key={balance.benefitId}>
          {balance.label}: {balanceText(balance)}
        </li>
      ))}
    </ul>
  );
}

function OpenPayment({ item }: { item: ClubSubscription }) {
  if (!item.openPayment) {
    // Encerrada não tem o que pagar: "Em dia" sugeriria que continua.
    return item.status === "ENDED" ? (
      <EmptyValue>{null}</EmptyValue>
    ) : (
      <>Em dia</>
    );
  }
  const { amount, dueDate, isOverdue } = item.openPayment;
  return (
    <span className="tabular-nums">
      {formatPrice(amount)}
      {dueDate && (
        <span
          className={`block text-xs ${isOverdue ? "text-destructive dark:text-red-400" : "text-muted-foreground"}`}
        >
          {isOverdue ? "Venceu" : "Vence"} em {shortDate(dueDate)}
        </span>
      )}
    </span>
  );
}

const billingText = (item: ClubSubscription) =>
  item.billing === "MONTHLY"
    ? `Mensal, ${formatPrice(item.monthlyPrice)}`
    : `Adiantado, ${item.months} meses`;

type SubscriptionListProps = {
  items: ClubSubscription[];
  /** Clubes ativos, para a troca. */
  clubs: Club[];
  /** Métodos de pagamento ativos. */
  methods: PaymentMethodItem[];
  toleranceDays: number;
  timeZone: string;
  /** Hoje no fuso da empresa, "aaaa-mm-dd". */
  today: string;
  filtered: boolean;
  footer: React.ReactNode;
};

/** Assinantes: tabela no computador, cartões no celular. */
export function SubscriptionList({
  items,
  clubs,
  methods,
  toleranceDays,
  timeZone,
  today,
  filtered,
  footer,
}: SubscriptionListProps) {
  // O item fica guardado ao fechar: o título não muda durante a animação.
  const [current, setCurrent] = useState<{
    kind: DialogKind;
    item: ClubSubscription;
  } | null>(null);
  const [open, setOpen] = useState(false);
  const onOpen: OpenDialog = (kind, item) => {
    setCurrent({ kind, item });
    setOpen(true);
  };
  const dialog = (kind: DialogKind) => ({
    item: current?.item ?? null,
    open: open && current?.kind === kind,
    onOpenChange: setOpen,
  });

  return (
    <ListCard
      columns={[
        "Cliente",
        "Clube",
        "Situação",
        "Ainda tem",
        "Renovação",
        "Pagamento",
        "Ações",
      ]}
      emptyMessage={
        items.length > 0
          ? undefined
          : filtered
            ? "Nenhum assinante com esse filtro."
            : "Você ainda não tem assinantes."
      }
      footer={footer}
      cards={items.map((item) => (
        <li key={item.id} className="space-y-2 p-4">
          <div className="flex items-center gap-3">
            <PersonAvatar
              name={item.client.name}
              photoUrl={item.client.photoUrl}
            />
            <div className="min-w-0">
              <p className="font-medium">{item.client.name}</p>
              <p className="text-sm text-muted-foreground">
                {item.club.name}, {billingText(item)}
              </p>
            </div>
          </div>
          <Situation item={item} />
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
            <dt className="text-muted-foreground">Ainda tem</dt>
            <dd>
              <Balances item={item} />
            </dd>
            <dt className="text-muted-foreground">Renovação</dt>
            <dd>
              <EmptyValue>{renewalText(item)}</EmptyValue>
            </dd>
            <dt className="text-muted-foreground">Pagamento</dt>
            <dd>
              <OpenPayment item={item} />
            </dd>
          </dl>
          <div className="flex justify-end">
            <SubscriptionActions item={item} onOpen={onOpen} />
          </div>
        </li>
      ))}
      rows={items.map((item) => (
        <tr key={item.id} className="hover:bg-background">
          <td className="px-4 py-3">
            <div className="flex items-center gap-3">
              <PersonAvatar
                name={item.client.name}
                photoUrl={item.client.photoUrl}
              />
              <span className="font-medium">{item.client.name}</span>
            </div>
          </td>
          <td className="px-4 py-3">
            {item.club.name}
            <span className="block text-xs text-muted-foreground tabular-nums">
              {billingText(item)}
            </span>
          </td>
          <td className="px-4 py-3">
            <Situation item={item} />
          </td>
          <td className="px-4 py-3">
            <Balances item={item} />
          </td>
          <td className="px-4 py-3 tabular-nums">
            <EmptyValue>{renewalText(item)}</EmptyValue>
          </td>
          <td className="px-4 py-3">
            <OpenPayment item={item} />
          </td>
          <td className="px-4 py-2">
            <SubscriptionActions item={item} onOpen={onOpen} />
          </td>
        </tr>
      ))}
    >
      <SubscriptionDetailsDialog
        {...dialog("details")}
        toleranceDays={toleranceDays}
      />
      <SettleClubDialog {...dialog("settle")} methods={methods} today={today} />
      <ChangeClubDialog
        {...dialog("change")}
        clubs={clubs}
        timeZone={timeZone}
      />
      <CancelSubscriptionDialog
        {...dialog("cancel")}
        methods={methods}
        timeZone={timeZone}
      />
    </ListCard>
  );
}
