import { describe, expect, it } from "vitest";
import {
  buildNewAnswers,
  changedAnswers,
  draftFromValue,
  emptyDraft,
  parseAnswer,
} from "@/components/anamnesis/records/answer-form";

const base = { options: [] as string[], detailLabel: null as string | null };

describe("parseAnswer", () => {
  it("campo vazio é omitido em qualquer tipo", () => {
    for (const type of [
      "SHORT_TEXT",
      "LONG_TEXT",
      "YES_NO",
      "SINGLE_CHOICE",
      "MULTIPLE_CHOICE",
      "NUMBER",
      "DATE",
      "SCALE",
      "APPLICATION_MAP",
      "IMAGE",
    ] as const) {
      expect(parseAnswer({ ...base, type }, emptyDraft())).toEqual({
        kind: "empty",
      });
    }
  });

  it("monta o sim ou não, com detalhe só se a pergunta o pede", () => {
    const draft = {
      ...emptyDraft(),
      yesNo: "yes" as const,
      detail: " Dipirona ",
    };
    expect(
      parseAnswer({ ...base, type: "YES_NO", detailLabel: "Qual?" }, draft),
    ).toEqual({ kind: "value", value: { answer: true, detail: "Dipirona" } });
    expect(parseAnswer({ ...base, type: "YES_NO" }, draft)).toEqual({
      kind: "value",
      value: { answer: true },
    });
    expect(
      parseAnswer(
        { ...base, type: "YES_NO", detailLabel: "Qual?" },
        { ...draft, yesNo: "no" },
      ),
    ).toEqual({ kind: "value", value: { answer: false } });
  });

  it("converte número (aceita vírgula) e rejeita texto", () => {
    const q = { ...base, type: "NUMBER" as const };
    expect(parseAnswer(q, { ...emptyDraft(), text: "68,5" })).toEqual({
      kind: "value",
      value: 68.5,
    });
    expect(parseAnswer(q, { ...emptyDraft(), text: "abc" }).kind).toBe("error");
  });

  it("confere a escala de 0 a 10 inteira", () => {
    const q = { ...base, type: "SCALE" as const };
    expect(parseAnswer(q, { ...emptyDraft(), text: "0" })).toEqual({
      kind: "value",
      value: 0,
    });
    expect(parseAnswer(q, { ...emptyDraft(), text: "11" }).kind).toBe("error");
    expect(parseAnswer(q, { ...emptyDraft(), text: "2.5" }).kind).toBe("error");
  });

  it("escolha múltipla segue a ordem das opções", () => {
    const q = {
      ...base,
      type: "MULTIPLE_CHOICE" as const,
      options: ["Corrida", "Natação", "Yoga"],
    };
    expect(
      parseAnswer(q, { ...emptyDraft(), choices: ["Yoga", "Corrida"] }),
    ).toEqual({ kind: "value", value: ["Corrida", "Yoga"] });
  });

  it("valida data e texto longo demais", () => {
    expect(
      parseAnswer(
        { ...base, type: "DATE" },
        { ...emptyDraft(), text: "2026-13-40" },
      ).kind,
    ).toBe("error");
    expect(
      parseAnswer(
        { ...base, type: "LONG_TEXT" },
        { ...emptyDraft(), text: "a".repeat(5001) },
      ).kind,
    ).toBe("error");
  });
});

describe("draftFromValue", () => {
  it("volta o valor da API para o campo da tela", () => {
    expect(
      draftFromValue({ type: "YES_NO" }, { answer: true, detail: "X" }),
    ).toMatchObject({ yesNo: "yes", detail: "X" });
    expect(draftFromValue({ type: "SCALE" }, 7).text).toBe("7");
    expect(
      draftFromValue({ type: "MULTIPLE_CHOICE" }, ["A", "B"]).choices,
    ).toEqual(["A", "B"]);
  });
});

