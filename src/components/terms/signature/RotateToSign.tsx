import { Smartphone } from "lucide-react";

/** Aviso no lugar da área de assinatura quando o celular está em pé. */
export function RotateToSign() {
  return (
    <div
      role="status"
      className="flex flex-1 flex-col items-center justify-center gap-3 rounded-card border border-dashed p-6 text-center text-muted-foreground"
    >
      <Smartphone className="size-10 rotate-90" aria-hidden="true" />
      <p className="text-sm font-medium text-foreground">
        Gire o aparelho para assinar
      </p>
    </div>
  );
}
