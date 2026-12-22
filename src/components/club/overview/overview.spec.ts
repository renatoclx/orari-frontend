import { describe, expect, it } from "vitest";
import {
  activePreset,
  periodTitle,
  weekOf,
} from "@/components/club/overview/overview-filters";
import {
  chargesText,
  inUse,
  outOfUseText,
  usageNotes,
  visitsPerSubscriberText,
} from "@/components/club/overview/overview-text";
import type { ClubUsageByClub } from "@/types/club";

// O Intl separa "R$" do valor com um espaço que não quebra.
const plain = (text: string | null) => text?.replace(/\u00a0/g, " ");

// 22/12/2026 é terça-feira.
const today = "2026-12-22";
const empty = { from: "", to: "" };

describe("período da Visão geral", () => {
  it("a semana vai de segunda a domingo, inclusive no próprio domingo", () => {
    const week = { from: "2026-12-21", to: "2026-12-27" };
    expect(weekOf(today)).toEqual(week);
    expect(weekOf("2026-12-21")).toEqual(week);
    expect(weekOf("2026-12-27")).toEqual(week);
  });

  it("marca o atalho em uso; sem datas, é o mês", () => {
    expect(activePreset(empty, today)?.id).toBe("month");
    expect(activePreset({ from: today, to: today }, today)?.id).toBe("today");
    expect(activePreset(weekOf(today), today)?.id).toBe("week");
    expect(
      activePreset({ from: "2026-12-01", to: "2026-12-10" }, today),
    ).toBeUndefined();
  });

  it("o título diz os dias", () => {
    expect(periodTitle(empty, today)).toBe("Este mês, de 01/12 a 31/12");
    expect(periodTitle({ from: today, to: today }, today)).toBe("Hoje, 22/12");
    expect(periodTitle({ from: "2025-11-01", to: "2025-11-15" }, today)).toBe(
      "De 01/11/2025 a 15/11/2025",
    );
    expect(periodTitle({ from: "2025-11-01", to: "2025-11-01" }, today)).toBe(
      "01/11/2025",
    );
  });
});

describe("textos da Visão geral", () => {
  const subscribers = {
    ACTIVE: 5,
    LATE: 2,
    ENDING: 1,
    SUSPENDED: 0,
    AWAITING_PAYMENT: 0,
  };

  it("usa o clube quem está em dia, em atraso no prazo ou cancelado em uso", () => {
    expect(inUse({ ...subscribers, SUSPENDED: 3, AWAITING_PAYMENT: 4 })).toBe(
      8,
    );
  });

  it("conta quem não pode usar", () => {
    expect(outOfUseText(subscribers)).toBe("Nenhum suspenso");
    expect(
      outOfUseText({ ...subscribers, SUSPENDED: 1, AWAITING_PAYMENT: 2 }),
    ).toBe("1 suspenso, 2 aguardando pagamento");
  });

  it("cobranças e média de visitas", () => {
    expect(chargesText(0)).toBe("Nada em aberto");
    expect(chargesText(1)).toBe("1 cobrança");
    expect(chargesText(3)).toBe("3 cobranças");
    expect(visitsPerSubscriberText(2.5)).toBe("2,5 por assinante");
    expect(visitsPerSubscriberText(null)).toBe("Nenhum assinante no período");
  });
});

describe("usageNotes", () => {
  const club: ClubUsageByClub = {
    clubId: "c",
    clubName: "Gold",
    subscribers: 1,
    paid: "170.00",
    visits: 8,
    regularValue: "400.00",
    visitsWithoutPrice: 0,
    commissions: "100.00",
    commissionsAbovePaid: false,
  };

  it("usar mais do que pagou não gera aviso", () => {
    expect(usageNotes(club)).toEqual({ alert: null, missing: null });
  });

  it("avisa a comissão acima do pago e as visitas sem preço", () => {
    const notes = usageNotes({
      ...club,
      commissions: "200.00",
      commissionsAbovePaid: true,
      visitsWithoutPrice: 1,
    });
    expect(plain(notes.alert)).toBe(
      "Clube Gold: as comissões (R$ 200,00) passaram do que os assinantes pagaram (R$ 170,00).",
    );
    expect(notes.missing).toBe(
      "Clube Gold: 1 visita ficou fora da conta, porque o serviço não tem preço.",
    );
  });
});
