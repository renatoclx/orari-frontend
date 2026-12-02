"use client";

import { Save, X } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  listClassGroupMembersAction,
  updateClassGroupAction,
} from "@/app/(admin)/class-group-actions";
import { ClassGroupDaysField } from "@/components/class-groups/ClassGroupDaysField";
import {
  CAPACITY_MAX,
  CAPACITY_MIN,
  CLASS_NAME_MAX,
  capacityError,
  classGroupLabel,
  nameError,
  slotErrors,
  type ClassSlotDraft,
} from "@/components/class-groups/class-group-rules";
import { FormField } from "@/components/shared/FormField";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { ClassGroupItem, ClassGroupMember } from "@/types/class-group";

type ClassGroupEditDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  classGroup?: ClassGroupItem;
  /** Profissionais ativos, para trocar o da turma (só sem alunos). */
  professionals: { id: string; name: string }[];
};

// Alteração da turma: nome, vagas, profissional e horários (o serviço não
// muda). Horário com aluno fixo fica travado, e o profissional só muda com a
// turma sem alunos; a API confere também as aulas marcadas. O conteúdo só
// existe aberto, então começa com os dados da turma a cada abertura.
export function ClassGroupEditDialog({
  open,
  onOpenChange,
  classGroup,
  professionals,
}: ClassGroupEditDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
        {classGroup && (
          <EditForm
            classGroup={classGroup}
            professionals={professionals}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

const slotKey = (day: { weekDay: string; startTime: string }) =>
  `${day.weekDay}-${day.startTime}`;

function EditForm({
  classGroup,
  professionals,
  onClose,
}: {
  classGroup: ClassGroupItem;
  professionals: { id: string; name: string }[];
  onClose: () => void;
}) {
  const [name, setName] = useState(classGroup.name ?? "");
  const [capacity, setCapacity] = useState(String(classGroup.capacity));
  const [professionalId, setProfessionalId] = useState(
    classGroup.professional.id,
  );
  // Os horários de hoje guardam a chave "dia-início": é por ela que se sabe
  // quais têm alunos fixos.
  const [slots, setSlots] = useState<ClassSlotDraft[]>(() =>
    classGroup.days.map((day) => ({
      key: slotKey(day),
      weekDay: day.weekDay,
      startTime: day.startTime,
    })),
  );
  const nextKey = useRef(0);
  const [members, setMembers] = useState<ClassGroupMember[]>();
  const [errors, setErrors] = useState<{
    name?: string;
    capacity?: string;
    days?: string;
    slots?: Record<string, string>;
  }>({});
  const [pending, startTransition] = useTransition();

  // Alunos fixos: travam os horários deles e a troca de profissional.
  useEffect(() => {
    let cancelled = false;
    listClassGroupMembersAction(classGroup.id).then((result) => {
      if (!cancelled) setMembers(result.ok ? result.members : []);
    });
    return () => {
      cancelled = true;
    };
  }, [classGroup.id]);

  const studentsIn = (slot: ClassSlotDraft) =>
    (members ?? []).filter((member) =>
      member.days.some((day) => slotKey(day) === slot.key),
    ).length;
  // Só os horários de hoje (a chave é "dia-início") podem ter alunos.
  const lockedNote = (slot: ClassSlotDraft) => {
    const count = studentsIn(slot);
    return count > 0
      ? `${count === 1 ? "1 aluno fixo" : `${count} alunos fixos`}: não pode ser removido nem mudar de horário.`
      : undefined;
  };
  const hasStudents = (members ?? []).length > 0;

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = {
      name: nameError(name),
      capacity: capacityError(capacity),
      days:
        slots.length === 0
          ? "A turma precisa de ao menos um horário."
          : undefined,
      slots: slotErrors(slots, classGroup.service.duration),
    };
    setErrors(found);
    if (
      found.name ||
      found.capacity ||
      found.days ||
      Object.keys(found.slots).length > 0
    ) {
      document
        .getElementById(
          found.name
            ? "class-group-edit-name"
            : found.capacity
              ? "class-group-edit-capacity"
              : "class-group-edit-days",
        )
        ?.focus();
      return;
    }

    startTransition(async () => {
      const result = await updateClassGroupAction(classGroup.id, {
        name,
        capacity,
        professionalId,
        days: slots.map(({ weekDay, startTime }) => ({ weekDay, startTime })),
      });
      if (result.ok) {
        toast.success("Turma atualizada.", {
          description: name.trim() || classGroup.service.name,
        });
        onClose();
        return;
      }
      // Ex.: horário com aula marcada, vagas abaixo dos alunos de uma sessão.
      toast.error("Não foi possível atualizar a turma.", {
        description: result.message,
      });
    });
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="relative space-y-4">
      <DialogHeader>
        <DialogTitle>Alterar turma</DialogTitle>
        <DialogDescription>
          Atualize {classGroupLabel(classGroup)}. O serviço não muda. Horário
          com alunos não pode ser removido: tire os alunos antes, com &quot;Sair
          da turma&quot; ou &quot;Trocar turma ou dias&quot;.
        </DialogDescription>
      </DialogHeader>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="class-group-edit-name" label="Nome" error={errors.name}>
          <Input
            id="class-group-edit-name"
            value={name}
            maxLength={CLASS_NAME_MAX}
            autoComplete="off"
            placeholder="Ex.: Pilates manhã"
            aria-invalid={errors.name ? true : undefined}
            onChange={(event) => {
              setName(event.target.value);
              setErrors((current) => ({ ...current, name: undefined }));
            }}
          />
        </FormField>

        <FormField
          id="class-group-edit-capacity"
          label="Vagas por sessão"
          required
          error={errors.capacity}
        >
          <Input
            id="class-group-edit-capacity"
            type="number"
            inputMode="numeric"
            min={CAPACITY_MIN}
            max={CAPACITY_MAX}
            value={capacity}
            aria-invalid={errors.capacity ? true : undefined}
            onChange={(event) => {
              setCapacity(event.target.value.replace(/\D/g, ""));
              setErrors((current) => ({ ...current, capacity: undefined }));
            }}
          />
        </FormField>

        <FormField id="class-group-edit-professional" label="Profissional">
          <Select
            value={professionalId}
            // Com alunos, as aulas são do profissional de hoje.
            disabled={hasStudents || members === undefined}
            onValueChange={setProfessionalId}
          >
            <SelectTrigger
              id="class-group-edit-professional"
              className="w-full"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {/* O de hoje aparece mesmo se não estiver mais na lista. */}
              {!professionals.some(
                (item) => item.id === classGroup.professional.id,
              ) && (
                <SelectItem value={classGroup.professional.id}>
                  {classGroup.professional.name}
                </SelectItem>
              )}
              {professionals.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {hasStudents && (
            <p className="text-sm text-muted-foreground">
              A turma tem alunos fixos: o profissional não muda.
            </p>
          )}
        </FormField>
      </div>

      <FormField
        id="class-group-edit-days"
        label="Dias e horários"
        required
        error={errors.days}
      >
        <ClassGroupDaysField
          id="class-group-edit-days"
          slots={slots}
          onChange={(next) => {
            setSlots(next);
            setErrors((current) => ({
              ...current,
              days: undefined,
              slots: undefined,
            }));
          }}
          errors={errors.slots ?? {}}
          duration={classGroup.service.duration}
          newKey={() => `new-${nextKey.current++}`}
          lockedNote={lockedNote}
        />
      </FormField>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={onClose}
        >
          <X aria-hidden="true" />
          Cancelar
        </Button>
        <Button type="submit" disabled={pending}>
          <Save aria-hidden="true" />
          {pending ? "Salvando…" : "Salvar alterações"}
        </Button>
      </DialogFooter>
    </form>
  );
}
