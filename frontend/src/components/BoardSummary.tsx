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
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><rect x="3.5" y="4.5" width="5" height="15" rx="1.5" /><rect x="9.5" y="4.5" width="5" height="10" rx="1.5" /><rect x="15.5" y="4.5" width="5" height="12.5" rx="1.5" /></svg>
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
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 20V6.5L10 4v16M10 20h10V9.5L14 8" /><path d="M7 9h.01M7 13h.01M7 17h.01M14 12h3M14 16h3" /></svg>
          {departments.size === 1 ? 'Secretaria envolvida' : 'Secretarias envolvidas'}
        </p>
        <strong className="stat__value numeric">{departments.size}</strong>
      </article>

      <article className="stat">
        <p className="stat__label">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="13" r="7.5" /><path d="M12 9v4l2.5 2M9.5 3h5" /></svg>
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
