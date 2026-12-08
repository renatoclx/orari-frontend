import type {
  ApplicationPoint,
  ApplicationVia,
  DoseUnit,
  PointApplication,
} from "@/types/anamnesis";

// Imagem fixa do rosto. O tamanho é o do arquivo: a área dos pontos tem a mesma
// proporção, senão uma faixa vazia deslocaria todos os pontos.
export const APPLICATION_MAP_IMAGE = {
  src: "/anamnesis/mapa-rosto.jpg",
  width: 428,
  height: 553,
} as const;

export const DEFAULT_POINT_COLOR = "#2563EB";

// Cor do ponto é dado do cliente: vai por variável CSS (--c), não por token.
export const colorVar = (color: string) =>
  ({ "--c": color }) as React.CSSProperties;
// Mesmo limite do backend (anamnesis-answer-rules).
export const MAX_APPLICATION_POINTS = 100;
const MAX_DOSE = 9999;

export const DOSE_UNITS: DoseUnit[] = ["U", "ml"];
export const APPLICATION_VIAS: { value: ApplicationVia; label: string }[] = [
  { value: "ID", label: "Intradérmica" },
  { value: "SC", label: "Subcutânea" },
  { value: "IM", label: "Intramuscular" },
];

const round2 = (value: number) => Math.round(value * 100) / 100;
const clamp = (value: number) => Math.min(100, Math.max(0, value));

/** Clique na imagem → posição em % (0 a 100, 2 casas), como o backend guarda. */
export function pointFromClick(
  rect: { left: number; top: number; width: number; height: number },
  clientX: number,
  clientY: number,
): { x: number; y: number } {
  return {
    x: round2(clamp(((clientX - rect.left) / rect.width) * 100)),
    y: round2(clamp(((clientY - rect.top) / rect.height) * 100)),
  };
}

/**
 * Dose digitada → número. Aceita "1,5" (jeito brasileiro) e "1.5"; recusa
 * zero, negativo, acima de 9.999 e mais de 2 casas (as mesmas regras do backend).
 */
export function parseDose(text: string): number | null {
  const normalized = text.trim().replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  const dose = Number(normalized);
  return dose > 0 && dose <= MAX_DOSE ? dose : null;
}

const number = (value: number) =>
  value.toLocaleString("pt-BR", { maximumFractionDigits: 2 });

/** "6 U", "1,5 ml". */
export const formatDose = (point: Pick<ApplicationPoint, "dose" | "unit">) =>
  `${number(point.dose)} ${point.unit}`;

/**
 * Total por unidade, nunca somando U com ml: "10 U · 1,5 ml". A soma é feita
 * em centésimos, para 0,1 + 0,2 não virar 0,30000000000000004.
 */
export function doseTotals(points: ApplicationPoint[]): string {
  return DOSE_UNITS.flatMap((unit) => {
    const cents = points
      .filter((point) => point.unit === unit)
      .reduce((sum, point) => sum + Math.round(point.dose * 100), 0);
    return cents > 0 ? [formatDose({ dose: cents / 100, unit })] : [];
  }).join(" · ");
}

/** Ponto novo começa com a cor e a unidade do último (marcação em série). */
export function nextPointDefaults(points: ApplicationPoint[]): {
  color: string;
  unit: DoseUnit;
} {
  const last = points.at(-1);
  return { color: last?.color ?? DEFAULT_POINT_COLOR, unit: last?.unit ?? "U" };
}

/** Pontos agrupados pela data da aplicação, da mais antiga para a mais recente. */
export type DateGroup = {
  date: string;
  points: { point: ApplicationPoint; index: number }[];
};

export function groupByDate(points: ApplicationPoint[]): DateGroup[] {
  const groups = new Map<string, DateGroup["points"]>();
  points.forEach((point, index) => {
    groups.set(point.date, [
      ...(groups.get(point.date) ?? []),
      { point, index },
    ]);
  });
  // Em ordem de data: a data é informada à mão e a nova aplicação num ponto
  // antigo muda a data dele, então a ordem dos pontos não é a cronológica.
  return [...groups]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, items]) => ({ date, points: items }));
}

// A aplicação atual de um ponto, como entra no histórico.
const currentApplication = (point: ApplicationPoint): PointApplication => ({
  date: point.date,
  dose: point.dose,
  unit: point.unit,
  via: point.via,
});

/**
 * Nova aplicação num ponto já gravado (de outra consulta): o ponto fica com os
 * valores novos e a aplicação que era a atual vai para o fim do histórico. Parte
 * sempre do ponto gravado, então alterar de novo na mesma consulta não repete
 * o histórico (é a regra que o backend confere).
 */
export function reapplyPoint(
  saved: ApplicationPoint,
  values: PointValues,
): ApplicationPoint {
  return {
    ...saved,
    region: values.region,
    dose: values.dose,
    unit: values.unit,
    via: values.via,
    color: values.color,
    date: values.date,
    history: [...(saved.history ?? []), currentApplication(saved)],
  };
}

/** O que o profissional informa sobre um ponto; a posição vem do clique. */
export type PointValues = Omit<ApplicationPoint, "x" | "y" | "history">;

