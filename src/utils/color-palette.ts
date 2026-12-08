// Paleta fixa: a cor é dado do cliente (cor do serviço, cor do ponto no mapa de
// aplicação), não token da interface, por isso os hexadecimais ficam aqui e não
// no globals.css. O backend confere o ponto do mapa contra esta mesma lista.
export const COLOR_PALETTE = [
  { value: "#EF4444", label: "Vermelho" },
  { value: "#F97316", label: "Laranja" },
  { value: "#F59E0B", label: "Âmbar" },
  { value: "#22C55E", label: "Verde" },
  { value: "#14B8A6", label: "Turquesa" },
  { value: "#22D3EE", label: "Ciano" },
  { value: "#2563EB", label: "Azul" },
  { value: "#8B5CF6", label: "Violeta" },
  { value: "#EC4899", label: "Rosa" },
  { value: "#71717A", label: "Cinza" },
] as const;
