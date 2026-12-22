import { isUuid } from "@/lib/uuid";
import { ApiError } from "@/services/api";
import { getClientTermPdf } from "@/services/app-term.service";

// Termo assinado tem dado pessoal: nada de cache, nem do navegador nem de proxy.
const NO_STORE = { "Cache-Control": "no-store" };

/**
 * PDF do termo para o cliente no app. A API exige o token no cabeçalho, então
 * este Route Handler lê o token do cookie do app, busca o PDF e entrega os
 * bytes. Em erro (inclusive o 409 de "ainda sendo gerado") volta para a página
 * do termo: o link não tem `download`, então o celular não salva um JSON de
 * erro como se fosse "termo.pdf".
 */
export async function GET(
  request: Request,
  { params }: RouteContext<"/app/menu/termos/[id]/pdf">,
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
    const { bytes, contentType } = await getClientTermPdf(id);
    return new Response(bytes, {
      headers: {
        "Content-Type": contentType,
        // attachment: sem o atributo `download` no link, é isto que baixa o arquivo.
        // Nome genérico: cabeçalhos e logs não levam dado pessoal.
        "Content-Disposition": 'attachment; filename="documento.pdf"',
        ...NO_STORE,
      },
    });
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return back(`/app/menu/termos/${id}`);
  }
}
