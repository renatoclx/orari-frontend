"use client";

import { Plus, Trash2 } from "lucide-react";
import { ClassDaysField } from "@/components/class-groups/ClassDaysField";
import { classGroupLabel } from "@/components/class-groups/class-group-rules";
import type {
  OtherClassDraft,
  OtherClassError,
} from "@/components/class-groups/other-class-groups";
import { FormField } from "@/components/shared/FormField";
import { Hint } from "@/components/shared/Hint";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { ClassGroupItem } from "@/types/class-group";

type OtherClassGroupsFieldProps = {
  /** Prefixo dos ids (foco em caso de erro); único na tela. */
  idPrefix: string;
  /** Turmas do mesmo serviço que podem entrar (sem a principal). */
  classGroups: ClassGroupItem[];
  value: OtherClassDraft[];
  onChange: (value: OtherClassDraft[]) => void;
  /**
   * Plano: quantos dias as outras turmas ainda podem somar (a frequência menos
   * os dias da turma principal). Sem limite na recorrência avulsa.
   */
  maxDays?: number;
  errors?: Record<string, OtherClassError>;
};

/**
 * Outras turmas do mesmo serviço, quando o cliente faz aula em mais de uma
 * (ex.: segunda numa turma, quinta em outra). Cada uma escolhe a turma e os
 * dias dela; cada uma vira uma recorrência, com o profissional da turma.
 */
export function OtherClassGroupsField({
  idPrefix,
  classGroups,
  value,
  onChange,
  maxDays,
  errors = {},
}: OtherClassGroupsFieldProps) {
  const used = new Set(value.map((other) => other.classGroupId));
  const marked = value.reduce(
    (total, other) => total + Object.keys(other.dayTimes).length,
    0,
  );
  // Ainda há turma para escolher e, no plano, dia sobrando.
  const canAdd =
    classGroups.some((group) => !used.has(group.id)) &&
    (maxDays === undefined || marked < maxDays);

  function update(key: string, next: Partial<OtherClassDraft>) {
    onChange(
      value.map((other) => (other.key === key ? { ...other, ...next } : other)),
    );
  }

  return (
    <div className="space-y-3">
      {value.map((other, index) => {
        const group = classGroups.find(
          (item) => item.id === other.classGroupId,
        );
        const ids = {
          classGroup: `${idPrefix}-${other.key}-class`,
          days: `${idPrefix}-${other.key}-days`,
        };
        const own = Object.keys(other.dayTimes).length;
        const error = errors[other.key] ?? {};
        return (
          <div
            key={other.key}
            className="space-y-3 rounded-control border border-dashed border-border p-3"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium">Outra turma {index + 1}</p>
              <Hint label="Remover esta turma">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Remover a outra turma ${index + 1}`}
                  onClick={() =>
                    onChange(value.filter((item) => item.key !== other.key))
                  }
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              </Hint>
            </div>

            <div className="max-w-md">
              <FormField
                id={ids.classGroup}
                label="Turma"
                required
                error={error.classGroup}
              >
                <Select
                  value={other.classGroupId || undefined}
                  // Outra turma, outros horários: os dias recomeçam.
                  onValueChange={(next) =>
                    update(other.key, { classGroupId: next, dayTimes: {} })
                  }
                >
                  <SelectTrigger
                    id={ids.classGroup}
                    className="w-full"
                    aria-invalid={error.classGroup ? true : undefined}
                  >
                    <SelectValue placeholder="Selecione a turma" />
                  </SelectTrigger>
                  <SelectContent>
                    {classGroups
                      .filter(
                        (item) =>
                          item.id === other.classGroupId || !used.has(item.id),
                      )
                      .map((item) => (
                        <SelectItem key={item.id} value={item.id}>
                          {classGroupLabel(item)} · {item.professional.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </FormField>
            </div>

            {group && (
              <FormField
                id={ids.days}
                label="Dias nesta turma"
                required
                error={error.days}
              >
                <ClassDaysField
                  id={ids.days}
                  slots={group.days}
                  value={other.dayTimes}
                  onChange={(dayTimes) => update(other.key, { dayTimes })}
                  invalid={Boolean(error.days)}
                  // No plano, cada turma usa o que sobra das demais.
                  maxDays={
                    maxDays === undefined ? undefined : maxDays - marked + own
                  }
                />
              </FormField>
            )}
          </div>
        );
      })}

      {canAdd && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            onChange([
              ...value,
              { key: crypto.randomUUID(), classGroupId: "", dayTimes: {} },
            ])
          }
        >
          <Plus aria-hidden="true" />
          Adicionar em outra turma
        </Button>
      )}
    </div>
  );
}
