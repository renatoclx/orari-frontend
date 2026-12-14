"use client";

import { Hint } from "@/components/shared/Hint";
import { useState, useTransition } from "react";
import Link from "next/link";
import { Building2, KeyRound, LogOut, Signature } from "lucide-react";
import { ChangePasswordDialog } from "@/components/layout/ChangePasswordDialog";
import { MySignatureDialog } from "@/components/terms/signature/MySignatureDialog";
import { ThemeMenuItem } from "@/components/layout/ThemeToggle";
import { logout } from "@/app/(admin)/actions";
import { saveMySignatureAction } from "@/app/(admin)/term-actions";
import { PersonAvatar } from "@/components/shared/PersonAvatar";
import { canAccess } from "@/utils/access";
import { getInitials } from "@/utils/format";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { CurrentUser } from "@/types/auth";

type UserMenuProps = {
  user: CurrentUser;
};

/** Menu do usuário logado: configurações da empresa, alterar senha, tema e saída (que pede confirmação). */
export function UserMenu({ user }: UserMenuProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  // Empresa sem o módulo Termos não tem o que assinar.
  const showSignature =
    Boolean(user.professional) && canAccess(user.access, "terms");
  const [signatureOpen, setSignatureOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleLogout() {
    // A Server Action é chamada como uma função; o Next faz a requisição.
    startTransition(() => logout());
  }

  return (
    <>
      {/* modal={false}: o menu fecha antes do diálogo abrir, sem travar a página. */}
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Hint label={`Minha conta: ${user.name}`} side="bottom">
            <button
              type="button"
              aria-label={`Menu do usuário ${getInitials(user.name)}`}
              className="rounded-full"
            >
              <PersonAvatar name={user.name} size="lg" />
            </button>
          </Hint>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64 p-1.5">
          <DropdownMenuLabel className="space-y-0.5 px-3 py-2.5 font-normal">
            <p className="truncate pb-1.5 text-sm font-medium text-foreground">
              {user.name}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {user.email}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {user.company.name}
            </p>
          </DropdownMenuLabel>
          <DropdownMenuSeparator className="my-1.5" />
          <DropdownMenuItem asChild className="gap-2.5 px-3 py-2">
            <Link href="/configuracoes">
              <Building2 aria-hidden="true" />
              Configurações da empresa
            </Link>
          </DropdownMenuItem>
          {/* Troca da própria senha (pede a atual), num dialog. */}
          <DropdownMenuItem
            onSelect={() => setPasswordOpen(true)}
            className="gap-2.5 px-3 py-2"
          >
            <KeyRound aria-hidden="true" />
            Alterar senha
          </DropdownMenuItem>
          {/* Só profissional, em empresa com Termos, assina. */}
          {showSignature && (
            <DropdownMenuItem
              onSelect={() => setSignatureOpen(true)}
              className="gap-2.5 px-3 py-2"
            >
              <Signature aria-hidden="true" />
              Minha assinatura
            </DropdownMenuItem>
          )}
          <ThemeMenuItem />
          <DropdownMenuSeparator className="my-1.5" />
          <DropdownMenuItem
            onSelect={() => setConfirmOpen(true)}
            className="gap-2.5 px-3 py-2"
          >
            <LogOut aria-hidden="true" />
            Sair
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Sair do Orari?</AlertDialogTitle>
            <AlertDialogDescription>
              Você precisará entrar de novo para acessar os agendamentos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={pending}
              // Vermelho sólido: sair encerra a sessão.
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={(event) => {
                // Mantém o diálogo aberto enquanto sai, com o texto "Saindo…".
                event.preventDefault();
                handleLogout();
              }}
            >
              {pending ? "Saindo…" : "Sair"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {showSignature && (
        <MySignatureDialog
          open={signatureOpen}
          canEdit={canAccess(user.access, "terms", "edit")}
          onOpenChange={setSignatureOpen}
          suggestedName={user.name}
          save={saveMySignatureAction}
        />
      )}
      <ChangePasswordDialog
        open={passwordOpen}
        onOpenChange={setPasswordOpen}
      />
    </>
  );
}
