import Link from "next/link";
import { ChevronLeft } from "lucide-react";

// Topo das telas que se abrem pelo Menu: "‹ Menu", o título e uma explicação.
export function MenuSubpageHeader({
  title,
  description,
  backHref = "/app/menu",
  backLabel = "Menu",
}: {
  title: string;
  description?: string;
  /** Para onde o "‹" volta (o Menu, por padrão; o detalhe volta à lista). */
  backHref?: string;
  backLabel?: string;
}) {
  return (
    <header className="space-y-1">
      <Link
        href={backHref}
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ChevronLeft className="size-4" aria-hidden="true" />
        {backLabel}
      </Link>
      <h1 className="text-2xl font-semibold">{title}</h1>
      {description && (
        <p className="text-sm text-muted-foreground">{description}</p>
      )}
    </header>
  );
}
