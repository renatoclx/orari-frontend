import Image from "next/image";
import { logoSrc } from "@/components/layout/panel-segment";
import type { CompanySegment } from "@/types/company-segment";

type LogoProps = {
  variant: "full" | "icon";
  /** Altura da logo; a largura acompanha a proporção. */
  className?: string;
  /** Cor do ícone no painel; a completa por segmento é a SegmentLogo. */
  segment?: CompanySegment;
};

/** Logo do Orari sem segmento, ou só o ícone (sidebar recolhida e celular). */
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
      src="/logo/logo-full-color.svg"
      alt="Orari"
      width={728}
      height={287}
      className={className}
      priority
    />
  );
}
