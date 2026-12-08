"use client";

import { useState } from "react";
import Image from "next/image";
import { toast } from "sonner";
import { cn } from "cn";
import {
  APPLICATION_MAP_IMAGE,
  MAX_APPLICATION_POINTS,
  canUndoPoint,
  colorVar,
  doseTotals,
  formatDose,
  formatPointDate,
  groupByDate,
  nextPointDefaults,
  pastApplications,
  pointFromClick,
  pointMode,
  pointPrefill,
  savePoint,
  undoPoint,
  type PointValues,
} from "@/components/anamnesis/application-map/application-map";
import { ApplicationPointDialog } from "@/components/anamnesis/application-map/ApplicationPointDialog";
import {
  PointsTable,
  type Highlight,
} from "@/components/anamnesis/application-map/PointsTable";
import type { ApplicationPoint } from "@/types/anamnesis";

type ApplicationMapProps = {
  points: ApplicationPoint[];
  onChange?: (points: ApplicationPoint[]) => void;
  /** Leitura (ficha): sem marcar, sem diálogo, imagem menor. */
  readOnly?: boolean;
  idPrefix: string;
  /**
   * Pontos já gravados em consultas anteriores (os primeiros da lista): não
   * saem do mapa; alterar um deles registra uma nova aplicação no mesmo lugar.
   */
  savedPoints?: ApplicationPoint[];
  /** Data da consulta em edição (AAAA-MM-DD): a sugerida para os pontos novos. */
  currentDate?: string;
};

// Diálogo: ponto novo (posição clicada) ou alteração (índice do ponto).
type Editing = { index: number } | { x: number; y: number };

/**
 * Mapa de aplicação: um só por ficha, que vai acumulando as aplicações. Rosto
 * fixo com os pontos e, ao lado, a tabela agrupada pela data da aplicação, com
 * o total por unidade. Os pontos não têm número (um número no rosto seria lido
 * como dose); a cor liga o ponto à linha da tabela.
 */
