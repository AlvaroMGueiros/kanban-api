import { useEffect, useMemo, useState, type JSX } from 'react';
import { Alert } from './components/Alert';
import { BoardSummary } from './components/BoardSummary';
import { CatalogPage } from './components/CatalogPage';
import { ConfirmDeleteModal } from './components/ConfirmDeleteModal';
import { KanbanColumn } from './components/KanbanColumn';
import { ProjectFormModal } from './components/ProjectFormModal';
import { useKanbanBoard } from './hooks/useKanbanBoard';
import { useProjectManagement } from './hooks/useProjectManagement';
import { formatLongDate, todayIso } from './lib/dates';
import { projectStatuses, type Project, type ProjectStatus } from './types/project';

type View = 'kanban' | 'responsibles' | 'departments';

const views: { id: View; label: string; icon: JSX.Element }[] = [
  {
    id: 'kanban',
    label: 'Quadro',
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><rect x="3.5" y="4" width="5" height="16" rx="1.6" /><rect x="9.5" y="4" width="5" height="10.5" rx="1.6" /><rect x="15.5" y="4" width="5" height="13" rx="1.6" /></svg>,
  },
  {
    id: 'responsibles',
    label: 'Responsáveis',
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="8.5" r="3.8" /><path d="M4.8 20c.9-3.6 3.7-5.6 7.2-5.6s6.3 2 7.2 5.6" /></svg>,
  },
  {
    id: 'departments',
    label: 'Secretarias',
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 20V6.5L10 4v16M10 20h10V9.5L14 8" /><path d="M7 9h.01M7 13h.01M7 17h.01M14 12h3M14 16h3" /></svg>,
  },
];

function matchesFilters(project: Project, search: string, department: string): boolean {
  if (department && !project.responsibles.some((responsible) => responsible.department === department)) {
    return false;
  }
  if (!search) {
    return true;
  }
  const text = [project.name, `#${project.id}`, ...project.responsibles.flatMap((responsible) => [responsible.name, responsible.department])]
    .join(' ')
    .toLocaleLowerCase('pt-BR');
  return text.includes(search);
}

