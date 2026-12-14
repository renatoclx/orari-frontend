"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Eraser, X, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { RotateToSign } from "./RotateToSign";
import { loadSignatureFont, SIGNATURE_FONT_FAMILY } from "./signature-font";
import { clampTypedName, isTypedBlank, typedToPng } from "./signature-typed";
import { TypedSignature } from "./TypedSignature";
import type { TermSignatureStyle } from "@/types/term-document";
import {
  exportSize,
  drawStrokes,
  isBlank,
  PEN_WIDTH,
  strokesToPng,
  type Stroke,
} from "./signature-strokes";
import { useNeedsRotation } from "./use-landscape";

// O papel é branco nos dois temas, então a tinta é sempre escura.
const INK = "#000";

/** O PNG e a forma como foi feito (desenhado ou digitado). */
export type SignatureResult = { image: string; style: TermSignatureStyle };

const MODES: { style: TermSignatureStyle; label: string }[] = [
  { style: "DRAWN", label: "Desenhar" },
  { style: "TYPED", label: "Digitar" },
];

type SignaturePadProps = {
  onConfirm: (result: SignatureResult) => void;
  /** Nome já preenchido na opção "Digitar". */
  suggestedName?: string;
  onCancel: () => void;
  confirmLabel?: string;
  cancelLabel?: string;
  cancelIcon?: LucideIcon;
  /** Ocupa todo o espaço do pai (assinatura presencial): o pai define a altura. */
  fullscreen?: boolean;
  disabled?: boolean;
  /** App do cliente: botões `h-12`, de mesma largura, em uma só linha. */
  appActions?: boolean;
};

