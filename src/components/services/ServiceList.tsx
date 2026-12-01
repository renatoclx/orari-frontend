"use client";

import { useState, useTransition } from "react";
import {
  Ban,
  CircleCheck,
  EllipsisVertical,
  Eye,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  deleteServiceAction,
  setServiceActiveAction,
} from "@/app/(admin)/service-actions";
import { ServiceFormDialog } from "@/components/services/ServiceFormDialog";
import { EmptyValue } from "@/components/shared/EmptyValue";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Hint } from "@/components/shared/Hint";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { ServiceItem } from "@/types/service";
import { formatDuration, formatPrice } from "@/utils/format";
import { useCan } from "@/components/layout/Access";
import { SortableHeader } from "@/components/shared/SortableHeader";

type ServiceListProps = {
  services: ServiceItem[];
  /** Termo da busca atual, para a mensagem de lista vazia. */
  search: string;
  /** Rodapé fixo do card (paginação). */
  footer: React.ReactNode;
  /** Só o ADMIN define a comissão no formulário. */
  canSetCommission: boolean;
};

// Círculo de 16 px, sem borda, com a cor do serviço (screens/servicos.md).
function ColorDot({ color }: { color: string | null }) {
  return color ? (
    <Hint label={`Cor do serviço: ${color.toUpperCase()}`}>
      <span
        className="block size-4 rounded-full"
        style={{ backgroundColor: color }}
        role="img"
        aria-label={`Cor ${color}`}
      />
    </Hint>
  ) : (
    <EmptyValue />
  );
}

type RowHandlers = {
  onView: (service: ServiceItem) => void;
  onEdit: (service: ServiceItem) => void;
  onDeactivate: (service: ServiceItem) => void;
  onActivate: (service: ServiceItem) => void;
  onDelete: (service: ServiceItem) => void;
  /** Há uma ativação em andamento. */
  busy: boolean;
};