export function ApplicationMap({
  points,
  onChange,
  readOnly = false,
  idPrefix,
  savedPoints = [],
  currentDate,
}: ApplicationMapProps) {
  const [editing, setEditing] = useState<Editing | null>(null);
  // Aberto à parte do ponto em edição: ao fechar, o título e o botão Remover
  // não mudam durante a animação.
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState(0);
  const [highlight, setHighlight] = useState<Highlight>(null);
  const editable = !readOnly && Boolean(onChange);
  const groups = groupByDate(points);
  const latestDate = groups.at(-1)?.date;

  // Na edição, apagados são os de consultas anteriores ainda sem aplicação
  // nova; na leitura, os de datas anteriores à última aplicação.
  const faded = (point: ApplicationPoint, index: number) =>
    editable
      ? pointMode(savedPoints, index) === "reapply" &&
        !canUndoPoint(points, savedPoints, index)
      : groups.length > 1 && point.date !== latestDate;
  const highlighted = (point: ApplicationPoint, index: number) =>
    highlight !== null &&
    ("index" in highlight
      ? highlight.index === index
      : highlight.date === point.date);

  const startEditing = (next: Editing) => {
    setEditing(next);
    setSession((value) => value + 1);
    setOpen(true);
  };

  const handleImageClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!editable) return;
    if (points.length >= MAX_APPLICATION_POINTS) {
      toast.error(`O mapa aceita até ${MAX_APPLICATION_POINTS} pontos.`);
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    startEditing(pointFromClick(rect, event.clientX, event.clientY));
  };

  const editIndex = editing && "index" in editing ? editing.index : null;
  const mode = pointMode(savedPoints, editIndex);
  const saved = mode === "reapply" ? savedPoints[editIndex!] : null;

  const save = (values: PointValues) => {
    if (!editing || !onChange) return;
    const target = "index" in editing ? editing.index : editing;
    onChange(savePoint(points, savedPoints, target, values));
    setOpen(false);
  };

  const remove = () => {
    if (editIndex === null || !onChange) return;
    onChange(undoPoint(points, savedPoints, editIndex));
    setOpen(false);
  };

  // Ponto de consulta anterior recebe nova aplicação; o desta consulta, alteração.
  const actionLabel = (index: number) =>
    pointMode(savedPoints, index) === "reapply" ? "Nova aplicação" : "Alterar";

  const pointLabel = (point: ApplicationPoint) =>
    `${point.region}: ${formatDose(point)}, ${point.via}`;

  return (
    // A grade segue o espaço do mapa (container query), não a tela: no
    // formulário da ficha a coluna é estreita mesmo num monitor grande.
    <div className="@container">
      <div
        className={cn(
          "grid items-start gap-4",
          readOnly
            ? "@xl:grid-cols-[minmax(0,320px)_minmax(0,1fr)]"
            : "@2xl:grid-cols-[minmax(0,400px)_minmax(0,1fr)]",
        )}
      >
        {/* Contêiner do tamanho exato da imagem (sem padding): os pontos ficam
            em % dela, e qualquer faixa a mais deslocaria todos. */}
        <div
          onClick={handleImageClick}
          className={cn(
            "relative mx-auto w-full overflow-hidden rounded-control select-none",
            readOnly ? "max-w-80" : "max-w-100",
            editable && "cursor-crosshair",
          )}
        >
          <Image
            src={APPLICATION_MAP_IMAGE.src}
            width={APPLICATION_MAP_IMAGE.width}
            height={APPLICATION_MAP_IMAGE.height}
            alt="Rosto com a musculatura facial"
            // Imagem fixa e pequena, servida como está: o otimizador do Next a
            // buscaria sem os cookies e esbarraria no login (proxy).
            unoptimized
            className="pointer-events-none block h-auto w-full"
            draggable={false}
          />
          {points.map((point, index) => {
            const style = {
              ...colorVar(point.color),
              left: `${point.x}%`,
              top: `${point.y}%`,
            };
            const className = cn(
              "absolute -mt-2 -ml-2 size-4 rounded-full border-2 border-white bg-(--c) p-0 shadow-[0_0_0_4px_color-mix(in_srgb,var(--c)_28%,transparent),0_1px_3px_rgb(0_0_0/0.35)] transition",
              faded(point, index) && "opacity-45",
              highlighted(point, index) && "scale-135 opacity-100",
            );
            const hover = {
              onMouseEnter: () => setHighlight({ index }),
              onMouseLeave: () => setHighlight(null),
            };
            return editable ? (
              <button
                key={index}
                type="button"
                style={style}
                className={cn(className, "cursor-pointer hover:scale-135")}
                aria-label={`${pointLabel(point)}. ${actionLabel(index)}`}
                onClick={(event) => {
                  // Clicar no ponto altera; não cria outro ponto embaixo dele.
                  event.stopPropagation();
                  startEditing({ index });
                }}
                onFocus={() => setHighlight({ index })}
                onBlur={() => setHighlight(null)}
                {...hover}
              />
            ) : (
              <span
                key={index}
                style={style}
                className={className}
                title={`${pointLabel(point)} (${formatPointDate(point.date)})`}
                {...hover}
              />
            );
          })}
        </div>

        <PointsTable
          groups={groups}
          editable={editable}
          actionLabel={actionLabel}
          highlighted={highlighted}
          onHighlight={setHighlight}
          onEdit={(index) => startEditing({ index })}
          total={doseTotals(points)}
        />

        {/* Fora do contêiner da imagem: o clique no diálogo (portal) sobe pela
            árvore do React e, lá dentro, criaria um ponto novo. */}
        {editable && (
          <ApplicationPointDialog
            open={open}
            mode={mode}
            point={pointPrefill(
              points,
              savedPoints,
              editIndex,
              currentDate ?? "",
            )}
            history={saved ? pastApplications(saved) : []}
            minDate={saved?.date}
            defaults={{ ...nextPointDefaults(points), date: currentDate ?? "" }}
            idPrefix={idPrefix}
            session={session}
            onSave={save}
            onRemove={
              editIndex !== null && canUndoPoint(points, savedPoints, editIndex)
                ? remove
                : undefined
            }
            onOpenChange={setOpen}
          />
        )}
      </div>
    </div>
  );
}
