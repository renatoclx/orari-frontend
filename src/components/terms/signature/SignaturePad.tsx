"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Eraser, X, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { RotateToSign } from "./RotateToSign";
import {
  drawStrokes,
  isBlank,
  PEN_WIDTH,
  strokesToPng,
  type Stroke,
} from "./signature-strokes";
import { useNeedsRotation } from "./use-landscape";

// O papel é branco nos dois temas, então a tinta é sempre escura.
const INK = "#000";

type SignaturePadProps = {
  onConfirm: (png: string) => void;
  onCancel: () => void;
  confirmLabel?: string;
  cancelLabel?: string;
  cancelIcon?: LucideIcon;
  /** Ocupa todo o espaço do pai (assinatura presencial): o pai define a altura. */
  fullscreen?: boolean;
  disabled?: boolean;
};

/** Área para assinar com o dedo, caneta ou mouse (Pointer Events). */
export function SignaturePad({
  onConfirm,
  onCancel,
  confirmLabel = "Confirmar",
  cancelLabel = "Cancelar",
  cancelIcon: CancelIcon = X,
  fullscreen = false,
  disabled = false,
}: SignaturePadProps) {
  const needsRotation = useNeedsRotation();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Pontos relativos (0–1): girar o aparelho redesenha sem perder o traço.
  const strokesRef = useRef<Stroke[]>([]);
  const drawingRef = useRef(false);
  const [blank, setBlank] = useState(true);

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
    if (!canvas) return;
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [resize, needsRotation]);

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
    strokesRef.current = [];
    setBlank(true);
    redraw();
  }

  return (
    <div
      className={cn(
        "flex flex-col gap-3",
        fullscreen && "h-full min-h-0 w-full flex-1",
      )}
    >
      {needsRotation ? (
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
      <div className="flex flex-wrap justify-end gap-2">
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
          disabled={disabled || blank}
        >
          <Eraser aria-hidden="true" />
          Limpar
        </Button>
        <Button
          type="button"
          onClick={() => {
            const rect = canvasRef.current?.getBoundingClientRect();
            if (!rect) return;
            onConfirm(
              strokesToPng(strokesRef.current, rect.width, rect.height),
            );
          }}
          disabled={disabled || blank || needsRotation}
        >
          <Check aria-hidden="true" />
          {confirmLabel}
        </Button>
      </div>
    </div>
  );
}
