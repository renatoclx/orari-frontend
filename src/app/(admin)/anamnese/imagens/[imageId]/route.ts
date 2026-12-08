import { isUuid } from "@/lib/uuid";
import { ApiError } from "@/services/api";
import { getAnamnesisImage } from "@/services/anamnesis.service";

const NO_STORE = { "Cache-Control": "no-store" };

/**
 * Foto de uma resposta do tipo Imagem (?variant=thumb|full, padrão full). A API
 * exige o token no cabeçalho, então a tag <img> não a buscaria direto: este
 * Route Handler lê o token do cookie httpOnly e repassa os bytes. Erros voltam
 * em JSON { message }, sem cache.
 */
export async function GET(
  request: Request,
  { params }: RouteContext<"/anamnese/imagens/[imageId]">,
) {
  const { imageId } = await params;
  if (!isUuid(imageId)) {
    return Response.json(
      { message: "Foto não encontrada." },
      { status: 404, headers: NO_STORE },
    );
  }

  const variant =
    new URL(request.url).searchParams.get("variant") === "thumb"
      ? "thumb"
      : "full";

  try {
    const { bytes, contentType } = await getAnamnesisImage(imageId, variant);
    return new Response(bytes, {
      headers: {
        "Content-Type": contentType,
        // Dado de saúde: só no navegador de quem abriu, por pouco tempo (a
        // galeria reabre sem baixar tudo de novo).
        "Cache-Control": "private, max-age=300",
      },
    });
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return Response.json(
      { message: error.message },
      { status: error.status || 502, headers: NO_STORE },
    );
  }
}
