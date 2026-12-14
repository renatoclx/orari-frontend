type CalendarStartInput = {
  date?: Date;
  minDate?: Date;
  maxDate?: Date;
  today?: Date;
};

/**
 * Mês em que o calendário abre: a data escolhida; sem ela, hoje — e, se hoje
 * estiver fora dos limites, o limite mais próximo. Abrir no limite máximo
 * levava campos que aceitam datas futuras (até 10 anos) a abrir em 2036.
 */
export function calendarStartMonth({
  date,
  minDate,
  maxDate,
  today = new Date(),
}: CalendarStartInput): Date {
  if (date) return date;
  if (minDate && today < minDate) return minDate;
  if (maxDate && today > maxDate) return maxDate;
  return today;
}
