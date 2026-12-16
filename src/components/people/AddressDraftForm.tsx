"use client";

import { useEffect, useRef, useState } from "react";
import { LoaderCircle, Plus, X } from "lucide-react";
import { toast } from "sonner";
import {
  lookupCepAction,
  searchCitiesAction,
} from "@/app/(admin)/location-actions";
import { Combobox } from "@/components/shared/Combobox";
import { MaskedInput } from "@/components/shared/MaskedInput";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { City, State } from "@/types/location";
import type { AddressType } from "@/types/people";
import { addressTypeLabels } from "@/utils/format";
import { maskCep } from "@/utils/masks";
import {
  draftFromInitial,
  type AddressDraft as Draft,
} from "@/components/people/address-draft";
import { normalizeText } from "@/utils/text";

/** Endereço preenchido e conferido, pronto para ser adicionado. */
export type NewAddressFields = {
  type: AddressType;
  cep: string;
  street: string;
  number: string;
  neighborhood: string;
  complement: string;
  cityId: string;
  cityName: string;
  stateAcronym: string;
};

const addressTypes = Object.keys(addressTypeLabels) as AddressType[];

type AddressDraftFormProps = {
  states: State[];
  /** O endereço está sendo gravado (alteração): bloqueia o botão. */
  pending: boolean;
  /** Erro devolvido ao gravar, mostrado junto dos campos. */
  submitError?: string;
  onSubmit: (address: NewAddressFields) => void;
  onCancel: () => void;
  /** Esconde o "Tipo" (endereço da empresa não tem tipo). */
  hideType?: boolean;
  /** Texto do botão de confirmar; padrão "Adicionar". */
  submitLabel?: string;
  /** Endereço a alterar: o formulário abre preenchido (sem ele, vazio). */
  initial?: Omit<NewAddressFields, "type">;
};

// Rótulo + campo na grade de 6 colunas do formulário de endereço.
function FieldBox({
  id,
  label,
  className,
  children,
}: {
  id: string;
  label: string;
  className: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`space-y-2 ${className}`}>
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}

