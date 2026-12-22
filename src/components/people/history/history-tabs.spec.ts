import { describe, expect, it } from "vitest";
import {
  parseHistoryTab,
  visibleHistoryTabs,
} from "@/components/people/history/history-tabs";

const ids = (tabs: { id: string }[]) => tabs.map((tab) => tab.id);

describe("visibleHistoryTabs", () => {
  it("só inclui Termos com a funcionalidade liberada", () => {
    expect(
      ids(visibleHistoryTabs({ anamnesis: false, terms: false, club: false })),
    ).toEqual(["agendamentos", "recorrencias", "pacotes", "pagamentos"]);
    expect(
      ids(visibleHistoryTabs({ anamnesis: false, terms: true, club: false })),
    ).toEqual([
      "agendamentos",
      "recorrencias",
      "pacotes",
      "pagamentos",
      "termos",
    ]);
  });

  it("inclui Clube, depois de Pacotes, com a funcionalidade liberada", () => {
    expect(
      ids(visibleHistoryTabs({ anamnesis: false, terms: false, club: true })),
    ).toEqual([
      "agendamentos",
      "recorrencias",
      "pacotes",
      "clube",
      "pagamentos",
    ]);
  });

  it("mantém Anamnese antes de Termos quando ambas aparecem", () => {
    expect(
      ids(
        visibleHistoryTabs({ anamnesis: true, terms: true, club: false }),
      ).slice(-2),
    ).toEqual(["anamnese", "termos"]);
  });
});

describe("parseHistoryTab", () => {
  const all = { anamnesis: true, terms: true, club: false };

  it("aceita uma aba visível", () => {
    expect(parseHistoryTab("termos", all)).toBe("termos");
  });

  it("cai em Agendamentos quando a aba não existe ou não está liberada", () => {
    expect(
      parseHistoryTab("termos", { anamnesis: true, terms: false, club: false }),
    ).toBe("agendamentos");
    expect(parseHistoryTab("xyz", all)).toBe("agendamentos");
    expect(parseHistoryTab(undefined, all)).toBe("agendamentos");
  });
});
