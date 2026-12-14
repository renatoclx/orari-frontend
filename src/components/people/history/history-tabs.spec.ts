import { describe, expect, it } from "vitest";
import {
  parseHistoryTab,
  visibleHistoryTabs,
} from "@/components/people/history/history-tabs";

const ids = (tabs: { id: string }[]) => tabs.map((tab) => tab.id);

describe("visibleHistoryTabs", () => {
  it("só inclui Termos com a funcionalidade liberada", () => {
    expect(ids(visibleHistoryTabs({ anamnesis: false, terms: false }))).toEqual(
      ["agendamentos", "recorrencias", "pacotes", "pagamentos"],
    );
    expect(ids(visibleHistoryTabs({ anamnesis: false, terms: true }))).toEqual([
      "agendamentos",
      "recorrencias",
      "pacotes",
      "pagamentos",
      "termos",
    ]);
  });

  it("mantém Anamnese antes de Termos quando ambas aparecem", () => {
    expect(
      ids(visibleHistoryTabs({ anamnesis: true, terms: true })).slice(-2),
    ).toEqual(["anamnese", "termos"]);
  });
});

describe("parseHistoryTab", () => {
  const all = { anamnesis: true, terms: true };

  it("aceita uma aba visível", () => {
    expect(parseHistoryTab("termos", all)).toBe("termos");
  });

  it("cai em Agendamentos quando a aba não existe ou não está liberada", () => {
    expect(parseHistoryTab("termos", { anamnesis: true, terms: false })).toBe(
      "agendamentos",
    );
    expect(parseHistoryTab("xyz", all)).toBe("agendamentos");
    expect(parseHistoryTab(undefined, all)).toBe("agendamentos");
  });
});
