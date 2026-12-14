import { describe, expect, it } from "vitest";
import { buildMissingNotices } from "@/components/terms/send/missing-data";

const ids = { clientId: "c1", professionalId: "p1" };
const all = { client: true, professional: true, company: true };

describe("buildMissingNotices", () => {
  it("uma linha por dono, com o link do cadastro certo", () => {
    expect(
      buildMissingNotices(
        ["client.document", "professional.registration", "company.city"],
        ids,
        all,
      ),
    ).toEqual([
      {
        text: "Falta no cadastro do cliente: CPF do cliente.",
        link: { href: "/clientes/c1/editar", label: "Alterar cliente" },
      },
      {
        text: "Falta no cadastro do profissional: Registro profissional.",
        link: {
          href: "/profissionais/p1/editar",
          label: "Alterar profissional",
        },
      },
      {
        text: "Falta nos dados da empresa: Cidade/UF da empresa.",
        link: { href: "/configuracoes", label: "Configurações da empresa" },
      },
    ]);
  });

  it("junta vários campos do mesmo dono", () => {
    const [line] = buildMissingNotices(
      ["company.city", "company.address"],
      ids,
      all,
    );
    expect(line.text).toBe(
      "Falta nos dados da empresa: Cidade/UF da empresa, Endereço da empresa.",
    );
  });

  it("sem acesso, mostra o texto sem link", () => {
    const lines = buildMissingNotices(["company.city", "client.phone"], ids, {
      client: false,
      professional: true,
      company: false,
    });
    expect(lines.every((line) => line.link === undefined)).toBe(true);
  });

  it("sem profissional escolhido, não há link do profissional", () => {
    const [line] = buildMissingNotices(
      ["professional.registration"],
      { clientId: "c1", professionalId: "" },
      all,
    );
    expect(line.link).toBeUndefined();
  });

  it("ignora chaves desconhecidas e de data", () => {
    expect(buildMissingNotices(["x.y", "date.today"], ids, all)).toEqual([]);
  });
});
