import type { CompanySegment } from "@/types/company-segment";

// A logo é um arquivo por cor: a do Clinical é a colorida de sempre.
const LOGO_COLOR: Record<CompanySegment, string> = {
  ESSENTIAL: "essential",
  BARBER: "barber",
  SALON: "salon",
  CLINICAL: "color",
};

/**
 * Segmento que define o visual do painel. Sem ele (API antiga) ou com um valor
 * que esta versão não conhece, vale o Clinical, o visual padrão.
 */
export function panelSegment(segment: string | null | undefined) {
  return segment && Object.hasOwn(LOGO_COLOR, segment)
    ? (segment as CompanySegment)
    : "CLINICAL";
}

/** Arquivo da logo do Orari na cor do segmento, para a moldura escura. */
export function logoSrc(variant: "full" | "icon", segment: CompanySegment) {
  return `/logo/logo-${variant}-${LOGO_COLOR[segment]}.svg`;
}