export default function App() {
  const [currentView, setCurrentView] = useState<View>('kanban');
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('');
  const today = todayIso();
  const {
    columns,
    loading,
    movingProjectId,
    errorMessage,
    successMessage,
    dismissError,
    dismissSuccess,
    showError,
    showSuccess,
    loadProjects,
    moveProject,
  } = useKanbanBoard();
  const [draggedProject, setDraggedProject] = useState<Project | null>(null);
  const projectManagement = useProjectManagement({
    refreshProjects: loadProjects,
    showError,
    showSuccess,
  });

  useEffect(() => {
    if (!successMessage) return;
    const timer = window.setTimeout(dismissSuccess, 4500);
    return () => window.clearTimeout(timer);
  }, [successMessage, dismissSuccess]);

  const departments = useMemo(() => {
    const names = projectStatuses.flatMap((status) => columns[status].flatMap((project) => project.responsibles.map((responsible) => responsible.department)));
    return [...new Set(names)].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [columns]);

  const normalizedSearch = search.trim().toLocaleLowerCase('pt-BR');
  const visibleColumns = useMemo(() => {
    const entries = projectStatuses.map((status) => [status, columns[status].filter((project) => matchesFilters(project, normalizedSearch, department))] as const);
    return Object.fromEntries(entries) as Record<ProjectStatus, Project[]>;
  }, [columns, normalizedSearch, department]);
  const filtering = normalizedSearch !== '' || department !== '';

  return (
    <div className="app-shell">
      <aside className="rail">
        <div className="rail__brand" title="Carteira de projetos">
          <span className="brand__mark" aria-hidden="true"><span /><span /><span /><span /></span>
        </div>
        <nav className="rail__nav" aria-label="Navegação principal">
          {views.map((view) => (
            <button
              key={view.id}
              type="button"
              className="rail__item"
              data-label={view.label}
              aria-label={view.label}
              aria-current={currentView === view.id ? 'page' : undefined}
              onClick={() => setCurrentView(view.id)}
            >
              {view.icon}
            </button>
          ))}
        </nav>
      </aside>

      <div className="workspace">
      <header className="workspace__top">
        <p className="crumb">Carteira de projetos <span aria-hidden="true">/</span> <strong>{views.find((view) => view.id === currentView)?.label}</strong></p>
        <p className="today-chip">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>
          Hoje é {formatLongDate(today)}
        </p>
      </header>

      <main className="page">
        {currentView === 'kanban' ? (
          <>
            <header className="board-header">
              <h1>Quadro de projetos</h1>
              <div className="board-header__actions">
                <button type="button" className="icon-button" onClick={() => void loadProjects()} disabled={loading} aria-label="Atualizar quadro" title="Atualizar quadro">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true" className={loading ? 'spin' : undefined}><path d="M20 11a8 8 0 1 0-2.3 5.7" /><path d="M20 4v7h-7" /></svg>
                </button>
                <button type="button" className="button button--primary" onClick={() => void projectManagement.openProjectForm(null)}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
                  Novo projeto
                </button>
              </div>
            </header>

            {!loading && <BoardSummary columns={columns} today={today} />}

            <div className="filters" role="search">
              <label className="filters__search">
                <span className="sr-only">Buscar projeto, pessoa ou secretaria</span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>
                <input className="input" type="search" placeholder="Buscar projeto, pessoa ou secretaria" value={search} onChange={(event) => setSearch(event.target.value)} />
              </label>
              <label className="filters__department">
                <span className="sr-only">Filtrar por secretaria</span>
                <select className="input" value={department} onChange={(event) => setDepartment(event.target.value)}>
                  <option value="">Todas as secretarias</option>
                  {departments.map((name) => <option key={name} value={name}>{name}</option>)}
                </select>
              </label>
              {filtering && (
                <button type="button" className="button button--quiet" onClick={() => { setSearch(''); setDepartment(''); }}>Limpar filtros</button>
              )}
            </div>

            {loading ? (
              <div className="loading-state" role="status">Carregando projetos…</div>
            ) : (
              <div className={`board${draggedProject ? ' board--dragging' : ''}`}>
                {projectStatuses.map((status) => (
                  <KanbanColumn
                    key={status}
                    status={status}
                    projects={visibleColumns[status]}
                    totalCount={columns[status].length}
                    today={today}
                    movingProjectId={movingProjectId}
                    draggedProject={draggedProject}
                    onDragStart={setDraggedProject}
                    onDragEnd={() => setDraggedProject(null)}
                    onDropProject={(targetStatus) => {
                      if (draggedProject) {
                        void moveProject(draggedProject, targetStatus);
                        setDraggedProject(null);
                      }
                    }}
                    onMove={(project, targetStatus) => void moveProject(project, targetStatus)}
                    onEdit={(project) => void projectManagement.openProjectForm(project)}
                    onDelete={projectManagement.requestProjectDeletion}
                  />
                ))}
              </div>
            )}
          </>
        ) : (
          <CatalogPage mode={currentView} />
        )}
      </main>
      </div>

      <div className="toasts" aria-live="polite">
        {errorMessage && <Alert message={errorMessage} tone="danger" onClose={dismissError} />}
        {successMessage && <Alert message={successMessage} tone="success" onClose={dismissSuccess} />}
      </div>

      {projectManagement.formOpen && (
        <ProjectFormModal
          project={projectManagement.editingProject}
          responsibles={projectManagement.responsibles}
          saving={projectManagement.saving}
          errorMessage={projectManagement.formErrorMessage}
          onClose={projectManagement.closeProjectForm}
          onSubmit={(request) => void projectManagement.saveProject(request)}
        />
      )}
      {projectManagement.projectToDelete && (
        <ConfirmDeleteModal
          subjectName={projectManagement.projectToDelete.name}
          subjectLabel="projeto"
          deleting={projectManagement.deleting}
          onCancel={projectManagement.cancelProjectDeletion}
          onConfirm={() => void projectManagement.confirmProjectDeletion()}
        />
      )}
    </div>
  );
}
