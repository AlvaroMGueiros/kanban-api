import { statusConfig } from '../config/status';
import { pluralDays } from '../lib/dates';
import { projectStatuses, type Project, type ProjectStatus } from '../types/project';

interface BoardSummaryProps {
  columns: Record<ProjectStatus, Project[]>;
}

/**
 * Resumo do quadro em três cartões: o total com a distribuição por etapa
 * (que também é a legenda das cores), as secretarias e os atrasados.
 */
export function BoardSummary({ columns }: BoardSummaryProps) {
  const all = projectStatuses.flatMap((status) => columns[status]);
  const total = all.length;
  const departments = new Set(all.flatMap((project) => project.responsibles.map((responsible) => responsible.department)));
  const late = columns.ATRASADO;
  const lateDays = late.reduce((sum, project) => sum + project.delayDays, 0);

  if (total === 0) {
    return (
      <section className="summary" aria-label="Resumo do quadro">
        <p className="summary__empty">Nenhum projeto cadastrado ainda.</p>
      </section>
    );
  }

  return (
    <section className="summary" aria-label="Resumo do quadro">
      <article className="stat stat--wide">
        <p className="stat__label">
          {total === 1 ? 'Projeto no quadro' : 'Projetos no quadro'}
        </p>
        <strong className="stat__value numeric">{total}</strong>
        <div className="distribution">
          <div className="distribution__bar" aria-hidden="true">
            {projectStatuses.map((status) => columns[status].length > 0 && (
              <span key={status} className={`distribution__part distribution__part--${statusConfig[status].slug}`} style={{ flexGrow: columns[status].length }} />
            ))}
          </div>
          <ul className="distribution__legend">
            {projectStatuses.map((status) => (
              <li key={status} className={`distribution__item distribution__item--${statusConfig[status].slug}`}>
                <span className="distribution__swatch" aria-hidden="true" />
                {statusConfig[status].label}
                <strong className="numeric">{columns[status].length}</strong>
              </li>
            ))}
          </ul>
        </div>
      </article>

      <article className="stat">
        <p className="stat__label">
          {departments.size === 1 ? 'Secretaria envolvida' : 'Secretarias envolvidas'}
        </p>
        <strong className="stat__value numeric">{departments.size}</strong>
      </article>

      <article className="stat">
        <p className="stat__label">
          {late.length === 1 ? 'Projeto atrasado' : 'Projetos atrasados'}
        </p>
        <strong className="stat__value numeric">{late.length}</strong>
        <p className={`stat__note${lateDays > 0 ? ' stat__note--late' : ''}`}>
          {late.length === 0 ? 'Nenhum além do prazo' : lateDays > 0 ? `Somando ${pluralDays(lateDays)} além do prazo` : 'Ainda sem dias além do término'}
        </p>
      </article>
    </section>
  );
}
