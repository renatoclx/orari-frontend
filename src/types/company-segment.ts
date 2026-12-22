/**
 * Segmento da empresa: define o visual e a oferta (acessos, limites e preço).
 * Espelha o enum CompanySegment do backend. Não confundir com o BusinessSegment
 * (o ramo mostrado na busca do app do cliente).
 */
export type CompanySegment = "ESSENTIAL" | "BARBER" | "SALON" | "CLINICAL";
