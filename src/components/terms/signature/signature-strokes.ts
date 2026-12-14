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

/** Tamanho fixo do PNG: nítido e bem abaixo do limite de 200 KB da API. */
const EXPORT_WIDTH = 600;
const EXPORT_HEIGHT = 200;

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

/** Gera o PNG (data URL) em tamanho fixo, tinta preta sobre fundo branco. */
export function strokesToPng(strokes: Stroke[]): string {
  const canvas = document.createElement("canvas");
  canvas.width = EXPORT_WIDTH;
  canvas.height = EXPORT_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, EXPORT_WIDTH, EXPORT_HEIGHT);
  drawStrokes(ctx, strokes, EXPORT_WIDTH, EXPORT_HEIGHT, 3, "#000000");
  return canvas.toDataURL("image/png");
}