// Formulário de um endereço: o CEP busca o logradouro, o Estado habilita a
// Cidade (buscada no servidor conforme a digitação). O estado do rascunho é
// daqui; quem usa só recebe o endereço pronto em `onSubmit`.
export function AddressDraftForm({
  states,
  pending,
  submitError,
  onSubmit,
  onCancel,
  hideType = false,
  submitLabel = "Adicionar",
  initial,
}: AddressDraftFormProps) {
  const [draft, setDraft] = useState<Draft>(() =>
    draftFromInitial(initial, states),
  );
  const [error, setError] = useState<string>();

  const [cities, setCities] = useState<City[]>([]);
  const [citiesLoading, setCitiesLoading] = useState(false);
  const [cepLoading, setCepLoading] = useState(false);

  // Só a resposta da última busca vale (respostas podem chegar fora de ordem).
  const cityRequest = useRef(0);
  const cityDebounce = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );

  useEffect(() => () => clearTimeout(cityDebounce.current), []);

  // Alteração: carrega as cidades do estado para a lista da cidade (a atual já
  // aparece selecionada). Só roda ao abrir; depois a busca é pelo digitado.
  useEffect(() => {
    if (initial && draft.stateId) void loadCities(draft.stateId, "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function update(changes: Partial<Draft>) {
    setDraft((current) => ({ ...current, ...changes }));
  }

  async function loadCities(stateId: string, term: string) {
    const request = ++cityRequest.current;
    setCitiesLoading(true);
    const result = await searchCitiesAction(stateId, term);
    if (request !== cityRequest.current) return;

    setCitiesLoading(false);
    if (result.ok) {
      setCities(result.cities);
    } else {
      setCities([]);
      toast.error("Não foi possível carregar as cidades.", {
        description: result.message,
      });
    }
  }

  function handleStateChange(stateId: string) {
    // Trocar o estado invalida a cidade escolhida.
    update({ stateId, cityId: "", cityName: "" });
    setCities([]);
    void loadCities(stateId, "");
  }

  function handleCitySearch(term: string) {
    if (!draft.stateId) return;
    clearTimeout(cityDebounce.current);
    cityDebounce.current = setTimeout(
      () => void loadCities(draft.stateId, term),
      300,
    );
  }

  async function handleCepChange(cep: string) {
    update({ cep });
    if (cep.length !== 8) return;

    setCepLoading(true);
    const result = await lookupCepAction(cep);
    setCepLoading(false);

    if (result.status === "not-found") {
      toast.error("CEP não encontrado.", {
        description: "Confira o número ou preencha o endereço manualmente.",
      });
      return;
    }
    if (result.status === "unavailable") {
      toast.error("Não foi possível consultar o CEP.", {
        description: "Preencha o endereço manualmente.",
      });
      return;
    }

    const { address } = result;
    // Só preenche o que a consulta trouxe; o resto fica para a pessoa.
    update({
      ...(address.street && { street: address.street }),
      ...(address.complement && { complement: address.complement }),
      ...(address.neighborhood && { neighborhood: address.neighborhood }),
    });

    const state = states.find((item) => item.acronym === address.stateAcronym);
    if (!state) return;

    update({ stateId: state.id, cityId: "", cityName: "" });
    await selectCityByName(state.id, address.city);
  }

  // Escolhe a cidade devolvida pela consulta de CEP. A API de CEP traz o nome,
  // e o cadastro guarda o código: a cidade é localizada pelo nome no estado.
  async function selectCityByName(stateId: string, cityName: string) {
    const request = ++cityRequest.current;
    setCitiesLoading(true);
    const result = await searchCitiesAction(stateId, cityName);
    if (request !== cityRequest.current) return;

    if (!result.ok) {
      setCitiesLoading(false);
      toast.error("Não foi possível carregar as cidades.", {
        description: result.message,
      });
      return;
    }

    const wanted = normalizeText(cityName);
    const match = result.cities.find(
      (city) => normalizeText(city.name) === wanted,
    );

    if (match) {
      setCities(result.cities);
      setCitiesLoading(false);
      update({ cityId: match.id, cityName: match.name });
    } else {
      // Grafia diferente: a pessoa escolhe a cidade na lista do estado.
      void loadCities(stateId, "");
    }
  }

  function submit() {
    const state = states.find((item) => item.id === draft.stateId);

    if (
      draft.cep.length !== 8 ||
      !draft.street.trim() ||
      !draft.number.trim() ||
      !draft.cityId ||
      !state
    ) {
      setError("Informe CEP, rua, número, estado e cidade.");
      return;
    }

    onSubmit({
      type: draft.type,
      cep: draft.cep,
      street: draft.street.trim(),
      number: draft.number.trim(),
      neighborhood: draft.neighborhood.trim(),
      complement: draft.complement.trim(),
      cityId: draft.cityId,
      cityName: draft.cityName,
      stateAcronym: state.acronym,
    });
  }

  const stateOptions = states.map((state) => ({
    value: state.id,
    label: `${state.name} (${state.acronym})`,
  }));
  const cityOptions = cities.map((city) => ({
    value: city.id,
    label: city.name,
  }));
  // A busca recarrega a lista (100 por vez): a cidade já escolhida continua
  // aparecendo mesmo que não esteja na página atual.
  if (draft.cityId && !cityOptions.some((o) => o.value === draft.cityId)) {
    cityOptions.unshift({ value: draft.cityId, label: draft.cityName });
  }

  const message = error ?? submitError;
  const customLabel = submitLabel !== "Adicionar";

  return (
    // Dentro do formulário principal: o Enter adiciona o endereço em vez de
    // enviar o cadastro inteiro.
    <div
      className="space-y-4 rounded-control border border-border p-4"
      onKeyDown={(event) => {
        if (
          event.key === "Enter" &&
          event.target instanceof HTMLInputElement &&
          event.currentTarget.contains(event.target)
        ) {
          event.preventDefault();
          submit();
        }
      }}
    >
      <div className="grid gap-x-3 gap-y-4 sm:grid-cols-6">
        <FieldBox id="address-cep" label="CEP" className="sm:col-span-2">
          <div className="relative">
            <MaskedInput
              id="address-cep"
              mask={maskCep}
              value={draft.cep}
              onValueChange={(cep) => void handleCepChange(cep)}
              inputMode="numeric"
              placeholder="00000-000"
              autoFocus
            />
            {cepLoading && (
              <LoaderCircle
                className="absolute top-1/2 right-2.5 size-4 -translate-y-1/2 animate-spin text-muted-foreground"
                aria-label="Buscando CEP"
              />
            )}
          </div>
        </FieldBox>

        <FieldBox id="address-street" label="Rua" className="sm:col-span-4">
          <Input
            id="address-street"
            value={draft.street}
            onChange={(event) => update({ street: event.target.value })}
            autoComplete="off"
          />
        </FieldBox>

        <FieldBox id="address-number" label="Número" className="sm:col-span-2">
          <Input
            id="address-number"
            value={draft.number}
            onChange={(event) => update({ number: event.target.value })}
            autoComplete="off"
          />
        </FieldBox>

        <FieldBox
          id="address-complement"
          label="Complemento"
          className="sm:col-span-2"
        >
          <Input
            id="address-complement"
            value={draft.complement}
            onChange={(event) => update({ complement: event.target.value })}
            autoComplete="off"
          />
        </FieldBox>

        <FieldBox
          id="address-neighborhood"
          label="Bairro"
          className="sm:col-span-2"
        >
          <Input
            id="address-neighborhood"
            value={draft.neighborhood}
            onChange={(event) => update({ neighborhood: event.target.value })}
            autoComplete="off"
          />
        </FieldBox>

        {!hideType && (
          <FieldBox id="address-type" label="Tipo" className="sm:col-span-2">
            <Select
              value={draft.type}
              onValueChange={(next) => update({ type: next as AddressType })}
            >
              <SelectTrigger id="address-type" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {addressTypes.map((option) => (
                  <SelectItem key={option} value={option}>
                    {addressTypeLabels[option]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FieldBox>
        )}

        <FieldBox id="address-state" label="Estado" className="sm:col-span-2">
          <Combobox
            id="address-state"
            options={stateOptions}
            value={draft.stateId}
            onValueChange={handleStateChange}
            placeholder="Selecione"
            searchPlaceholder="Buscar estado…"
            emptyMessage="Nenhum estado encontrado."
          />
        </FieldBox>

        <FieldBox id="address-city" label="Cidade" className="sm:col-span-2">
          <Combobox
            id="address-city"
            options={cityOptions}
            value={draft.cityId}
            onValueChange={(cityId) =>
              update({
                cityId,
                cityName: cities.find((city) => city.id === cityId)?.name ?? "",
              })
            }
            placeholder="Selecione"
            searchPlaceholder="Buscar cidade…"
            emptyMessage="Nenhuma cidade encontrada."
            disabled={!draft.stateId}
            loading={citiesLoading}
            onSearchChange={handleCitySearch}
          />
        </FieldBox>
      </div>

      {message && (
        <p role="alert" className="text-sm text-destructive">
          {message}
        </p>
      )}

      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onCancel}>
          <X aria-hidden="true" />
          Cancelar
        </Button>
        <Button type="button" disabled={pending} onClick={submit}>
          {/* Texto próprio (ex.: endereço da empresa): sem o "+" de adicionar. */}
          {!customLabel && <Plus aria-hidden="true" />}
          {pending ? (customLabel ? "Aguarde…" : "Adicionando…") : submitLabel}
        </Button>
      </div>
    </div>
  );
}
