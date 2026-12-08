import { describe, expect, it } from "vitest";
import type { ApplicationPoint } from "@/types/anamnesis";
import {
  doseTotals,
  groupByDate,
  nextPointDefaults,
  parseDose,
  pointFromClick,
  historyLine,
  pastApplications,
  canUndoPoint,
  pointMode,
  pointPrefill,
  readApplicationMap,
  reapplyPoint,
  savePoint,
  undoPoint,
} from "./application-map";

const point = (dose: number, unit: "U" | "ml"): ApplicationPoint => ({
  x: 0,
  y: 0,
  region: "r",
  dose,
  unit,
  via: "IM",
  color: "#2563EB",
  date: "2026-12-08",
});

describe("mapa de aplicação", () => {
  it("pointFromClick: posição em % da imagem, 2 casas, presa entre 0 e 100", () => {
    const rect = { left: 100, top: 50, width: 400, height: 517 };
    expect(pointFromClick(rect, 300, 50 + 517 / 4)).toEqual({ x: 50, y: 25 });
    expect(pointFromClick(rect, 133.333, 50)).toEqual({ x: 8.33, y: 0 });
    expect(pointFromClick(rect, 90, 600)).toEqual({ x: 0, y: 100 });
  });

  it("parseDose: aceita vírgula ou ponto, recusa zero, excesso e 3 casas", () => {
    expect(parseDose("1,5")).toBe(1.5);
    expect(parseDose(" 6 ")).toBe(6);
    expect(parseDose("1.5")).toBe(1.5);
    for (const bad of ["", "0", "-2", "10000", "1,555", "abc"]) {
      expect(parseDose(bad)).toBeNull();
    }
  });

  it("doseTotals: separa por unidade, U antes de ml", () => {
    expect(doseTotals([point(4, "U"), point(6, "U")])).toBe("10 U");
    expect(doseTotals([point(1.5, "ml"), point(4, "U")])).toBe("4 U · 1,5 ml");
    expect(doseTotals([point(0.1, "ml"), point(0.2, "ml")])).toBe("0,3 ml");
    expect(doseTotals([])).toBe("");
  });

  it("nextPointDefaults: herda cor e unidade do último ponto", () => {
    expect(nextPointDefaults([])).toEqual({ color: "#2563EB", unit: "U" });
    expect(
      nextPointDefaults([
        {
          x: 1,
          y: 1,
          region: "a",
          dose: 1,
          unit: "ml",
          via: "SC",
          color: "#EF4444",
          date: "2026-12-08",
        },
      ]),
    ).toEqual({ color: "#EF4444", unit: "ml" });
  });

  it("readApplicationMap: devolve os pontos ou null", () => {
    const valid = {
      x: 1,
      y: 2,
      region: "a",
      dose: 1,
      unit: "U",
      via: "IM",
      color: "#2563EB",
      date: "2026-12-08",
    };
    expect(readApplicationMap({ points: [valid] })).toEqual([valid]);
    expect(readApplicationMap([valid])).toBeNull();
    expect(
      readApplicationMap({ points: [{ ...valid, dose: "1" }] }),
    ).toBeNull();
    expect(readApplicationMap(null)).toBeNull();
    // Todo ponto tem data: sem ela, o formato não é o esperado.
    expect(
      readApplicationMap({ points: [{ ...valid, date: undefined }] }),
    ).toBeNull();
  });

  it("groupByDate: as datas em ordem cronológica, mesmo marcadas fora de ordem", () => {
    const late = { ...point(2, "U"), date: "2026-12-08" };
    const early = { ...point(1, "U"), date: "2026-12-05" };
    expect(groupByDate([late, early]).map((group) => group.date)).toEqual([
      "2026-12-05",
      "2026-12-08",
    ]);
  });

  it("groupByDate: agrupa com o índice de cada ponto, sem subtotal (o total fica só no fim)", () => {
    const a = { ...point(4, "U"), date: "2026-12-01" };
    const b = { ...point(1.5, "ml"), date: "2026-12-01" };
    const c = { ...point(2, "U"), date: "2026-12-15" };
    expect(groupByDate([a, b, c])).toEqual([
      {
        date: "2026-12-01",
        points: [
          { point: a, index: 0 },
          { point: b, index: 1 },
        ],
      },
      { date: "2026-12-15", points: [{ point: c, index: 2 }] },
    ]);
  });

  it("reapplyPoint: nova aplicação num ponto gravado leva a atual para o histórico", () => {
    const saved: ApplicationPoint = {
      ...point(4, "U"),
      via: "ID",
      date: "2026-12-01",
      history: [{ date: "2026-11-01", dose: 2, unit: "U", via: "IM" }],
    };
    const next = reapplyPoint(saved, {
      region: "Frontal",
      dose: 1.5,
      unit: "ml",
      via: "SC",
      color: "#EF4444",
      date: "2026-12-08",
    });
    expect(next).toEqual({
      x: 0,
      y: 0,
      region: "Frontal",
      dose: 1.5,
      unit: "ml",
      via: "SC",
      color: "#EF4444",
      date: "2026-12-08",
      history: [
        { date: "2026-11-01", dose: 2, unit: "U", via: "IM" },
        { date: "2026-12-01", dose: 4, unit: "U", via: "ID" },
      ],
    });
    // Alterar de novo na mesma consulta parte do gravado: o histórico não dobra.
    expect(reapplyPoint(saved, { ...next, dose: 3 }).history).toHaveLength(2);
  });

  it("pastApplications: o que já foi feito no ponto, da mais recente para a mais antiga", () => {
    const saved: ApplicationPoint = {
      ...point(4, "U"),
      date: "2026-12-01",
      history: [{ date: "2026-11-01", dose: 2, unit: "U", via: "IM" }],
    };
    expect(pastApplications(saved)).toEqual([
      { date: "2026-12-01", dose: 4, unit: "U", via: "IM" },
      { date: "2026-11-01", dose: 2, unit: "U", via: "IM" },
    ]);
    expect(pastApplications(point(4, "U"))).toEqual([
      { date: "2026-12-08", dose: 4, unit: "U", via: "IM" },
    ]);
  });

  it("readApplicationMap: lê o histórico do ponto", () => {
    const history = [{ date: "2026-11-01", dose: 2, unit: "U", via: "IM" }];
    expect(
      readApplicationMap({ points: [{ ...point(4, "U"), history }] }),
    ).toEqual([{ ...point(4, "U"), history }]);
    expect(
      readApplicationMap({ points: [{ ...point(4, "U"), history: "x" }] }),
    ).toBeNull();
  });

  it("historyLine: aplicações anteriores, da mais recente para a mais antiga", () => {
    expect(
      historyLine({
        ...point(4, "U"),
        history: [
          { date: "2026-08-01", dose: 4, unit: "U", via: "ID" },
          { date: "2026-09-10", dose: 1.5, unit: "ml", via: "SC" },
        ],
      }),
    ).toBe("Antes: 10/09/2026 · 1,5 ml · SC; 01/08/2026 · 4 U · ID");
    expect(historyLine(point(4, "U"))).toBe("");
  });

  describe("ponto em edição: desta consulta ou de consulta anterior", () => {
    const old: ApplicationPoint = {
      ...point(4, "U"),
      region: "Antigo",
      date: "2026-12-01",
    };
    const fresh: ApplicationPoint = { ...point(2, "U"), region: "Novo" };
    const saved = [old];
    const values = {
      region: "Antigo",
      dose: 3,
      unit: "U" as const,
      via: "SC" as const,
      color: "#2563EB",
      date: "2026-12-08",
    };
    const reapplied = reapplyPoint(old, values);

    it("pointMode: novo, alteração (desta consulta) ou nova aplicação (anterior)", () => {
      expect(pointMode(saved, null)).toBe("new");
      expect(pointMode(saved, 1)).toBe("edit");
      expect(pointMode(saved, 0)).toBe("reapply");
    });

    it("pointPrefill: nova aplicação ainda não feita abre com a data da consulta", () => {
      expect(pointPrefill([old, fresh], saved, 0, "2026-12-08")).toMatchObject({
        dose: 4,
        date: "2026-12-08",
      });
      // Já feita nesta consulta: abre com o que foi informado.
      expect(pointPrefill([reapplied], saved, 0, "2026-12-09")).toMatchObject({
        dose: 3,
        date: "2026-12-08",
      });
      expect(pointPrefill([old, fresh], saved, 1, "2026-12-09")).toMatchObject({
        region: "Novo",
        date: "2026-12-08",
      });
      expect(pointPrefill([old], saved, null, "2026-12-08")).toBeNull();
    });

    it("savePoint: ponto anterior recebe nova aplicação; o desta consulta é corrigido; sem índice, acrescenta", () => {
      expect(savePoint([old, fresh], saved, 0, values)).toEqual([
        reapplied,
        fresh,
      ]);
      expect(savePoint([old, fresh], saved, 1, values)).toEqual([
        old,
        { ...fresh, ...values },
      ]);
      expect(savePoint([old], saved, { x: 5, y: 6 }, values)).toEqual([
        old,
        { x: 5, y: 6, ...values },
      ]);
    });

    it("undoPoint e canUndoPoint: remove o desta consulta; o anterior volta ao gravado", () => {
      expect(canUndoPoint([old, fresh], saved, 1)).toBe(true);
      expect(undoPoint([old, fresh], saved, 1)).toEqual([old]);
      // Anterior sem nova aplicação: nada a desfazer.
      expect(canUndoPoint([old, fresh], saved, 0)).toBe(false);
      expect(canUndoPoint([reapplied, fresh], saved, 0)).toBe(true);
      expect(undoPoint([reapplied, fresh], saved, 0)).toEqual([old, fresh]);
    });
  });
});
