import type { ProjectStatus } from '../types/project';

export interface StatusConfig {
  label: string;
  description: string;
  /** Sufixo das variáveis de cor em tokens.css (--status-<slug>). */
  slug: string;
}

export const statusConfig: Record<ProjectStatus, StatusConfig> = {
  A_INICIAR: {
    label: 'A iniciar',
    description: 'Sem início realizado',
    slug: 'a-iniciar',
  },
  EM_ANDAMENTO: {
    label: 'Em andamento',
    description: 'Iniciados e dentro do prazo',
    slug: 'em-andamento',
  },
  ATRASADO: {
    label: 'Atrasado',
    description: 'Início ou término previsto já passou',
    slug: 'atrasado',
  },
  CONCLUIDO: {
    label: 'Concluído',
    description: 'Com término realizado',
    slug: 'concluido',
  },
};

export interface ScheduleDates {
  plannedStartDate: string | null;
  plannedEndDate: string | null;
  actualStartDate: string | null;
  actualEndDate: string | null;
}

/**
 * Prévia do status para o formulário, com a mesma ordem de regras do back-end
 * (ProjectStatusPolicy). Quem decide de verdade continua sendo a API.
 */
export function previewStatus(dates: ScheduleDates, today: string): ProjectStatus {
  if (dates.actualEndDate) {
    return 'CONCLUIDO';
  }
  const startOverdue = !dates.actualStartDate && !!dates.plannedStartDate && dates.plannedStartDate < today;
  const endOverdue = !!dates.plannedEndDate && dates.plannedEndDate < today;
  if (startOverdue || endOverdue) {
    return 'ATRASADO';
  }
  return dates.actualStartDate ? 'EM_ANDAMENTO' : 'A_INICIAR';
}