describe("changedAnswers", () => {
  const questions = [
    { id: "q1", type: "SHORT_TEXT" as const, options: [], detailLabel: null },
    { id: "q2", type: "SCALE" as const, options: [], detailLabel: null },
    { id: "q3", type: "SHORT_TEXT" as const, options: [], detailLabel: null },
  ];
  const current = { q1: "Dor lombar", q2: 7 };

  it("envia só o que mudou", () => {
    const drafts = {
      q1: draftFromValue(questions[0], "Dor lombar"),
      q2: { ...emptyDraft(), text: "2" },
      q3: emptyDraft(),
    };
    expect(changedAnswers(questions, drafts, current)).toEqual({
      answers: [{ questionId: "q2", value: 2 }],
      errors: {},
    });
  });

  it("não envia nada quando nada mudou nem apaga resposta dada", () => {
    const drafts = {
      q1: emptyDraft(), // esvaziada: a API não apaga, então não vai
      q2: draftFromValue(questions[1], 7),
      q3: emptyDraft(),
    };
    expect(changedAnswers(questions, drafts, current).answers).toEqual([]);
  });

  it("devolve o erro da pergunta inválida", () => {
    const drafts = { q2: { ...emptyDraft(), text: "99" } };
    expect(changedAnswers(questions, drafts, current).errors.q2).toBeTruthy();
  });

  it("compara sim ou não e listas pelo conteúdo", () => {
    const q = [
      { id: "a", type: "YES_NO" as const, options: [], detailLabel: "Qual?" },
      {
        id: "b",
        type: "MULTIPLE_CHOICE" as const,
        options: ["X", "Y"],
        detailLabel: null,
      },
    ];
    const cur = { a: { detail: "Dipirona", answer: true }, b: ["X", "Y"] };
    const drafts = {
      a: draftFromValue(q[0], cur.a),
      b: draftFromValue(q[1], cur.b),
    };
    expect(changedAnswers(q, drafts, cur).answers).toEqual([]);
  });
});

describe("buildNewAnswers", () => {
  const questions = [
    {
      id: "a",
      type: "SHORT_TEXT" as const,
      options: [],
      detailLabel: null,
      isRequired: true,
    },
    {
      id: "b",
      type: "SCALE" as const,
      options: [],
      detailLabel: null,
      isRequired: false,
    },
    {
      id: "c",
      type: "NUMBER" as const,
      options: [],
      detailLabel: null,
      isRequired: false,
    },
  ];

  it("envia as respondidas e omite a opcional vazia", () => {
    const drafts = {
      a: { ...emptyDraft(), text: "Dor lombar" },
      b: emptyDraft(),
      c: { ...emptyDraft(), text: "68,5" },
    };
    expect(buildNewAnswers(questions, drafts)).toEqual({
      answers: [
        { questionId: "a", value: "Dor lombar" },
        { questionId: "c", value: 68.5 },
      ],
      errors: {},
    });
  });

  it("pergunta obrigatória vazia é erro", () => {
    const result = buildNewAnswers(questions, {});
    expect(result.errors.a).toMatch(/obrigatória/);
    expect(result.errors.b).toBeUndefined();
    expect(result.answers).toEqual([]);
  });

  it("valor inválido é erro da pergunta", () => {
    const drafts = {
      a: { ...emptyDraft(), text: "ok" },
      c: { ...emptyDraft(), text: "abc" },
    };
    expect(buildNewAnswers(questions, drafts).errors.c).toBeTruthy();
  });
});

describe("mapa de aplicação", () => {
  const map = { ...base, type: "APPLICATION_MAP" as const };
  const p = {
    x: 50,
    y: 25,
    region: "Corrugador E",
    dose: 6,
    unit: "U" as const,
    via: "IM" as const,
    color: "#EF4444",
    date: "2026-12-01",
  };

  it("lê os pontos guardados; valor malformado vira mapa vazio", () => {
    expect(draftFromValue(map, { points: [p] }).points).toEqual([p]);
    // Os pontos gravados ficam guardados: alterar um deles é nova aplicação.
    expect(draftFromValue(map, { points: [p] }).savedPoints).toEqual([p]);
    expect(draftFromValue(map, "abc").points).toEqual([]);
    expect(emptyDraft().points).toEqual([]);
  });

  it("sem pontos é vazio; com pontos envia { points }; mais de 100 é erro", () => {
    expect(parseAnswer(map, emptyDraft())).toEqual({ kind: "empty" });
    expect(parseAnswer(map, { ...emptyDraft(), points: [p] })).toEqual({
      kind: "value",
      value: { points: [p] },
    });
    expect(
      parseAnswer(map, { ...emptyDraft(), points: Array(101).fill(p) }),
    ).toEqual({ kind: "error", message: "Use no máximo 100 pontos." });
  });

  it("no acompanhamento, só envia o mapa se ganhou pontos (e inteiro)", () => {
    const questions = [{ id: "m", ...map }];
    const current = { m: { points: [p] } };
    // Como o formulário abre: os pontos gravados vêm travados.
    const same = { m: draftFromValue(map, current.m) };
    expect(changedAnswers(questions, same, current).answers).toEqual([]);

    const retouch = { ...p, region: "Retoque", date: "2026-12-15" };
    const changed = { m: { ...same.m, points: [p, retouch] } };
    expect(changedAnswers(questions, changed, current).answers).toEqual([
      {
        questionId: "m",
        value: { points: [p, retouch] },
      },
    ]);
  });

  it("envia os pontos como estão, cada um com a data informada", () => {
    const retouch = { ...p, region: "Retoque", date: "2026-12-10" };
    const draft = { ...emptyDraft(), points: [p, retouch], savedPoints: [p] };
    expect(parseAnswer(map, draft)).toEqual({
      kind: "value",
      value: { points: [p, retouch] },
    });
  });

  it("obrigatória sem pontos é erro da pergunta", () => {
    const result = buildNewAnswers([{ id: "m", isRequired: true, ...map }], {});
    expect(result.errors.m).toMatch(/obrigatória/);
  });
});

