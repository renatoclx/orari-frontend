"use client";

import { useEffect, useState, type RefObject } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { loadSignatureFont, SIGNATURE_FONT_FAMILY } from "./signature-font";
import { drawTyped } from "./signature-typed";

/** Nomes longos viram rabisco; o limite também mantém o PNG pequeno. */
const MAX_NAME = 60;

type TypedSignatureProps = {
  value: string;
  onChange: (value: string) => void;
  /** O pai lê o tamanho desta área para exportar o PNG. */
  canvasRef: RefObject<HTMLCanvasElement | null>;
  fullscreen?: boolean;
  disabled?: boolean;
};

/** Campo de nome + prévia ao vivo na fonte cursiva (mesmo desenho do PNG final). */
export function TypedSignature({
  value,
  onChange,
  canvasRef,
  fullscreen = false,
  disabled = false,
}: TypedSignatureProps) {
  // Redesenha quando a fonte termina de carregar (o 1º desenho sairia comum).
  const [fontReady, setFontReady] = useState(false);

  useEffect(() => {
    let active = true;
    // Um único arquivo cobre o alfabeto todo: não depende do texto digitado.
    loadSignatureFont("").then(() => active && setFontReady(true));
    return () => {
      active = false;
    };
  }, []);

  // Ajusta o bitmap ao tamanho real (nítido em telas de alta densidade) e desenha.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !fontReady) return;
    function paint() {
      const target = canvasRef.current;
      const ctx = target?.getContext("2d");
      if (!target || !ctx) return;
      const { width, height } = target.getBoundingClientRect();
      const ratio = window.devicePixelRatio || 1;
      target.width = Math.round(width * ratio);
      target.height = Math.round(height * ratio);
      ctx.scale(ratio, ratio);
      drawTyped(ctx, value, width, height, SIGNATURE_FONT_FAMILY);
    }
    paint();
    const observer = new ResizeObserver(paint);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [canvasRef, value, fontReady]);

  return (
    <div className={cn("flex flex-col gap-2", fullscreen && "min-h-0 flex-1")}>
      <Input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        maxLength={MAX_NAME}
        disabled={disabled}
        aria-label="Seu nome"
        placeholder="Digite seu nome como quer que apareça"
        autoComplete="off"
      />
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="Prévia da assinatura"
        className={cn(
          "w-full rounded-card border bg-white",
          fullscreen ? "min-h-0 flex-1" : "h-48",
        )}
      />
    </div>
  );
}
