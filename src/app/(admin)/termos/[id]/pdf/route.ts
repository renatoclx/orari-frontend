import { isUuid } from "@/lib/uuid";
import { ApiError } from "@/services/api";
import { getTermPdf } from "@/services/term.service";

// Termo assinado tem dado pessoal: nada de cache, nem do navegador nem de proxy.
const NO_STORE = { "Cache-Control": "no-store" };

/**
 * PDF do termo assinado. A API exige o token no cabeçalho, então um link
 * direto não serviria: este Route Handler lê o token do cookie httpOnly, busca
 * o PDF e entrega os bytes. Erros (inclusive o 409 de "ainda sendo gerado")
 * voltam em JSON { message }, que a tela mostra.
 */
export async function GET(
  _request: Request,
  { params }: RouteContext<"/termos/[id]/pdf">,
) {
  const { id } = await params;
  if (!isUuid(id)) {
    return Response.json(
      { message: "Documento não encontrado." },
      { status: 404, headers: NO_STORE },
    );
  }

  try {
    const { bytes, contentType } = await getTermPdf(id);
    return new Response(bytes, {
      headers: {
        "Content-Type": contentType,
        // Nome genérico: cabeçalhos e logs não levam dado pessoal.
        "Content-Disposition": 'inline; filename="documento.pdf"',
        ...NO_STORE,
      },
    });
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return Response.json(
      { message: error.message },
      // Falha de conexão (status 0) é 502 para o navegador.
      { status: error.status || 502, headers: NO_STORE },
    );
  }
}
