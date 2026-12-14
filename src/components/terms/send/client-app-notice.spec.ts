import { describe, expect, it } from "vitest";
import { showNoAppNotice } from "@/components/terms/send/client-app-notice";

describe("showNoAppNotice", () => {
  it("avisa quando a empresa tem o app e o cliente não tem conta", () => {
    expect(showNoAppNotice(true, { clientAccountId: null }, false)).toBe(true);
  });

  it("não avisa quando o cliente já tem conta", () => {
    expect(showNoAppNotice(true, { clientAccountId: "abc" }, false)).toBe(
      false,
    );
  });

  it("não avisa sem o app no plano", () => {
    expect(showNoAppNotice(false, { clientAccountId: null }, true)).toBe(false);
  });

  it("sem a informação no cadastro, vale a resposta da prévia", () => {
    expect(showNoAppNotice(true, {}, true)).toBe(true);
    expect(showNoAppNotice(true, {}, false)).toBe(false);
    expect(showNoAppNotice(true, undefined, false)).toBe(false);
  });
});
