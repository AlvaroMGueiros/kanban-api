import { statusConfig } from '../config/status';
import { pluralDays } from '../lib/dates';
import { projectStatuses, type Project, type ProjectStatus } from '../types/project';

interface BoardSummaryProps {
  columns: Record<ProjectStatus, Project[]>;
}

/**
 * Resumo do quadro em uma frase e uma barra com a proporção de projetos em cada etapa.
 * A barra é também a legenda das cores usadas nas colunas e nas réguas de prazo.
 */
export function BoardSummary({ columns }: BoardSummaryProps) {
  const all = projectStatuses.flatMap((status) => columns[status]);
  const total = all.length;
  const departments = new Set(all.flatMap((project) => project.responsibles.map((responsible) => responsible.department)));
  const late = columns.ATRASADO;
  const lateDays = late.reduce((sum, project) => sum + project.delayDays, 0);

  return (
    <section className="summary" aria-label="Resumo do quadro">
      <p className="summary__sentence">
        {total === 0 ? (
          'Nenhum projeto cadastrado ainda.'
        ) : (
          <>
            <strong className="numeric">{total}</strong> {total === 1 ? 'projeto' : 'projetos'} em{' '}
            <strong className="numeric">{departments.size}</strong> {departments.size === 1 ? 'secretaria' : 'secretarias'}.{' '}
            {late.length === 0 ? (
              'Nenhum está atrasado.'
            ) : (
              <span className="summary__late">
                {late.length} {late.length === 1 ? 'atrasado' : 'atrasados'}
                {lateDays > 0 && <>, somando {pluralDays(lateDays)} além do prazo</>}.
              </span>
            )}
          </>
        )}
      </p>
      {total > 0 && (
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
      )}
    </section>
  );
}