describe("pergunta do tipo Imagem", () => {
  const image = { ...base, type: "IMAGE" as const };
  const ID = "3f2b8c1e-1d2a-4b5c-9e8f-0a1b2c3d4e5f";
  const stored = {
    images: [{ id: ID, caption: "Frente", date: "2026-10-20" }],
  };

  it("draftFromValue preenche as fotos e conta as já gravadas", () => {
    const draft = draftFromValue(image, stored);
    expect(draft.images).toEqual([
      { id: ID, caption: "Frente", date: "2026-10-20" },
    ]);
    expect(draft.savedImages).toBe(1);
  });

  it("envia id e legenda; legenda só de espaços vai sem caption", () => {
    const draft = {
      ...emptyDraft(),
      images: [
        { id: "a", caption: " Perfil " },
        { id: "b", caption: "   " },
      ],
    };
    expect(parseAnswer(image, draft)).toEqual({
      kind: "value",
      value: { images: [{ id: "a", caption: "Perfil" }, { id: "b" }] },
    });
  });

  it("mais de 20 fotos é erro", () => {
    const draft = {
      ...emptyDraft(),
      images: Array.from({ length: 21 }, (_, i) => ({
        id: String(i),
        caption: "",
      })),
    };
    expect(parseAnswer(image, draft)).toEqual({
      kind: "error",
      message: "Anexe até 20 fotos.",
    });
  });

  it("legenda acima de 200 caracteres é erro", () => {
    const draft = {
      ...emptyDraft(),
      images: [{ id: "a", caption: "x".repeat(201) }],
    };
    expect(parseAnswer(image, draft)).toEqual({
      kind: "error",
      message: "A legenda aceita até 200 caracteres.",
    });
  });

  it("foto ainda em envio impede registrar", () => {
    const draft = {
      ...emptyDraft(),
      images: [{ id: "a", caption: "" }],
      uploads: [{ key: "1", status: "sending" as const, preview: "blob:x" }],
    };
    expect(parseAnswer(image, draft)).toEqual({
      kind: "error",
      message: "Aguarde o envio das fotos.",
    });
  });

  it("foto com erro de envio impede registrar, mesmo sem outras fotos", () => {
    const draft = {
      ...emptyDraft(),
      uploads: [{ key: "1", status: "failed" as const, preview: "blob:x" }],
    };
    expect(parseAnswer(image, draft)).toEqual({
      kind: "error",
      message: "Envie de novo ou remova a foto com erro.",
    });
  });

  it("acompanhamento sem foto nova não reenvia a resposta", () => {
    const q = { ...image, id: "qi" };
    const drafts = { qi: draftFromValue(image, stored) };
    expect(changedAnswers([q], drafts, { qi: stored }).answers).toEqual([]);
  });

  it("acompanhamento com foto nova envia as anteriores e a nova", () => {
    const q = { ...image, id: "qi" };
    const draft = draftFromValue(image, stored);
    draft.images = [...draft.images, { id: "novo", caption: "" }];
    expect(changedAnswers([q], { qi: draft }, { qi: stored }).answers).toEqual([
      {
        questionId: "qi",
        value: { images: [{ id: ID, caption: "Frente" }, { id: "novo" }] },
      },
    ]);
  });
});