// Coluna Ações (screen-patterns.md): "Alterar" em destaque; as demais ações no
// menu de três pontos, em ordem fixa. Estilo neutro, só ícones.
function ServiceActions({
  service,
  onView,
  onEdit,
  onDeactivate,
  onActivate,
  onDelete,
  busy,
}: { service: ServiceItem } & RowHandlers) {
  const canEdit = useCan("services", "edit");
  const canRemove = useCan("services", "remove");
  return (
    <div className="flex shrink-0 items-center justify-start gap-1">
      {canEdit && (
        <Hint label={`Alterar ${service.name}`}>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Alterar ${service.name}`}
            onClick={() => onEdit(service)}
          >
            <Pencil aria-hidden="true" />
          </Button>
        </Hint>
      )}

      {/* modal={false}: o menu fecha antes do diálogo abrir, sem travar a página. */}
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Hint label={`Mais ações para ${service.name}`}>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Mais ações para ${service.name}`}
            >
              <EllipsisVertical aria-hidden="true" />
            </Button>
          </Hint>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => onView(service)}>
            <Eye aria-hidden="true" />
            Visualizar
          </DropdownMenuItem>
          {canRemove &&
            (service.isActive ? (
              <DropdownMenuItem onSelect={() => onDeactivate(service)}>
                <Ban aria-hidden="true" />
                Inativar
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem
                disabled={busy}
                onSelect={() => onActivate(service)}
              >
                <CircleCheck aria-hidden="true" />
                Ativar
              </DropdownMenuItem>
            ))}
          {canRemove && (
            <DropdownMenuItem onSelect={() => onDelete(service)}>
              <Trash2 aria-hidden="true" />
              Excluir
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

// Conteúdo do dialog de visualização.
function ServiceDetails({ service }: { service: ServiceItem }) {
  // Sem Turmas liberadas, a linha "Aceita turmas" não faz sentido.
  const showsClasses = useCan("class-groups");
  const rows: [string, React.ReactNode][] = [
    ["Descrição", service.description],
    ["Preço", service.price && formatPrice(service.price)],
    ["Duração", formatDuration(service.duration)],
    ...(showsClasses
      ? ([["Aceita turmas", service.allowsClasses ? "Sim" : "Não"]] as [
          string,
          React.ReactNode,
        ][])
      : []),
    [
      "Cor",
      service.color && (
        <span
          role="img"
          aria-label="Cor do serviço"
          className="inline-block size-4 rounded-full border border-border align-middle"
          style={{ backgroundColor: service.color }}
        />
      ),
    ],
  ];

  return (
    <>
      <DialogHeader>
        <DialogTitle>{service.name}</DialogTitle>
        <DialogDescription>Dados do serviço.</DialogDescription>
      </DialogHeader>

      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="tabular-nums">
              <EmptyValue>{value}</EmptyValue>
            </dd>
          </div>
        ))}
        <dt className="text-muted-foreground">Status</dt>
        <dd>
          <StatusBadge active={service.isActive} />
        </dd>
      </dl>
    </>
  );
}

/** Card da listagem: tabela (computador) ou lista empilhada (celular), com as ações de cada serviço. */
export function ServiceList({
  services,
  search,
  footer,
  canSetCommission,
}: ServiceListProps) {
  // O serviço fica guardado ao fechar, para o dialog não trocar de título
  // durante a animação de saída.
  const [editing, setEditing] = useState<ServiceItem>();
  const [editOpen, setEditOpen] = useState(false);

  function edit(service: ServiceItem) {
    setEditing(service);
    setEditOpen(true);
  }

  const [viewing, setViewing] = useState<ServiceItem | null>(null);
  const [deactivating, setDeactivating] = useState<ServiceItem | null>(null);
  const [deleting, setDeleting] = useState<ServiceItem | null>(null);
  const [pending, startTransition] = useTransition();
  const [removing, startRemove] = useTransition();
  const [activating, startActivate] = useTransition();

  function confirmDeactivate() {
    if (!deactivating) return;
    const target = deactivating;

    startTransition(async () => {
      const result = await setServiceActiveAction(target.id, false);
      if (result.ok) {
        toast.success("Serviço inativado.", { description: target.name });
        setDeactivating(null);
      } else {
        toast.error("Não foi possível inativar o serviço.", {
          description: result.message,
        });
      }
    });
  }

  function activate(service: ServiceItem) {
    startActivate(async () => {
      const result = await setServiceActiveAction(service.id, true);
      if (result.ok) {
        toast.success("Serviço ativado.", { description: service.name });
      } else {
        toast.error("Não foi possível ativar o serviço.", {
          description: result.message,
        });
      }
    });
  }

  function confirmDelete() {
    if (!deleting) return;
    const target = deleting;

    startRemove(async () => {
      const result = await deleteServiceAction(target.id);
      if (result.ok) {
        toast.success("Serviço excluído.", { description: target.name });
        setDeleting(null);
        return;
      }

      toast.error("Não foi possível excluir o serviço.", {
        description: result.message,
      });
      // Com vínculos, repetir não adianta: o caminho é inativar.
      if (result.conflict) setDeleting(null);
    });
  }

  const handlers: RowHandlers = {
    onView: setViewing,
    onEdit: edit,
    onDeactivate: setDeactivating,
    onActivate: activate,
    onDelete: setDeleting,
    busy: activating,
  };
  const headerClass =
    "sticky top-0 z-10 border-b border-border bg-card px-4 py-3 font-medium text-muted-foreground";

  return (
    <div className="flex min-h-0 flex-1 flex-col rounded-card border border-border bg-card">
      <div className="min-h-0 flex-1 overflow-auto">
        {services.length === 0 ? (
          <p className="flex h-full items-center justify-center p-8 text-center text-sm text-muted-foreground">
            {search
              ? `Nenhum serviço encontrado para “${search}”.`
              : "Nenhum serviço cadastrado. Cadastre o primeiro!"}
          </p>
        ) : (
          <>
            {/* Celular: lista empilhada. A partir do md, tabela. */}
            <ul className="divide-y divide-border md:hidden">
              {services.map((service) => (
                <li key={service.id} className="space-y-1 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-medium">{service.name}</p>
                    <ServiceActions service={service} {...handlers} />
                  </div>
                  <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-sm [&_dd]:whitespace-nowrap">
                    <dt className="text-muted-foreground">Preço</dt>
                    <dd className="tabular-nums">
                      <EmptyValue>
                        {service.price && formatPrice(service.price)}
                      </EmptyValue>
                    </dd>
                    <dt className="text-muted-foreground">Duração</dt>
                    <dd className="tabular-nums">
                      {formatDuration(service.duration)}
                    </dd>
                    <dt className="text-muted-foreground">Status</dt>
                    <dd>
                      <StatusBadge active={service.isActive} />
                    </dd>
                    <dt className="text-muted-foreground">Cor</dt>
                    <dd>
                      <ColorDot color={service.color} />
                    </dd>
                  </dl>
                </li>
              ))}
            </ul>

            <table className="hidden w-full text-left text-sm md:table">
              <thead>
                <tr>
                  <SortableHeader
                    label="Nome"
                    sortKey="name"
                    defaultKey="name"
                    className={headerClass}
                  />
                  <SortableHeader
                    label="Preço"
                    sortKey="price"
                    defaultKey="name"
                    className={headerClass}
                  />
                  <SortableHeader
                    label="Duração"
                    sortKey="duration"
                    defaultKey="name"
                    className={headerClass}
                  />
                  <SortableHeader
                    label="Status"
                    sortKey="status"
                    defaultKey="name"
                    className={headerClass}
                  />
                  <th scope="col" className={headerClass}>
                    Cor
                  </th>
                  <th scope="col" className={headerClass}>
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {services.map((service) => (
                  <tr key={service.id} className="hover:bg-background">
                    <td className="px-4 py-3 font-medium">{service.name}</td>
                    <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                      <EmptyValue>
                        {service.price && formatPrice(service.price)}
                      </EmptyValue>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                      {formatDuration(service.duration)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge active={service.isActive} />
                    </td>
                    <td className="px-4 py-3">
                      <ColorDot color={service.color} />
                    </td>
                    <td className="px-4 py-2">
                      <ServiceActions service={service} {...handlers} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </div>

      {footer}

      <ServiceFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        service={editing}
        canSetCommission={canSetCommission}
      />

      <Dialog
        open={viewing !== null}
        onOpenChange={(open) => !open && setViewing(null)}
      >
        <DialogContent>
          {viewing && <ServiceDetails service={viewing} />}
          <DialogFooter>
            <Button variant="outline" onClick={() => setViewing(null)}>
              <X aria-hidden="true" />
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Excluir serviço?"
        description={`O serviço ${deleting?.name ?? ""} será excluído. Serviços com agendamentos, recorrências ou planos vinculados não podem ser excluídos; nesse caso, inative-o.`}
        confirmLabel="Excluir"
        icon={Trash2}
        pendingLabel="Excluindo…"
        pending={removing}
        destructive
        onConfirm={confirmDelete}
      />

      <ConfirmDialog
        open={deactivating !== null}
        onOpenChange={(open) => !open && setDeactivating(null)}
        title="Inativar serviço?"
        description={`O serviço ${deactivating?.name ?? ""} ficará inativo e não poderá ser usado em novos agendamentos. Você poderá ativá-lo novamente.`}
        confirmLabel="Inativar"
        icon={Ban}
        pendingLabel="Inativando…"
        pending={pending}
        onConfirm={confirmDeactivate}
      />
    </div>
  );
}
