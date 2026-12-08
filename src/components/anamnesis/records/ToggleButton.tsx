import { cn } from "cn";

// Botão de alternância (sim ou não, escala, unidade e via): pressionado =
// escolhido. Repassa as demais props (ref, eventos, aria-*) ao <button>, para
// funcionar dentro de um gatilho com asChild, como a dica (Hint).
export function ToggleButton({
  pressed,
  className,
  ...props
}: Omit<React.ComponentProps<"button">, "type"> & { pressed: boolean }) {
  return (
    <button
      {...props}
      type="button"
      aria-pressed={pressed}
      className={cn(
        "h-9 min-w-9 rounded-control border px-3 text-sm tabular-nums transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        pressed
          ? "border-primary bg-primary text-primary-foreground"
          : "border-input hover:bg-muted",
        className,
      )}
    />
  );
}
