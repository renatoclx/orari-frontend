// Versão do Orari (package.json), gravada na construção pelo next.config.ts.
// Vazia fora do Next (ex.: testes), e aí as telas não mostram nada.
export const APP_VERSION = process.env.NEXT_PUBLIC_APP_VERSION ?? "";
