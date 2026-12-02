import { daysBetween, formatShortDate, pluralDays } from '../lib/dates';
import type { Project } from '../types/project';

interface ScheduleRulerProps {
  project: Project;
  today: string;
}

interface Segment {
  from: number;
  to: number;
}

const clamp = (value: number) => Math.min(100, Math.max(0, value));

/**
 * Régua de prazo: o trecho previsto é a pista; o tempo já corrido preenche a pista;
 * o que passou do término previsto aparece em vermelho; um traço marca hoje.
 */
export function ScheduleRuler({ project, today }: ScheduleRulerProps) {
  const { plannedStartDate: start, plannedEndDate: end, actualEndDate, status } = project;

  if (!start || !end) {
    return (
      <div className="ruler ruler--empty">
        <p className="ruler__caption">{start ? `Início previsto em ${formatShortDate(start, today)}, sem término previsto` : 'Sem datas previstas'}</p>
      </div>
    );
  }

  const finish = actualEndDate ?? today;
  const rangeEnd = finish > end ? finish : end;
  const rangeStart = start < today ? start : today;
  const total = Math.max(1, daysBetween(rangeStart, rangeEnd));
  const position = (date: string) => clamp((daysBetween(rangeStart, date) / total) * 100);

  const planned: Segment = { from: position(start), to: position(end) };
  const elapsedUntil = actualEndDate ?? today;
  const elapsed: Segment | null = elapsedUntil > start ? { from: planned.from, to: position(elapsedUntil < end ? elapsedUntil : end) } : null;
  // Sem início realizado, o tempo corrido desde o início previsto é espera, não execução.
  const idle = !project.actualStartDate && !actualEndDate;
  const overrun: Segment | null = finish > end ? { from: planned.to, to: position(finish) } : null;
  const showToday = status !== 'CONCLUIDO';

  return (
    <div className={`ruler ruler--${status.toLowerCase().replace('_', '-')}`}>
      <div className="ruler__track" aria-hidden="true">
        <span className="ruler__planned" style={{ left: `${planned.from}%`, width: `${planned.to - planned.from}%` }} />
        {elapsed && <span className={`ruler__elapsed${idle ? ' ruler__elapsed--idle' : ''}`} style={{ left: `${elapsed.from}%`, width: `${elapsed.to - elapsed.from}%` }} />}
        {overrun && <span className="ruler__overrun" style={{ left: `${overrun.from}%`, width: `${overrun.to - overrun.from}%` }} />}
        {showToday && <span className="ruler__today" style={{ left: `${position(today)}%` }} />}
      </div>
      <p className="ruler__dates numeric">
        Previsto de {formatShortDate(start, today)} a {formatShortDate(end, today)}
      </p>
      <p className="ruler__caption">{caption(project, today)}</p>
    </div>
  );
}

function caption(project: Project, today: string): string {
  const { status, plannedStartDate, plannedEndDate, actualStartDate, actualEndDate, delayDays, remainingTimePercentage } = project;
  switch (status) {
    case 'CONCLUIDO': {
      if (!actualEndDate) return 'Concluído';
      const late = plannedEndDate && actualEndDate > plannedEndDate ? daysBetween(plannedEndDate, actualEndDate) : 0;
      return `Concluído em ${formatShortDate(actualEndDate, today)}${late > 0 ? `, ${pluralDays(late)} após o previsto` : ', dentro do prazo'}`;
    }
    case 'ATRASADO':
      if (!actualStartDate && plannedStartDate && plannedStartDate < today && delayDays === 0) {
        return `Não iniciado; início previsto para ${formatShortDate(plannedStartDate, today)}`;
      }
      return `${pluralDays(delayDays)} além do término previsto`;
    case 'EM_ANDAMENTO':
      return `${Math.round(remainingTimePercentage)}% do prazo restante`;
    default:
      return plannedStartDate ? `Começa em ${formatShortDate(plannedStartDate, today)}` : 'Aguardando início';
  }
}
