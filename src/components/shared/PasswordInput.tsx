"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Hint } from "@/components/shared/Hint";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type PasswordInputProps = Omit<React.ComponentProps<typeof Input>, "type">;

/**
 * Campo de senha com o botão de mostrar/esconder (o mesmo olho do login). Usado
 * onde o ADMIN define a senha de outra pessoa: ele confere o que digitou em vez
 * de repetir a senha, e consegue passá-la ao profissional sem erro.
 */
export function PasswordInput({ className, ...props }: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <Input
        {...props}
        type={visible ? "text" : "password"}
        className={cn("pr-11", className)}
      />
      <Hint
        label={visible ? "Ocultar a senha digitada" : "Mostrar a senha digitada"}
      >
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label="Mostrar senha"
          aria-pressed={visible}
          className="absolute inset-y-0 right-0 flex items-center rounded-r-control px-3 text-muted-foreground hover:text-foreground"
        >
          {visible ? (
            <EyeOff className="size-4" aria-hidden="true" />
          ) : (
            <Eye className="size-4" aria-hidden="true" />
          )}
        </button>
      </Hint>
    </div>
  );
}
