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

/** Maior lado do PNG, em pixels: mantém o arquivo pequeno (limite de 200 KB). */
const EXPORT_MAX_SIDE = 600;
/** Tamanho seguro quando a área medida é inválida (zero, negativa, NaN). */
const FALLBACK_SIZE = { width: 600, height: 200 };
/** Espessura da caneta na tela, em pixels CSS. */
export const PEN_WIDTH = 3;

function isValidSize(width: number, height: number) {
  return width > 0 && height > 0 && Number.isFinite(width + height);
}

/**
 * Tamanho do PNG: a área de desenho reduzida/ampliada por um fator único, com
 * o maior lado em 600. Os dois lados mudam juntos, então nada sai esticado.
 */
export function exportSize(width: number, height: number) {
  if (!isValidSize(width, height)) return { ...FALLBACK_SIZE };
  const scale = EXPORT_MAX_SIDE / Math.max(width, height);
  return {
    width: Math.max(Math.round(width * scale), 1),
    height: Math.max(Math.round(height * scale), 1),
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
  // Mesmo fator do tamanho: a caneta fica com o aspecto da tela.
  const scale = isValidSize(width, height) ? size.width / width : 1;
  const pen = PEN_WIDTH * scale;
  drawStrokes(ctx, strokes, size.width, size.height, pen, "#000000");
  return canvas.toDataURL("image/png");
}
