"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  Ban,
  EllipsisVertical,
  Eye,
  Pencil,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  deletePersonAction,
  purgePersonAction,
  reactivatePersonAction,
} from "@/app/(admin)/people-actions";
import {
  PEOPLE_KINDS,
  type PeopleKind,
} from "@/components/people/people-kinds";
import { SortableHeader } from "@/components/shared/SortableHeader";
import { PersonAvatar } from "@/components/shared/PersonAvatar";
import { EmptyValue } from "@/components/shared/EmptyValue";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Hint } from "@/components/shared/Hint";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { PersonListItem } from "@/types/people";
import { formatDateOnly, formatDocument, formatPhone } from "@/utils/format";
import { useCan } from "@/components/layout/Access";
import { PortalAccessDialog } from "@/components/portal-access/PortalAccessDialog";
import { PersonDetails } from "@/components/people/PersonDetails";

type PersonListProps = {
  kind: PeopleKind;
  people: PersonListItem[];
  /** Termo da busca atual, para a mensagem de lista vazia. */
  search: string;
  /** Há filtro de status aplicado, para a mensagem de lista vazia. */
  filtered: boolean;
  /** Rodapé fixo do card (paginação). */
  footer: React.ReactNode;
  /** Clientes, com o Portal do cliente no plano: dados do "Acesso ao portal". */
  portal?: PortalContext;
};

type PortalContext = { companyName: string; timeZone: string };

// Celular do contato principal, formatado.
function formatContact(person: PersonListItem): string | null {
  const phone = person.principalContact?.phone;
  return phone ? formatPhone(phone) : null;
}

