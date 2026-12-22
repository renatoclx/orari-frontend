import Image from "next/image";
import { logoSrc } from "@/components/layout/panel-segment";
import type { CompanySegment } from "@/types/company-segment";

type LogoProps = {
  variant: "full" | "icon";
  /** Altura da logo; a largura acompanha a proporção. */
  className?: string;
  /** Cor da logo no painel; fora dele, a colorida (a do Clinical). */
  segment?: CompanySegment;
};

/** Logo completa ou só o ícone (sidebar recolhida e celular). */
export function Logo({
  variant,
  className = "h-8 w-auto",
  segment = "CLINICAL",
}: LogoProps) {
  if (variant === "icon") {
    return (
      <Image
        src={logoSrc("icon", segment)}
        alt="Orari"
        width={300}
        height={287}
        className={className}
        priority
      />
    );
  }

  return (
    <Image
      src={logoSrc("full", segment)}
      alt="Orari"
      width={728}
      height={287}
      className={className}
      priority
    />
  );
}
