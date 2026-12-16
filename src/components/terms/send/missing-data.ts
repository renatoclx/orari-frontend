import {
  TERM_VARIABLES_BY_KEY,
  type TermVariableGroup,
} from "@/components/terms/term-variables";

export type MissingNotice = {
  text: string;
  link?: { href: string; label: string };
};

type Ids = { clientId: string; professionalId: string };
/** Quem pode abrir cada cadastro (o link some para quem não pode). */
type Access = { client: boolean; professional: boolean; company: boolean };

// Uma linha por dono do dado, na ordem em que aparecem no texto do aviso.
const GROUPS: { group: TermVariableGroup; prefix: string }[] = [
  { group: "Cliente", prefix: "Falta no cadastro do cliente" },
  { group: "Profissional", prefix: "Falta no cadastro do profissional" },
  { group: "Empresa", prefix: "Falta nos dados da empresa" },
];

/**
 * Agrupa as chaves de `missingFields` (corpo do erro da API) pelo dono do dado,
 * para o aviso apontar o cadastro certo: cliente, profissional ou empresa.
 */
export function buildMissingNotices(
  missingFields: string[],
  ids: Ids,
  access: Access,
): MissingNotice[] {
  const notices: MissingNotice[] = [];

  for (const { group, prefix } of GROUPS) {
    const labels = missingFields.flatMap((key) => {
      const variable = TERM_VARIABLES_BY_KEY.get(key);
      return variable?.group === group ? [variable.label] : [];
    });
    if (labels.length === 0) continue;

    const text = `${prefix}: ${labels.join(", ")}.`;
    if (group === "Cliente") {
      notices.push({
        text,
        ...(access.client &&
          ids.clientId && {
            link: {
              href: `/clientes/${ids.clientId}/editar`,
              label: "Alterar cliente",
            },
          }),
      });
    } else if (group === "Profissional") {
      notices.push({
        text,
        ...(access.professional &&
          ids.professionalId && {
            link: {
              href: `/profissionais/${ids.professionalId}/editar`,
              label: "Alterar profissional",
            },
          }),
      });
    } else {
      notices.push({
        text,
        ...(access.company && {
          link: { href: "/configuracoes", label: "Configurações da empresa" },
        }),
      });
    }
  }
  return notices;
}
