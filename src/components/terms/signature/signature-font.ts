import localFont from "next/font/local";

// Fonte cursiva da assinatura digitada. Hospedada no projeto (como as demais,
// ver layout.tsx): o next/font/google dependia de baixar do Google no dev.
const dancingScript = localFont({
  src: "../../../app/fonts/DancingScript-latin.woff2",
  weight: "400 700",
  display: "swap",
});

/** Nome da família gerada pelo Next, para usar no `ctx.font` do canvas. */
export const SIGNATURE_FONT_FAMILY = dancingScript.style.fontFamily;

/**
 * Espera a fonte carregar antes de desenhar: sem isso o canvas usaria a fonte
 * comum no primeiro desenho (o navegador só baixa a fonte quando alguém a usa).
 */
export async function loadSignatureFont(text: string): Promise<void> {
  try {
    await document.fonts.load(`600 48px ${SIGNATURE_FONT_FAMILY}`, text || "A");
  } catch {
    // Sem a fonte, o desenho segue com a fonte de reserva.
  }
}
