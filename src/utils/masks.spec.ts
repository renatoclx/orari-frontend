import { describe, expect, it } from "vitest";
import {
  maskCep,
  maskCpf,
  maskCurrency,
  maskDate,
  maskMinutes,
  maskPhone,
  onlyDigits,
  parseBrDate,
  maskPhoneOrEmail,
  phoneDigits,
} from "@/utils/masks";

describe("onlyDigits", () => {
  it("deixa só os números", () => {
    expect(onlyDigits("(11) 98765-4321")).toBe("11987654321");
    expect(onlyDigits("abc")).toBe("");
    expect(onlyDigits("")).toBe("");
  });
});

describe("maskPhone", () => {
  it("monta a máscara enquanto o usuário digita", () => {
    expect(maskPhone("")).toBe("");
    expect(maskPhone("1")).toBe("(1");
    expect(maskPhone("11")).toBe("(11");
    expect(maskPhone("119")).toBe("(11) 9");
    expect(maskPhone("1198765")).toBe("(11) 9876-5");
  });

  it("fixo tem 8 dígitos depois do DDD; celular, 9", () => {
    expect(maskPhone("1133224455")).toBe("(11) 3322-4455");
    expect(maskPhone("11987654321")).toBe("(11) 98765-4321");
  });

  it("limita a 11 dígitos e ignora o que não é número", () => {
    expect(maskPhone("1198765432199999")).toBe("(11) 98765-4321");
    expect(maskPhone("(11) abc 98765-4321")).toBe("(11) 98765-4321");
  });

  it("aplicar a máscara de novo não muda nada", () => {
    expect(maskPhone(maskPhone("11987654321"))).toBe("(11) 98765-4321");
    expect(maskPhone(maskPhone("1133224455"))).toBe("(11) 3322-4455");
  });
});

describe("maskCpf", () => {
  it("monta a máscara enquanto o usuário digita", () => {
    expect(maskCpf("123")).toBe("123");
    expect(maskCpf("1234")).toBe("123.4");
    expect(maskCpf("1234567")).toBe("123.456.7");
    expect(maskCpf("12345678909")).toBe("123.456.789-09");
  });

  it("limita a 11 dígitos", () => {
    expect(maskCpf("123456789091234")).toBe("123.456.789-09");
  });

  it("aplicar a máscara de novo não muda nada", () => {
    expect(maskCpf(maskCpf("12345678909"))).toBe("123.456.789-09");
  });
});

describe("maskDate", () => {
  it("coloca as barras conforme digita e limita a 8 dígitos", () => {
    expect(maskDate("15")).toBe("15");
    expect(maskDate("150")).toBe("15/0");
    expect(maskDate("15031")).toBe("15/03/1");
    expect(maskDate("1503199012")).toBe("15/03/1990");
    expect(maskDate("15/03/1990")).toBe("15/03/1990");
  });
});

describe("parseBrDate", () => {
  it("lê a data completa como data local", () => {
    expect(parseBrDate("15/03/1990")).toEqual(new Date(1990, 2, 15));
    expect(parseBrDate("29/02/2028")).toEqual(new Date(2028, 1, 29));
  });

  it("recusa data incompleta, inexistente ou antes de 1900", () => {
    expect(parseBrDate("15/03/19")).toBeUndefined();
    expect(parseBrDate("31/02/2026")).toBeUndefined();
    expect(parseBrDate("29/02/2026")).toBeUndefined();
    expect(parseBrDate("10/13/2026")).toBeUndefined();
    expect(parseBrDate("00/01/2026")).toBeUndefined();
    expect(parseBrDate("01/01/1899")).toBeUndefined();
  });
});

describe("maskCep", () => {
  it("coloca o hífen depois do quinto dígito", () => {
    expect(maskCep("175")).toBe("175");
    expect(maskCep("175000")).toBe("17500-0");
    expect(maskCep("17500000")).toBe("17500-000");
    expect(maskCep("175000001234")).toBe("17500-000");
  });
});

describe("maskCurrency", () => {
  it("interpreta os dígitos como centavos", () => {
    expect(maskCurrency("5")).toBe("R$ 0,05");
    expect(maskCurrency("50")).toBe("R$ 0,50");
    expect(maskCurrency("5000")).toBe("R$ 50,00");
    expect(maskCurrency("123456")).toBe("R$ 1.234,56");
  });

  it("vazio ou zero fica vazio", () => {
    expect(maskCurrency("")).toBe("");
    expect(maskCurrency("0")).toBe("");
    expect(maskCurrency("000")).toBe("");
  });

  it("ignora zeros à esquerda", () => {
    expect(maskCurrency("00123")).toBe("R$ 1,23");
  });

  it("limita a 10 dígitos: o campo do banco é Decimal(10,2)", () => {
    expect(maskCurrency("99999999999")).toBe("R$ 99.999.999,99");
  });

  it("aplicar a máscara de novo não muda nada", () => {
    expect(maskCurrency(maskCurrency("123456"))).toBe("R$ 1.234,56");
  });
});

describe("maskMinutes", () => {
  it("só números, até 4 dígitos, sem zeros à esquerda", () => {
    expect(maskMinutes("0030")).toBe("30");
    expect(maskMinutes("12345")).toBe("1234");
    expect(maskMinutes("abc")).toBe("");
    expect(maskMinutes("60")).toBe("60");
  });
});

describe("maskPhoneOrEmail", () => {
  it("máscara de telefone enquanto só há números", () => {
    expect(maskPhoneOrEmail("11988880001")).toBe("(11) 98888-0001");
  });

  it("deixa o texto como está quando vira e-mail", () => {
    expect(maskPhoneOrEmail("pro@clinica.com")).toBe("pro@clinica.com");
    expect(maskPhoneOrEmail("p")).toBe("p");
  });
});

describe("telefone com código do país", () => {
  it("cola +55 e salva a partir do DDD", () => {
    expect(maskPhone("+55 31 99000-1111")).toBe("(31) 99000-1111");
    expect(maskPhone("+5531990001111")).toBe("(31) 99000-1111");
    expect(maskPhone("+55 (31) 3322-4455")).toBe("(31) 3322-4455");
  });

  it("55 sem o +, com 12 ou 13 dígitos, também é o país", () => {
    expect(maskPhone("5531990001111")).toBe("(31) 99000-1111");
    expect(maskPhone("553133224455")).toBe("(31) 3322-4455");
  });

  it("DDD 55 (Rio Grande do Sul) continua valendo", () => {
    expect(maskPhone("55999991111")).toBe("(55) 99999-1111");
    expect(maskPhone("5533224455")).toBe("(55) 3322-4455");
    expect(maskPhone("+55 55 99999-1111")).toBe("(55) 99999-1111");
  });

  it("digitando devagar, o 55 do país sai ao completar o número", () => {
    let shown = "";
    for (const char of "+55 31 99000-1111") shown = maskPhone(shown + char);
    expect(shown).toBe("(31) 99000-1111");
  });

  it("phoneDigits devolve só o DDD e o número", () => {
    expect(phoneDigits("+55 31 99000-1111")).toBe("31990001111");
    expect(phoneDigits("(31) 99000-1111")).toBe("31990001111");
    expect(phoneDigits("55999991111")).toBe("55999991111");
  });
});
