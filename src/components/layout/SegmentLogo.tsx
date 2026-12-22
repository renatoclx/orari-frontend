import Image from "next/image";
import localFont from "next/font/local";
import { logoSrc } from "@/components/layout/panel-segment";
import { companySegmentLabel } from "@/components/subscriptions/subscription-catalog";
import type { CompanySegment } from "@/types/company-segment";

// O nome do segmento é escrito em Inter leve, como nas logos do portal; o resto
// do painel segue com a Jakarta.
const inter = localFont({
  src: "../../app/fonts/Inter-latin.woff2",
  weight: "100 900",
  display: "swap",
});

/**
 * Logo completa do segmento ("orari barber"), para a barra lateral aberta. As
 * medidas são em `em`, na proporção do portal: o tamanho da letra define tudo.
 */
export function SegmentLogo({ segment }: { segment: CompanySegment }) {
  return (
    <span
      className={`${inter.className} flex items-baseline gap-[0.22em] text-[28px] leading-none whitespace-nowrap`}
    >
      <Image
        src={logoSrc("word", segment)}
        alt="Orari"
        width={696}
        height={184}
        className="h-[0.62em] w-auto"
        priority
      />
      <span className="font-light tracking-[-0.03em] text-(--sidebar-logo-name)">
        {companySegmentLabel(segment).toLowerCase()}
      </span>
    </span>
  );
}
