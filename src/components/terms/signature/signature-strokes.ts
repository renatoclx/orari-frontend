/** Um traço do desenho; coordenadas relativas (0 a 1) à área de assinatura. */
export type Stroke = { x: number; y: number }[];

/**
 * Converte os pontos relativos em pixels. Guardar o desenho em 0–1 permite
 * redesenhar em qualquer tamanho (ex.: ao girar o aparelho) sem perder nada.
 */
export function scaleStrokes(
  strokes: Stroke[],
  width: number,
  height: number,
): { x: number; y: number }[][] {
  return strokes.map((stroke) =>
    stroke.map((point) => ({ x: point.x * width, y: point.y * height })),
  );
}

/** Menos de 3 pontos no total é um toque sem querer, não uma assinatura. */
export function isBlank(strokes: Stroke[]): boolean {
  const points = strokes.reduce((total, stroke) => total + stroke.length, 0);
  return points < 3;
}

const EXPORT_WIDTH = 600;
const EXPORT_MAX_HEIGHT = 600;
/** Espessura da caneta na tela, em pixels CSS. */
export const PEN_WIDTH = 3;

/**
 * Tamanho do PNG: largura fixa e altura na proporção da área de desenho, para
 * a assinatura não sair esticada. A altura tem teto para o arquivo ficar pequeno.
 */
export function exportSize(width: number, height: number) {
  const h = Math.round((EXPORT_WIDTH * height) / width);
  return {
    width: EXPORT_WIDTH,
    height: Math.min(Math.max(h, 1), EXPORT_MAX_HEIGHT),
  };
}

/** Desenha os traços (em pixels) com a mesma "caneta" na tela e no PNG. */
export function drawStrokes(
  ctx: CanvasRenderingContext2D,
  strokes: Stroke[],
  width: number,
  height: number,
  lineWidth: number,
  color: string,
) {
  ctx.lineWidth = lineWidth;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  for (const stroke of scaleStrokes(strokes, width, height)) {
    if (stroke.length === 1) {
      // Toque simples vira um ponto.
      ctx.beginPath();
      ctx.arc(stroke[0].x, stroke[0].y, lineWidth / 2, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    ctx.beginPath();
    stroke.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.stroke();
  }
}

/**
 * Gera o PNG (data URL), preto sobre fundo branco, na proporção da área de
 * desenho (`width` x `height`, em pixels CSS). A caneta acompanha a escala.
 */
export function strokesToPng(
  strokes: Stroke[],
  width: number,
  height: number,
): string {
  const size = exportSize(width, height);
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, size.width, size.height);
  const pen = (PEN_WIDTH * size.width) / width;
  drawStrokes(ctx, strokes, size.width, size.height, pen, "#000000");
  return canvas.toDataURL("image/png");
}
