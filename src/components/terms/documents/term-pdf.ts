"use client";

import { toast } from "sonner";

/**
 * Baixa o PDF pelo Route Handler (ele leva o token do cookie). Se o documento
 * ainda está sendo gerado, a API responde 409 e a mensagem vai para o aviso.
 */
export async function downloadTermPdf(termId: string): Promise<void> {
  try {
    const response = await fetch(`/termos/${termId}/pdf`, {
      cache: "no-store",
    });
    if (response.status === 401) {
      // Navegação completa: o Route Handler apaga os cookies e leva ao login.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.href = "/session-expired";
      return;
    }
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as {
        message?: string;
      } | null;
      toast.error(body?.message ?? "Não foi possível baixar o PDF.");
      return;
    }
    // O arquivo vive só na memória da página: o link temporário é revogado em seguida.
    const url = URL.createObjectURL(await response.blob());
    const link = document.createElement("a");
    link.href = url;
    link.download = "termo.pdf";
    link.click();
    URL.revokeObjectURL(url);
  } catch {
    toast.error("Não foi possível baixar o PDF. Verifique sua conexão.");
  }
}
