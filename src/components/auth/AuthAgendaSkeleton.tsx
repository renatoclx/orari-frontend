// Linhas de horário na altura da tela; os blocos começam e terminam nelas.
const ROWS = 12;

// Agendamentos de cada coluna: linha em que começa e quantas ocupa. Fixos (e
// não sorteados) para o servidor e o navegador desenharem o mesmo.
const COLUMNS: { start: number; span: number }[][] = [
  [
    { start: 0, span: 2 },
    { start: 3, span: 3 },
    { start: 8, span: 2 },
  ],
  [
    { start: 1, span: 3 },
    { start: 5, span: 2 },
    { start: 9, span: 3 },
  ],
  [
    { start: 0, span: 1 },
    { start: 2, span: 2 },
    { start: 6, span: 3 },
    { start: 10, span: 1 },
  ],
  [
    { start: 1, span: 2 },
    { start: 4, span: 3 },
    { start: 9, span: 2 },
  ],
  [
    { start: 0, span: 3 },
    { start: 5, span: 1 },
    { start: 7, span: 3 },
  ],
  [
    { start: 2, span: 2 },
    { start: 5, span: 3 },
    { start: 10, span: 2 },
  ],
];

const percent = (rows: number) => `${(rows / ROWS) * 100}%`;

/**
 * Agenda em esqueleto sobre o fundo das telas públicas: profissionais no topo,
 * horários à esquerda e blocos sem texto. Só ilustração, bem leve e parada,
 * para não disputar com o formulário. O AuthBackdrop já a esconde do leitor de tela.
 */
export function AuthAgendaSkeleton() {
  return (
    // A máscara apaga a agenda no centro, para nada passar atrás da logo. No
    // celular não: ali o centro é a tela quase toda, e a agenda sumiria.
    <div className="absolute inset-0 flex flex-col opacity-30 sm:mask-[radial-gradient(ellipse_24rem_100%_at_center,transparent_55%,black)]">
      <div className="flex h-16 shrink-0 border-b border-white/10 pl-12 sm:pl-20">
        {COLUMNS.map((_, index) => (
          <div
            key={index}
            className={`flex flex-1 items-center gap-3 border-l border-white/10 px-3 sm:px-4 ${visibility(index)}`}
          >
            <div className="size-8 shrink-0 rounded-full bg-white/10" />
            <div className="h-2.5 w-3/5 rounded-full bg-white/10" />
          </div>
        ))}
      </div>

      <div className="relative flex min-h-0 flex-1 pl-12 sm:pl-20">
        {Array.from({ length: ROWS }, (_, row) => (
          <div
            key={row}
            className="absolute inset-x-0 border-t border-white/[0.07] first:border-t-0"
            style={{ top: percent(row) }}
          >
            <div className="mt-2 ml-3 h-2 w-6 rounded-full bg-white/10 sm:ml-5 sm:w-10" />
          </div>
        ))}

        {COLUMNS.map((blocks, index) => (
          <div
            key={index}
            className={`relative flex-1 border-l border-white/10 ${visibility(index)}`}
          >
            {blocks.map(({ start, span }) => (
              <div
                key={start}
                className="absolute inset-x-1.5 p-0.5"
                style={{ top: percent(start), height: percent(span) }}
              >
                <div className="h-full space-y-2 overflow-hidden rounded-control border border-white/10 border-l-white/30 bg-white/[0.06] p-3">
                  <div className="h-2 w-2/3 rounded-full bg-white/15" />
                  <div className="h-2 w-2/5 rounded-full bg-white/10" />
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

// Celular: três colunas; as outras só cabem a partir do lg.
function visibility(index: number) {
  return index < 3 ? "" : "max-lg:hidden";
}
