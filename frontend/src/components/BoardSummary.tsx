import { useEffect, useRef, type CSSProperties } from 'react';
import { statusConfig } from '../config/status';
import { daysBetween, formatShortDate, pluralDays } from '../lib/dates';
import { projectStatuses, type Project, type ProjectStatus } from '../types/project';

interface BoardSummaryProps {
  columns: Record<ProjectStatus, Project[]>;
  today: string;
}

/** Atrasados primeiro: é o que pede ação. Depois quem está correndo, quem vai começar e quem já fechou. */
const rowOrder: ProjectStatus[] = ['ATRASADO', 'EM_ANDAMENTO', 'A_INICIAR', 'CONCLUIDO'];

const monthFormat = new Intl.DateTimeFormat('pt-BR', { month: 'short', timeZone: 'UTC' });

function addDays(value: string, days: number): string {
  const date = new Date(Date.parse(`${value}T00:00:00Z`) + days * 86_400_000);
  return date.toISOString().slice(0, 10);
}

/** Primeiro dia de cada mês dentro da janela, para as marcas do eixo. */
function monthTicks(from: string, to: string): string[] {
  const ticks: string[] = [];
  let year = Number(from.slice(0, 4));
  let month = Number(from.slice(5, 7)) + 1;
  for (;;) {
    if (month > 12) { month = 1; year += 1; }
    const tick = `${year}-${String(month).padStart(2, '0')}-01`;
    if (tick > to) return ticks;
    ticks.push(tick);
    month += 1;
  }
}

/**
 * Prazos do quadro: uma linha por projeto na mesma régua de tempo, com o traço de hoje
 * cortando todas. Mostra de uma vez quem passou do prazo e por quanto.
 */
export function BoardSummary({ columns, today }: BoardSummaryProps) {
  const all = projectStatuses.flatMap((status) => columns[status]);
  const departments = new Set(all.flatMap((project) => project.responsibles.map((responsible) => responsible.department)));
  const late = columns.ATRASADO;
  const lateDays = late.reduce((sum, project) => sum + project.delayDays, 0);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Em tela estreita a régua rola de lado: abre já com o traço de hoje no meio.
  useEffect(() => {
    const box = scrollRef.current;
    const grid = box?.firstElementChild as HTMLElement | null;
    if (!box || !grid || box.scrollWidth <= box.clientWidth) return;
    const name = parseFloat(getComputedStyle(grid).getPropertyValue('--name')) || 0;
    const todayN = parseFloat(grid.style.getPropertyValue('--today-n')) || 0;
    const x = name + (grid.offsetWidth - name) * todayN;
    box.scrollLeft = Math.max(0, x - box.clientWidth / 2 - name / 2);
  }, [today, columns]);

  if (all.length === 0) {
    return (
      <section className="timeline" aria-label="Prazos do quadro">
        <p className="timeline__empty">Nenhum projeto cadastrado ainda.</p>
      </section>
    );
  }

  const dated = rowOrder.flatMap((status) =>
    [...columns[status]].sort((a, b) => (a.plannedStartDate ?? '9999').localeCompare(b.plannedStartDate ?? '9999')),
  );

  // Janela: do início previsto mais antigo até o fim mais distante (previsto, realizado ou hoje), com folga.
  const starts = dated.map((p) => p.plannedStartDate).filter((d): d is string => !!d);
  const ends = dated.flatMap((p) => [p.plannedEndDate, p.actualEndDate]).filter((d): d is string => !!d);
  const windowStart = addDays([...starts, today].sort()[0], -10);
  const windowEnd = addDays([...ends, today].sort().at(-1)!, 10);
  const span = Math.max(1, daysBetween(windowStart, windowEnd));
  const at = (date: string) => Math.min(100, Math.max(0, (daysBetween(windowStart, date) / span) * 100));
  const bar = (from: string, to: string): CSSProperties => ({ left: `${at(from)}%`, width: `${Math.max(0.4, at(to) - at(from))}%` });

  return (
    <section className="timeline" aria-labelledby="timeline-title">
      <header className="timeline__head">
        <div>
          <h2 id="timeline-title">Prazos do quadro</h2>
          <p className="timeline__facts">
            <span className="numeric">{all.length}</span> {all.length === 1 ? 'projeto' : 'projetos'} em{' '}
            <span className="numeric">{departments.size}</span> {departments.size === 1 ? 'secretaria' : 'secretarias'}
          </p>
        </div>
        <p className={`timeline__late${late.length > 0 ? ' timeline__late--on' : ''}`}>
          <strong className="numeric">{late.length}</strong>
          <span>
            {late.length === 0
              ? 'nenhum projeto atrasado'
              : `${late.length === 1 ? 'atrasado' : 'atrasados'}${lateDays > 0 ? `, somando ${pluralDays(lateDays)} além do prazo` : ''}`}
          </span>
        </p>
      </header>

      <div className="timeline__scroll" ref={scrollRef}>
        <div className="timeline__grid" style={{ '--today': `${at(today)}%`, '--today-n': at(today) / 100 } as CSSProperties}>
          <span className="timeline__corner" aria-hidden="true" />
          <div className="timeline__axis" aria-hidden="true">
            {monthTicks(windowStart, windowEnd).filter((tick) => at(tick) < 96).map((tick) => (
              <span key={tick} style={{ left: `${at(tick)}%` }}>
                {monthFormat.format(new Date(`${tick}T00:00:00Z`)).replace('.', '')}
                {tick.endsWith('-01-01') && ` ${tick.slice(0, 4)}`}
              </span>
            ))}
            <b className="timeline__today-label">Hoje, {formatShortDate(today, today)}</b>
          </div>

          <ol className="timeline__rows">
            {dated.map((project) => {
              const slug = statusConfig[project.status].slug;
              const { plannedStartDate: start, plannedEndDate: end, actualStartDate, actualEndDate } = project;
              const finish = actualEndDate ?? today;
              const idle = !actualStartDate && !actualEndDate;
              return (
                <li key={project.id} className={`timeline__row timeline__row--${slug}`}>
                  <span className="timeline__name" title={project.name}>{project.name}</span>
                  <span className="timeline__lane" aria-label={`${project.name}: ${statusConfig[project.status].label}`}>
                    {start && end && (
                      <>
                        <i className="timeline__planned" style={bar(start, end)} />
                        {finish > start && <i className={`timeline__elapsed${idle ? ' timeline__elapsed--idle' : ''}`} style={bar(start, finish < end ? finish : end)} />}
                        {finish > end && project.status !== 'A_INICIAR' && <i className="timeline__overrun" style={bar(end, finish)} />}
                      </>
                    )}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>

      <ul className="timeline__key" aria-label="Legenda">
        <li><i className="key-planned" />Previsto</li>
        <li><i className="key-elapsed" />Já corrido</li>
        <li><i className="key-idle" />Atrasado sem começar</li>
        <li><i className="key-overrun" />Além do prazo</li>
      </ul>
    </section>
  );
}