/** Área para assinar com o dedo, caneta ou mouse (Pointer Events). */
export function SignaturePad({
  onConfirm,
  suggestedName = "",
  onCancel,
  confirmLabel = "Confirmar",
  cancelLabel = "Cancelar",
  cancelIcon: CancelIcon = X,
  fullscreen = false,
  disabled = false,
  appActions = false,
}: SignaturePadProps) {
  const needsRotation = useNeedsRotation();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Pontos relativos (0–1): girar o aparelho redesenha sem perder o traço.
  const strokesRef = useRef<Stroke[]>([]);
  const drawingRef = useRef(false);
  const [blank, setBlank] = useState(true);
  const [mode, setMode] = useState<TermSignatureStyle>("DRAWN");
  const [typedName, setTypedName] = useState(() =>
    clampTypedName(suggestedName),
  );
  const typedCanvasRef = useRef<HTMLCanvasElement>(null);
  // Evita confirmar duas vezes enquanto a fonte carrega.
  const [confirming, setConfirming] = useState(false);
  const typing = mode === "TYPED";

  // Contexto já na escala da tela (após resize); a caneta é sempre preta no papel branco.
  const context = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return null;
    return { canvas, ctx };
  }, []);

  // Limpa e redesenha tudo, sem mexer no tamanho do canvas.
  const redraw = useCallback(() => {
    const target = context();
    if (!target) return;
    const { width, height } = target.canvas.getBoundingClientRect();
    target.ctx.clearRect(0, 0, width, height);
    drawStrokes(target.ctx, strokesRef.current, width, height, PEN_WIDTH, INK);
  }, [context]);

  // Só aqui o canvas muda de tamanho (zera o bitmap): por isso o redesenho vem junto.
  const resize = useCallback(() => {
    const target = context();
    if (!target) return;
    const { width, height } = target.canvas.getBoundingClientRect();
    const ratio = window.devicePixelRatio || 1;
    target.canvas.width = Math.round(width * ratio);
    target.canvas.height = Math.round(height * ratio);
    target.ctx.scale(ratio, ratio);
    redraw();
  }, [context, redraw]);

  // Redimensiona quando a área muda de tamanho (girar, redimensionar) ou volta a existir.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return; // na opção "Digitar" não há canvas de desenho
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [resize, needsRotation, typing]);

  function point(event: React.PointerEvent<HTMLCanvasElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width,
      y: (event.clientY - rect.top) / rect.height,
    };
  }

  function handleDown(event: React.PointerEvent<HTMLCanvasElement>) {
    if (disabled) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drawingRef.current = true;
    strokesRef.current.push([point(event)]);
    redraw(); // só o ponto inicial: o traço ainda tem 1 ponto
  }

  function handleMove(event: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current) return;
    const stroke = strokesRef.current[strokesRef.current.length - 1];
    const previous = stroke[stroke.length - 1];
    const next = point(event);
    stroke.push(next);
    // Desenha só o trecho novo: redesenhar tudo a cada movimento pesa no celular.
    const target = context();
    if (!target) return;
    const { width, height } = target.canvas.getBoundingClientRect();
    drawStrokes(target.ctx, [[previous, next]], width, height, PEN_WIDTH, INK);
  }

  function handleUp() {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    setBlank(isBlank(strokesRef.current));
  }

  function handleClear() {
    if (typing) {
      setTypedName("");
      return;
    }
    strokesRef.current = [];
    setBlank(true);
    redraw();
  }

  // Digitar: espera a fonte e exporta no mesmo tamanho/regras do desenho.
  async function confirmTyped() {
    const rect = typedCanvasRef.current?.getBoundingClientRect();
    if (!rect || confirming) return;
    setConfirming(true);
    await loadSignatureFont();
    setConfirming(false);
    onConfirm({
      image: typedToPng(
        typedName,
        exportSize(rect.width, rect.height),
        SIGNATURE_FONT_FAMILY,
      ),
      style: "TYPED",
    });
  }

  return (
    <div
      className={cn(
        "flex flex-col gap-3",
        fullscreen && "h-full min-h-0 w-full flex-1 gap-2",
      )}
    >
      {/* Duas opções lado a lado; a escolhida fica destacada (aria-pressed). */}
      <div className="flex gap-2" role="group" aria-label="Forma de assinar">
        {MODES.map((option) => (
          <Button
            key={option.style}
            type="button"
            variant="outline"
            size="sm"
            aria-pressed={mode === option.style}
            disabled={disabled}
            onClick={() => setMode(option.style)}
            className={cn(
              "aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary",
              appActions && "h-12 flex-1",
            )}
          >
            {option.label}
          </Button>
        ))}
      </div>
      {typing ? (
        <TypedSignature
          value={typedName}
          onChange={setTypedName}
          canvasRef={typedCanvasRef}
          fullscreen={fullscreen}
          disabled={disabled}
        />
      ) : needsRotation ? (
        <RotateToSign />
      ) : (
        <canvas
          ref={canvasRef}
          aria-label="Área de assinatura"
          onPointerDown={handleDown}
          onPointerMove={handleMove}
          onPointerUp={handleUp}
          onPointerCancel={handleUp}
          // touch-action none: o dedo desenha em vez de rolar a página.
          style={{ touchAction: "none" }}
          className={cn(
            "w-full cursor-crosshair rounded-card border bg-white",
            fullscreen ? "min-h-0 flex-1" : "h-48",
          )}
        />
      )}
      {/* No app, uma linha só (o celular deitado tem pouca altura). */}
      <div
        className={cn(
          "flex gap-2",
          appActions
            ? "[&>button]:h-12 [&>button]:flex-1"
            : "flex-wrap justify-end",
        )}
      >
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={disabled}
        >
          <CancelIcon aria-hidden="true" />
          {cancelLabel}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={handleClear}
          disabled={disabled || (typing ? isTypedBlank(typedName) : blank)}
        >
          <Eraser aria-hidden="true" />
          Limpar
        </Button>
        <Button
          type="button"
          onClick={() => {
            if (typing) {
              void confirmTyped();
              return;
            }
            const rect = canvasRef.current?.getBoundingClientRect();
            if (!rect) return;
            onConfirm({
              image: strokesToPng(strokesRef.current, rect.width, rect.height),
              style: "DRAWN",
            });
          }}
          disabled={
            disabled ||
            confirming ||
            (typing ? isTypedBlank(typedName) : blank || needsRotation)
          }
        >
          <Check aria-hidden="true" />
          {confirmLabel}
        </Button>
      </div>
    </div>
  );
}
