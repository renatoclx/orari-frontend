import { isUuid } from "@/lib/uuid";
import { ApiError } from "@/services/api";
import { getClientTermRevocationPdf } from "@/services/app-term.service";

// Dado pessoal: nada de cache, nem do navegador nem de proxy.
const NO_STORE = { "Cache-Control": "no-store" };

/**
 * Comprovante de revogação para o cliente no app. Igual ao Route Handler do
 * PDF: lê o token do cookie, busca os bytes e, em erro (inclusive o 409 de
 * "não revogado"), volta para a página do termo em vez de baixar um JSON.
 */
export async function GET(
  request: Request,
  { params }: RouteContext<"/app/menu/termos/[id]/revocation">,
) {
  const { id } = await params;
  // 303: o navegador segue com GET e mostra a página, sem baixar nada.
  const back = (path: string) =>
    new Response(null, {
      status: 303,
      headers: { Location: new URL(path, request.url).toString(), ...NO_STORE },
    });
  if (!isUuid(id)) return back("/app/menu/termos");

  try {
    const { bytes, contentType } = await getClientTermRevocationPdf(id);
    return new Response(bytes, {
      headers: {
        "Content-Type": contentType,
        // attachment: sem o atributo `download` no link, é isto que baixa o arquivo.
        // Nome genérico: cabeçalhos e logs não levam dado pessoal.
        "Content-Disposition":
          'attachment; filename="comprovante-revogacao.pdf"',
        ...NO_STORE,
      },
    });
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return back(`/app/menu/termos/${id}`);
  }
}