/**
 * new: ponto novo; edit: ponto desta consulta (corrige à vontade); reapply:
 * ponto de consulta anterior, que recebe uma nova aplicação no mesmo lugar.
 */
export type PointMode = "new" | "edit" | "reapply";

// Os pontos gravados são os primeiros da lista (o servidor garante a ordem):
// o índice identifica o ponto.
const isSaved = (saved: ApplicationPoint[], index: number) =>
  index < saved.length;

/** O ponto em edição (índice; nulo = ponto novo) e o que fazer com ele. */
export const pointMode = (
  saved: ApplicationPoint[],
  index: number | null,
): PointMode =>
  index === null ? "new" : isSaved(saved, index) ? "reapply" : "edit";

/** Ponto gravado que já recebeu a nova aplicação nesta consulta. */
export const isReapplied = (
  points: ApplicationPoint[],
  saved: ApplicationPoint[],
  index: number,
) =>
  isSaved(saved, index) &&
  (points[index].history?.length ?? 0) > (saved[index].history?.length ?? 0);

/**
 * Valores que a janela do ponto abre preenchidos. Nova aplicação ainda não
 * feita: os do ponto, com a data da consulta; nos demais casos, os do ponto.
 */
export function pointPrefill(
  points: ApplicationPoint[],
  saved: ApplicationPoint[],
  index: number | null,
  currentDate: string,
): PointValues | null {
  if (index === null) return null;
  const point = points[index];
  return isSaved(saved, index) && !isReapplied(points, saved, index)
    ? { ...point, date: currentDate }
    : point;
}

/**
 * Salva o que veio da janela: ponto novo (posição) vai para o fim; ponto
 * desta consulta é corrigido; ponto de consulta anterior recebe nova aplicação.
 */
export function savePoint(
  points: ApplicationPoint[],
  saved: ApplicationPoint[],
  target: number | { x: number; y: number },
  values: PointValues,
): ApplicationPoint[] {
  if (typeof target !== "number") return [...points, { ...target, ...values }];
  return points.map((point, index) =>
    index !== target
      ? point
      : isSaved(saved, index)
        ? reapplyPoint(saved[index], values)
        : { ...point, ...values },
  );
}

/** Remover (ponto desta consulta) ou desfazer a nova aplicação (anterior). */
export const canUndoPoint = (
  points: ApplicationPoint[],
  saved: ApplicationPoint[],
  index: number,
) => !isSaved(saved, index) || isReapplied(points, saved, index);

/** Ponto desta consulta sai do mapa; o anterior volta a ser como foi gravado. */
export const undoPoint = (
  points: ApplicationPoint[],
  saved: ApplicationPoint[],
  index: number,
): ApplicationPoint[] =>
  isSaved(saved, index)
    ? points.map((point, i) => (i === index ? saved[index] : point))
    : points.filter((_, i) => i !== index);

/** Tudo o que já foi aplicado num ponto, da mais recente para a mais antiga. */
export const pastApplications = (point: ApplicationPoint): PointApplication[] =>
  [...(point.history ?? []), currentApplication(point)].reverse();

/** "10/09/2026" a partir de "2026-09-10" (sem fuso: é só o dia). */
export const formatPointDate = (date: string) =>
  date.split("-").reverse().join("/");

/**
 * Linha curta do histórico do ponto, da aplicação mais recente para a mais
 * antiga: "Antes: 10/09/2026 · 1,5 ml · SC; 01/08/2026 · 4 U · ID". Vazia sem histórico.
 */
export const historyLine = (point: ApplicationPoint) =>
  point.history?.length
    ? `Antes: ${[...point.history]
        .reverse()
        .map(
          (item) =>
            `${formatPointDate(item.date)} · ${formatDose(item)} · ${item.via}`,
        )
        .join("; ")}`
    : "";

const isApplication = (value: unknown): value is PointApplication => {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.date === "string" &&
    typeof item.dose === "number" &&
    DOSE_UNITS.includes(item.unit as DoseUnit) &&
    APPLICATION_VIAS.some((via) => via.value === item.via)
  );
};

const isPoint = (value: unknown): value is ApplicationPoint => {
  if (typeof value !== "object" || value === null) return false;
  const point = value as Record<string, unknown>;
  return (
    typeof point.x === "number" &&
    typeof point.y === "number" &&
    typeof point.region === "string" &&
    typeof point.dose === "number" &&
    DOSE_UNITS.includes(point.unit as DoseUnit) &&
    APPLICATION_VIAS.some((via) => via.value === point.via) &&
    typeof point.color === "string" &&
    typeof point.date === "string" &&
    (point.history === undefined ||
      (Array.isArray(point.history) && point.history.every(isApplication)))
  );
};

/**
 * Pontos de uma resposta guardada (`{ points: [...] }`), ou null se o formato
 * não for o esperado: a resposta chega como `unknown` da API.
 */
export function readApplicationMap(value: unknown): ApplicationPoint[] | null {
  if (typeof value !== "object" || value === null) return null;
  const points = (value as { points?: unknown }).points;
  if (!Array.isArray(points) || !points.every(isPoint)) return null;
  return points;
}
