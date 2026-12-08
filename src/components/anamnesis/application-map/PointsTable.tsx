import { cn } from "cn";
import {
  colorVar,
  formatDose,
  formatPointDate,
  historyLine,
  type DateGroup,
} from "@/components/anamnesis/application-map/application-map";
import type { ApplicationPoint } from "@/types/anamnesis";

/** Destaque: um ponto (mouse no ponto ou na linha) ou uma data (mouse no grupo). */
export type Highlight = { index: number } | { date: string } | null;

// Tabela dos pontos agrupada por data (linha da data, depois os
// pontos). Região, dose e via em colunas próprias, para a dose não se misturar
// com a via; a mesma grade vale para cabeçalho, linhas e total.
export function PointsTable({
  groups,
  editable,
  actionLabel,
  highlighted,
  onHighlight,
  onEdit,
  total,
}: {
  groups: DateGroup[];
  editable: boolean;
  actionLabel: (index: number) => string;
  highlighted: (point: ApplicationPoint, index: number) => boolean;
  onHighlight: (highlight: Highlight) => void;
  onEdit: (index: number) => void;
  total: string;
}) {
  const cols = "grid grid-cols-[minmax(0,1fr)_80px_56px] items-center gap-x-3";
  const shade = "bg-[color-mix(in_oklab,var(--muted)_60%,var(--card))]";

  return (
    <div className="overflow-hidden rounded-control border text-sm">
      <div
        className={cn(
          cols,
          shade,
          "border-b px-3 py-2 text-xs font-semibold text-muted-foreground",
        )}
      >
        <span>Região</span>
        <span className="text-right">Dose</span>
        <span className="text-center">Via</span>
      </div>

      {groups.length === 0 ? (
        <p className="px-3 py-4 text-center text-muted-foreground">
          {editable
            ? "Nenhum ponto ainda. Clique no rosto para marcar."
            : "Nenhum ponto marcado."}
        </p>
      ) : (
        groups.map((group) => (
          <div key={group.date} className="border-b last:border-b-0">
            {/* Linha da data: passar o mouse realça os pontos daquele dia. */}
            <div
              className={cn(
                cols,
                "px-3 pt-2.5 pb-1 text-xs font-semibold text-muted-foreground",
              )}
              onMouseEnter={() => onHighlight({ date: group.date })}
              onMouseLeave={() => onHighlight(null)}
            >
              {/* Só a data: a soma das doses fica na Dose total. */}
              <span className="col-span-3">{formatPointDate(group.date)}</span>
            </div>
            <ul className="divide-y">
              {group.points.map(({ point, index }) => {
                const content = (
                  <>
                    <span className="flex min-w-0 items-center gap-2.5 font-medium">
                      <span
                        style={colorVar(point.color)}
                        className="size-2.5 flex-none rounded-full bg-(--c) shadow-[0_0_0_3px_color-mix(in_srgb,var(--c)_28%,transparent)]"
                        aria-hidden="true"
                      />
                      {/* Quebra em vez de cortar: a região é a informação principal da linha. */}
                      <span className="min-w-0 break-words">
                        {point.region}
                        {/* O que já foi feito no mesmo lugar, numa linha discreta. */}
                        {point.history?.length ? (
                          <span className="block text-xs font-normal text-muted-foreground">
                            {historyLine(point)}
                          </span>
                        ) : null}
                      </span>
                    </span>
                    <span className="text-right font-semibold tabular-nums">
                      {formatDose(point)}
                    </span>
                    <span className="text-center">
                      <span className="inline-grid h-5.5 min-w-9 place-items-center rounded-md border bg-muted px-1.5 text-xs font-semibold">
                        {point.via}
                      </span>
                    </span>
                  </>
                );
                const rowClass = cn(
                  cols,
                  "w-full px-3 py-2.5 text-left",
                  highlighted(point, index) && "bg-muted",
                );
                const hover = {
                  onMouseEnter: () => onHighlight({ index }),
                  onMouseLeave: () => onHighlight(null),
                };
                return (
                  <li key={index}>
                    {editable ? (
                      <button
                        type="button"
                        className={cn(rowClass, "hover:bg-muted")}
                        onClick={() => onEdit(index)}
                        aria-label={`${point.region}: ${formatDose(point)}, ${point.via}. ${actionLabel(index)}`}
                        onFocus={() => onHighlight({ index })}
                        onBlur={() => onHighlight(null)}
                        {...hover}
                      >
                        {content}
                      </button>
                    ) : (
                      <div className={rowClass} {...hover}>
                        {content}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))
      )}

      {groups.length > 0 && (
        <div className={cn(cols, shade, "border-t px-3 py-2.5 font-semibold")}>
          <span>Dose total</span>
          <span className="col-span-2 text-right tabular-nums">{total}</span>
        </div>
      )}
    </div>
  );
}