/** Card da listagem: tabela (computador) ou lista empilhada (celular), com as ações de cada pessoa. */
export function PersonList({
  kind,
  people,
  search,
  filtered,
  footer,
  portal,
}: PersonListProps) {
  const [viewing, setViewing] = useState<PersonListItem | null>(null);
  const [deleting, setDeleting] = useState<PersonListItem | null>(null);
  const [pending, startTransition] = useTransition();
  const [reactivating, startReactivate] = useTransition();
  // Exclusão definitiva (só cliente inativo sem vínculos).
  const [purging, setPurging] = useState<PersonListItem | null>(null);
  const [purgePending, startPurge] = useTransition();
  // No cliente, o "Excluir" do ativo é a inativação e se chama assim; o
  // Excluir fica para a exclusão definitiva do inativo.
  const isClient = kind.type === "CLIENT";

  function confirmDelete() {
    if (!deleting) return;
    const target = deleting;

    startTransition(async () => {
      const result = await deletePersonAction(target.id, kind.type);
      if (result.ok) {
        toast.success(`${kind.singularTitle} inativado.`, {
          description: target.name,
        });
        setDeleting(null);
      } else {
        toast.error(`Não foi possível inativar o ${kind.singular}.`, {
          description: result.message,
        });
      }
    });
  }

  function confirmPurge() {
    if (!purging) return;
    const target = purging;

    startPurge(async () => {
      const result = await purgePersonAction(target.id, kind.type);
      if (result.ok) {
        toast.success(`${kind.singularTitle} excluído.`, {
          description: target.name,
        });
        setPurging(null);
      } else {
        toast.error(`Não foi possível excluir o ${kind.singular}.`, {
          description: result.message,
        });
      }
    });
  }

  function reactivate(person: PersonListItem) {
    startReactivate(async () => {
      const result = await reactivatePersonAction(person.id, kind.type);
      if (result.ok) {
        toast.success(`${kind.singularTitle} reativado.`, {
          description: person.name,
        });
      } else {
        toast.error(`Não foi possível reativar o ${kind.singular}.`, {
          description: result.message,
        });
      }
    });
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col rounded-card border border-border bg-card">
      <div className="min-h-0 flex-1 overflow-auto">
        {people.length === 0 ? (
          <p className="flex h-full items-center justify-center p-8 text-center text-sm text-muted-foreground">
            {search
              ? `Nenhum ${kind.singular} encontrado para “${search}”.`
              : filtered
                ? `Nenhum ${kind.singular} encontrado com este status.`
                : `Nenhum ${kind.singular} cadastrado. Cadastre o primeiro!`}
          </p>
        ) : (
          <>
            {/* Celular: lista empilhada. A partir do md, tabela. */}
            <ul className="divide-y divide-border md:hidden">
              {people.map((person) => (
                <li key={person.id} className="flex items-start gap-3 p-4">
                  <PersonAvatar
                    name={person.name}
                    photoUrl={person.photoUrl}
                    size="lg"
                  />
                  <div className="min-w-0 flex-1">
                    {/* O nome ganha a linha toda e quebra, em vez de ser cortado:
                        as ações (à vista, por decisão do produto) descem para o
                        fim do cartão. */}
                    <p className="pt-2 font-medium break-words">
                      {person.name}
                    </p>
                    <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-sm [&_dd]:whitespace-nowrap">
                      <dt className="text-muted-foreground">Celular</dt>
                      <dd className="tabular-nums">
                        <EmptyValue>{formatContact(person)}</EmptyValue>
                      </dd>
                      <dt className="text-muted-foreground">
                        {kind.type === "SUPPLIER" ? "CPF/CNPJ" : "CPF"}
                      </dt>
                      <dd className="tabular-nums">
                        <EmptyValue>
                          {person.document && formatDocument(person.document)}
                        </EmptyValue>
                      </dd>
                      <dt className="text-muted-foreground">Status</dt>
                      <dd>
                        <StatusBadge active={person.deletedAt === null} />
                      </dd>
                    </dl>
                    <div className="mt-2 flex justify-end">
                      <PersonActions
                        person={person}
                        onView={setViewing}
                        onDelete={setDeleting}
                        onPurge={setPurging}
                        onReactivate={reactivate}
                        busy={reactivating}
                        basePath={kind.path}
                        withHistory={isClient}
                        portal={portal}
                      />
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <PersonTable
              people={people}
              supplier={kind.type === "SUPPLIER"}
              onView={setViewing}
              onDelete={setDeleting}
              onPurge={setPurging}
              onReactivate={reactivate}
              busy={reactivating}
              basePath={kind.path}
              withHistory={isClient}
              portal={portal}
            />
          </>
        )}
      </div>

      {footer}

      <Dialog
        open={viewing !== null}
        onOpenChange={(open) => !open && setViewing(null)}
      >
        <DialogContent>
          {viewing && <PersonDetails person={viewing} kind={kind} />}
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
        title={`${isClient ? "Inativar" : "Excluir"} ${kind.singular}?`}
        description={`O ${kind.singular} ${deleting?.name ?? ""} será inativado e continuará na lista com o status Inativo.`}
        confirmLabel={isClient ? "Inativar" : "Excluir"}
        icon={isClient ? Ban : Trash2}
        pendingLabel={isClient ? "Inativando…" : "Excluindo…"}
        pending={pending}
        destructive
        onConfirm={confirmDelete}
      />

      <ConfirmDialog
        open={purging !== null}
        onOpenChange={(open) => !open && setPurging(null)}
        title={`Excluir ${kind.singular}?`}
        description={`O ${kind.singular} ${purging?.name ?? ""} será excluído de vez, com os contatos e endereços. Essa ação não pode ser desfeita.`}
        confirmLabel="Excluir"
        icon={Trash2}
        pendingLabel="Excluindo…"
        pending={purgePending}
        destructive
        onConfirm={confirmPurge}
      />
    </div>
  );
}

type RowHandlers = {
  onView: (person: PersonListItem) => void;
  onDelete: (person: PersonListItem) => void;
  /** Exclusão definitiva (cliente inativo sem vínculos). */
  onPurge: (person: PersonListItem) => void;
  onReactivate: (person: PersonListItem) => void;
  /** Caminho da listagem (base do link de alteração). */
  basePath: string;
  /** Clientes: botão "Histórico" à vista, no lugar do "Visualizar" do menu. */
  withHistory: boolean;
  /** Há uma reativação em andamento. */
  busy: boolean;
  /** Clientes, com o portal no plano: botão "Acesso ao portal" à vista. */
  portal?: PortalContext;
};

function PersonTable({
  people,
  supplier,
  ...handlers
}: {
  people: PersonListItem[];
  /** Fornecedores: CPF/CNPJ e categoria principal no lugar de nascimento e profissão. */
  supplier: boolean;
} & RowHandlers) {
  const headerClass =
    "sticky top-0 z-10 border-b border-border bg-card px-4 py-3 font-medium text-muted-foreground";

  return (
    <table className="hidden w-full text-left text-sm md:table">
      <thead>
        <tr>
          <SortableHeader
            label="Nome"
            sortKey="name"
            defaultKey="name"
            className={headerClass}
          />
          <th scope="col" className={headerClass}>
            Celular
          </th>
          <SortableHeader
            label={supplier ? "CPF/CNPJ" : "CPF"}
            sortKey="document"
            defaultKey="name"
            className={headerClass}
          />
          {supplier ? (
            <th scope="col" className={`${headerClass} hidden lg:table-cell`}>
              Categoria principal
            </th>
          ) : (
            <>
              <SortableHeader
                label="Data de nascimento"
                sortKey="birthDate"
                defaultKey="name"
                className={`${headerClass} hidden xl:table-cell`}
              />
              <SortableHeader
                label="Profissão"
                sortKey="profession"
                defaultKey="name"
                className={`${headerClass} hidden lg:table-cell`}
              />
            </>
          )}
          <SortableHeader
            label="Status"
            sortKey="status"
            defaultKey="name"
            className={headerClass}
          />
          <th scope="col" className={`${headerClass}`}>
            Ações
          </th>
        </tr>
      </thead>
      <tbody className="divide-y divide-border">
        {people.map((person) => (
          <tr key={person.id} className="hover:bg-background">
            <td className="px-4 py-3">
              <div className="flex items-center gap-3">
                <PersonAvatar name={person.name} photoUrl={person.photoUrl} />
                <span className="font-medium">{person.name}</span>
              </div>
            </td>
            <td className="px-4 py-3 whitespace-nowrap tabular-nums">
              <EmptyValue>{formatContact(person)}</EmptyValue>
            </td>
            <td className="px-4 py-3 whitespace-nowrap tabular-nums">
              <EmptyValue>
                {person.document && formatDocument(person.document)}
              </EmptyValue>
            </td>
            {supplier ? (
              <td className="hidden px-4 py-3 lg:table-cell">
                <EmptyValue>{person.expenseCategory?.name}</EmptyValue>
              </td>
            ) : (
              <>
                <td className="hidden px-4 py-3 tabular-nums xl:table-cell">
                  <EmptyValue>
                    {person.birthDate && formatDateOnly(person.birthDate)}
                  </EmptyValue>
                </td>
                <td className="hidden px-4 py-3 lg:table-cell">
                  <EmptyValue>{person.profession}</EmptyValue>
                </td>
              </>
            )}
            <td className="px-4 py-3">
              <StatusBadge active={person.deletedAt === null} />
            </td>
            <td className="px-4 py-2">
              <PersonActions person={person} {...handlers} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// Coluna Ações (screen-patterns.md): "Alterar" em destaque; as demais ações no
// menu de três pontos, em ordem fixa. Estilo neutro, só ícones.
function PersonActions({
  person,
  onView,
  onDelete,
  onPurge,
  onReactivate,
  busy,
  basePath,
  withHistory,
  portal,
}: { person: PersonListItem } & RowHandlers) {
  // Excluído: Alterar e Excluir ficam desabilitados (screens/pessoas.md).
  const removed = person.deletedAt !== null;
  const { feature } = PEOPLE_KINDS[person.type];
  const canEdit = useCan(feature, "edit");
  const canRemove = useCan(feature, "remove");

  return (
    <div className="flex shrink-0 items-center justify-start gap-1">
      {!canEdit ? null : removed ? (
        // Desabilitado não recebe o mouse: a dica fica no invólucro.
        <Hint label={`Registro inativo: ${person.name} não pode ser alterado`}>
          <span className="inline-flex" tabIndex={0}>
            <Button
              variant="ghost"
              size="icon"
              disabled
              aria-label={`Alterar ${person.name}`}
            >
              <Pencil aria-hidden="true" />
            </Button>
          </span>
        </Hint>
      ) : (
        <Hint label={`Alterar ${person.name}`}>
          <Button variant="ghost" size="icon" asChild>
            <Link
              href={`${basePath}/${person.id}/editar`}
              aria-label={`Alterar ${person.name}`}
            >
              <Pencil aria-hidden="true" />
            </Link>
          </Button>
        </Hint>
      )}

      {/* Acesso ao portal (screens/pessoas.md): à vista, fora do menu; só para
          cliente ativo e quem pode alterar clientes. */}
      {portal && canEdit && !removed && (
        <PortalAccessDialog
          compact
          personId={person.id}
          clientName={person.name}
          companyName={portal.companyName}
          phone={person.principalContact?.phone ?? null}
          timeZone={portal.timeZone}
        />
      )}

      {/* Histórico do cliente (screens/pessoas.md): também para o inativo,
          só para consulta. */}
      {withHistory && (
        <Hint label={`Visualizar histórico de ${person.name}`}>
          <Button variant="ghost" size="icon" asChild>
            <Link
              href={`${basePath}/${person.id}`}
              aria-label={`Visualizar histórico de ${person.name}`}
            >
              <Eye aria-hidden="true" />
            </Link>
          </Button>
        </Hint>
      )}

      {/* modal={false}: o menu fecha antes do diálogo abrir, sem travar a página. */}
      {/* Cliente sem "Exclui/Inativa" ficaria com o menu vazio: some. */}
      {(!withHistory || canRemove) && (
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <Hint label={`Mais ações para ${person.name}`}>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Mais ações para ${person.name}`}
              >
                <EllipsisVertical aria-hidden="true" />
              </Button>
            </Hint>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {/* Clientes: os dados cadastrais estão no cabeçalho do histórico. */}
            {!withHistory && (
              <DropdownMenuItem onSelect={() => onView(person)}>
                <Eye aria-hidden="true" />
                Visualizar
              </DropdownMenuItem>
            )}
            {canRemove && removed && (
              <DropdownMenuItem
                disabled={busy}
                onSelect={() => onReactivate(person)}
              >
                <RotateCcw aria-hidden="true" />
                Reativar
              </DropdownMenuItem>
            )}
            {/* Cliente: Inativar (ativo) e, depois, Excluir de vez, só sem
                vínculos; com histórico, o item mostra o motivo (como na turma). */}
            {canRemove && withHistory && !removed && (
              <DropdownMenuItem onSelect={() => onDelete(person)}>
                <Ban aria-hidden="true" />
                Inativar
              </DropdownMenuItem>
            )}
            {canRemove && withHistory && removed && (
              <DropdownMenuItem
                disabled={!person.deletable}
                onSelect={() => onPurge(person)}
              >
                <Trash2 aria-hidden="true" />
                {person.deletable ? (
                  "Excluir"
                ) : (
                  <span className="flex flex-col">
                    Excluir
                    <span className="text-xs">Tem histórico</span>
                  </span>
                )}
              </DropdownMenuItem>
            )}
            {canRemove && !withHistory && (
              <DropdownMenuItem
                disabled={removed}
                onSelect={() => onDelete(person)}
              >
                <Trash2 aria-hidden="true" />
                Excluir
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}
