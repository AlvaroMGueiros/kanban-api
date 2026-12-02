const dayInMs = 86_400_000;

/** Data de hoje no formato ISO (AAAA-MM-DD), no fuso de quem usa o quadro. */
export function todayIso(now = new Date()): string {
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

function toUtc(value: string): number {
  return Date.parse(`${value}T00:00:00Z`);
}

/** Dias corridos de `from` até `to` (negativo quando `to` vem antes). */
export function daysBetween(from: string, to: string): number {
  return Math.round((toUtc(to) - toUtc(from)) / dayInMs);
}

const shortFormat = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', timeZone: 'UTC' });
const fullFormat = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
const longFormat = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

const clean = (text: string) => text.replace(/\./g, '').replace(/ de /g, ' ');

/** "14 mar" no ano corrente, "14 mar 2027" fora dele. */
export function formatShortDate(value: string, today = todayIso()): string {
  const date = new Date(toUtc(value));
  const sameYear = value.slice(0, 4) === today.slice(0, 4);
  return clean((sameYear ? shortFormat : fullFormat).format(date));
}

/** "quarta-feira, 2 de dezembro de 2026" */
export function formatLongDate(value: string): string {
  return longFormat.format(new Date(toUtc(value)));
}

export function pluralDays(days: number): string {
  return `${days} ${days === 1 ? 'dia' : 'dias'}`;
}
