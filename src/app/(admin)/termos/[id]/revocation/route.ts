import { isUuid } from "@/lib/uuid";
import { ApiError } from "@/services/api";
import { getTermRevocationPdf } from "@/services/term.service";

// Dado pessoal: nada de cache, nem do navegador nem de proxy.
const NO_STORE = { "Cache-Control": "no-store" };

/**
 * Comprovante de revogação do termo. Mesmo papel do Route Handler do PDF
 * assinado: a API exige o token no cabeçalho, então este handler o lê do
 * cookie httpOnly e entrega os bytes. Erros voltam em JSON { message }.
 */
export async function GET(
  _request: Request,
  { params }: RouteContext<"/termos/[id]/revocation">,
) {
  const { id } = await params;
  if (!isUuid(id)) {
    return Response.json(
      { message: "Documento não encontrado." },
      { status: 404, headers: NO_STORE },
    );
  }

  try {
    const { bytes, contentType } = await getTermRevocationPdf(id);
    return new Response(bytes, {
      headers: {
        "Content-Type": contentType,
        // Nome genérico: cabeçalhos e logs não levam dado pessoal.
        "Content-Disposition": 'inline; filename="comprovante-revogacao.pdf"',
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
