"use client";

import { useState, useTransition } from "react";
import { KeyRound, X } from "lucide-react";
import { toast } from "sonner";
import { resetUserPasswordAction } from "@/app/(admin)/user-actions";
import { validateNewPassword } from "@/components/users/user-validation";
import { FormField } from "@/components/shared/FormField";
import { PasswordInput } from "@/components/shared/PasswordInput";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { UserListItem } from "@/types/user";

type PasswordDialogProps = {
  /** Usuário cuja senha será alterada; nulo = fechado. */
  user: UserListItem | null;
  onOpenChange: (open: boolean) => void;
};

/**
 * O ADMIN define a nova senha de outro usuário: um campo só, com o olho para
 * conferir o que digitou (sem repetir a senha).
 */
export function PasswordDialog({ user, onOpenChange }: PasswordDialogProps) {
  return (
    <Dialog open={user !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        {user && (
          <PasswordForm user={user} onClose={() => onOpenChange(false)} />
        )}
      </DialogContent>
    </Dialog>
  );
}

function PasswordForm({
  user,
  onClose,
}: {
  user: UserListItem;
  onClose: () => void;
}) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validateNewPassword(password).password;
    setError(found);
    if (found) {
      document.getElementById("new-password")?.focus();
      return;
    }

    startTransition(async () => {
      const result = await resetUserPasswordAction(user.id, password);
      if (result.ok) {
        toast.success("Senha alterada.", { description: user.name });
        onClose();
        return;
      }
      toast.error("Não foi possível alterar a senha.", {
        description: result.message,
      });
    });
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-4">
      <DialogHeader>
        <DialogTitle>Alterar senha</DialogTitle>
        <DialogDescription>
          Nova senha de {user.name} ({user.email}).
        </DialogDescription>
      </DialogHeader>

      <FormField
        id="new-password"
        label="Nova senha"
        required
        error={error}
      >
        <PasswordInput
          id="new-password"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            setError(undefined);
          }}
          autoComplete="new-password"
          aria-invalid={error ? true : undefined}
          autoFocus
        />
      </FormField>
      <p className="text-xs text-muted-foreground">
        A senha deve ter de 8 a 72 caracteres.
      </p>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={onClose}
        >
          <X aria-hidden="true" />
          Cancelar
        </Button>
        <Button type="submit" disabled={pending}>
          <KeyRound aria-hidden="true" />
          {pending ? "Salvando…" : "Alterar senha"}
        </Button>
      </DialogFooter>
    </form>
  );
}
