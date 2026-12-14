"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Eraser, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { RotateToSign } from "./RotateToSign";
import {
  drawStrokes,
  isBlank,
  strokesToPng,
  type Stroke,
} from "./signature-strokes";
import { useNeedsRotation } from "./use-landscape";

type SignaturePadProps = {
  onConfirm: (png: string) => void;
  onCancel: () => void;
  confirmLabel?: string;
  /** Ocupa todo o espaço do pai (assinatura presencial): o pai define a altura. */
  fullscreen?: boolean;
  disabled?: boolean;
};

/** Área para assinar com o dedo, caneta ou mouse (Pointer Events). */
export function SignaturePad({
  onConfirm,
  onCancel,
  confirmLabel = "Confirmar",
  fullscreen = false,
  disabled = false,
}: SignaturePadProps) {
  const needsRotation = useNeedsRotation();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Pontos relativos (0–1): girar o aparelho redesenha sem perder o traço.
  const strokesRef = useRef<Stroke[]>([]);
  const drawingRef = useRef(false);
  const [blank, setBlank] = useState(true);

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const { width, height } = canvas.getBoundingClientRect();
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.scale(ratio, ratio);
    const dark = document.documentElement.classList.contains("dark");
    drawStrokes(
      ctx,
      strokesRef.current,
      width,
      height,
      3,
      dark ? "#fff" : "#000",
    );
  }, []);

  // Redesenha quando a área muda de tamanho (girar, redimensionar) ou volta a existir.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const observer = new ResizeObserver(redraw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [redraw, needsRotation]);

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
    redraw();
  }

  function handleMove(event: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current) return;
    const stroke = strokesRef.current[strokesRef.current.length - 1];
    stroke.push(point(event));
    redraw();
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
            "w-full cursor-crosshair rounded-card border bg-white dark:bg-neutral-900",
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
          <X aria-hidden="true" />
          Cancelar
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
