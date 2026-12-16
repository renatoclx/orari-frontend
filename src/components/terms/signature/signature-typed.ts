/** Fração da altura da área usada como fonte máxima da assinatura digitada. */
const MAX_FONT_RATIO = 0.6;
/** Tamanho seguro quando a altura medida é inválida. */
const FALLBACK_FONT = 72;
/** Abaixo disso a assinatura fica ilegível: preferimos cortar a margem. */
const MIN_FONT = 8;
/** Margem lateral (fração da largura) para a letra não encostar na borda. */
const SIDE_MARGIN = 0.05;
/** Tinta igual à do desenho (o papel é branco nos dois temas). */
export const TYPED_INK = "#000";

/** Limite do campo de nome; também mantém o PNG pequeno. */
export const MAX_TYPED_NAME = 60;

/** Corta o nome sugerido no limite do campo, senão o usuário não conseguiria digitar. */
export function clampTypedName(name: string): string {
  return name.slice(0, MAX_TYPED_NAME);
}

/** Nome vazio ou só com espaços não é assinatura. */
export function isTypedBlank(text: string): boolean {
  return text.trim().length === 0;
}

/** Maior fonte para a altura da área; o nome curto nunca vira um borrão gigante. */
export function typedMaxFontSize(height: number): number {
  if (!(height > 0) || !Number.isFinite(height)) return FALLBACK_FONT;
  return height * MAX_FONT_RATIO;
}

/**
 * Fonte que faz o texto caber na largura. A largura do texto cresce na mesma
 * proporção da fonte, então basta medir uma vez num tamanho de referência.
 */
export function fitFontSize(options: {
  widthAtRef: number;
  refSize: number;
  maxWidth: number;
  maxSize: number;
}): number {
  const { widthAtRef, refSize, maxWidth, maxSize } = options;
  if (
    !(widthAtRef > 0) ||
    !(maxWidth > 0) ||
    !Number.isFinite(widthAtRef + maxWidth)
  ) {
    return maxSize;
  }
  const fitted = (refSize * maxWidth) / widthAtRef;
  return Math.max(Math.min(fitted, maxSize), MIN_FONT);
}

/** Escreve o nome centralizado, na fonte indicada, ocupando a área `width` x `height`. */
export function drawTyped(
  ctx: CanvasRenderingContext2D,
  text: string,
  width: number,
  height: number,
  fontFamily: string,
) {
  const name = text.trim();
  if (!name) return;
  const ref = 100;
  ctx.font = `600 ${ref}px ${fontFamily}`;
  const size = fitFontSize({
    widthAtRef: ctx.measureText(name).width,
    refSize: ref,
    maxWidth: width * (1 - 2 * SIDE_MARGIN),
    maxSize: typedMaxFontSize(height),
  });
  ctx.font = `600 ${size}px ${fontFamily}`;
  ctx.fillStyle = TYPED_INK;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(name, width / 2, height / 2);
}

/** PNG (data URL) do nome, preto sobre branco, no mesmo tamanho/regras do desenho. */
export function typedToPng(
  text: string,
  size: { width: number; height: number },
  fontFamily: string,
): string {
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, size.width, size.height);
  drawTyped(ctx, text, size.width, size.height, fontFamily);
  return canvas.toDataURL("image/png");
}
