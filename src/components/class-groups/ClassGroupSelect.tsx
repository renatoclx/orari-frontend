"use client";

import { classGroupLabel } from "@/components/class-groups/class-group-rules";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { ClassGroupItem } from "@/types/class-group";

// Valor do Select para "sem turma" (o Radix não aceita valor vazio no item).
const NO_CLASS = "none";

/** Valor da opção "A combinar" (contratação): encaixe semanal nas turmas. */
export const FLEXIBLE_CLASS = "flexible";

type ClassGroupSelectProps = {
  id: string;
  /** Turmas ativas que servem a este formulário (ex.: do serviço do plano). */
  classGroups: ClassGroupItem[];
  /** "" = sem turma (horário livre). */
  value: string;
  onChange: (classGroupId: string) => void;
  /** Mostra serviço e profissional no item (quando o serviço ainda não foi escolhido). */
  showService?: boolean;
  /**
   * Contratação: oferece "A combinar" (sem turma fixa; a cada semana, o aluno
   * é encaixado nas turmas do serviço). Escolhida, `onChange` recebe
   * FLEXIBLE_CLASS, e `value` FLEXIBLE_CLASS a mostra marcada.
   */
  allowFlexible?: boolean;
};

/**
 * Escolha opcional da turma fixa: com turma, serviço e profissional são os
 * dela e os dias saem dos horários dela; "Sem turma" volta ao horário livre.
 */
export function ClassGroupSelect({
  id,
  classGroups,
  value,
  onChange,
  showService = false,
  allowFlexible = false,
}: ClassGroupSelectProps) {
  return (
    <Select
      value={value || NO_CLASS}
      onValueChange={(next) => onChange(next === NO_CLASS ? "" : next)}
    >
      <SelectTrigger id={id} className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={NO_CLASS}>
          {allowFlexible ? "Sem turma (horário livre)" : "Sem turma..."}
        </SelectItem>
        {classGroups.map((group) => (
          <SelectItem key={group.id} value={group.id}>
            {classGroupLabel(group)}
            {showService
              ? ` · ${group.service.name} · ${group.professional.name}`
              : ` · ${group.professional.name}`}
          </SelectItem>
        ))}
        {allowFlexible && (
          <SelectItem value={FLEXIBLE_CLASS}>
            A combinar (encaixe semanal nas turmas)
          </SelectItem>
        )}
      </SelectContent>
    </Select>
  );
}
