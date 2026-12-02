import { useEffect, useRef, useState, type DragEvent } from 'react';
import { statusConfig } from '../config/status';
import { projectStatuses, type Project, type ProjectStatus } from '../types/project';
import { ScheduleRuler } from './ScheduleRuler';

interface ProjectCardProps {
  project: Project;
  today: string;
  moving: boolean;
  onDragStart: (project: Project) => void;
  onDragEnd: () => void;
  onMove: (project: Project, targetStatus: ProjectStatus) => void;
  onEdit: (project: Project) => void;
  onDelete: (project: Project) => void;
}

function describeResponsibles(project: Project): string {
  const names = project.responsibles.map((responsible) => responsible.name);
  if (names.length === 0) return 'Sem responsável';
  if (names.length <= 2) return names.join(' e ');
  return `${names[0]}, ${names[1]} e mais ${names.length - 2}`;
}

function describeDepartments(project: Project): string {
  const departments = [...new Set(project.responsibles.map((responsible) => responsible.department))];
  return departments.join(', ') || 'Sem secretaria';
}

export function ProjectCard({ project, today, moving, onDragStart, onDragEnd, onMove, onEdit, onDelete }: ProjectCardProps) {
  const menuRef = useRef<HTMLDetailsElement>(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    function closeMenu(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) {
        menuRef.current?.removeAttribute('open');
      }
    }
    function closeMenuByKeyboard(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        menuRef.current?.removeAttribute('open');
      }
    }
    document.addEventListener('mousedown', closeMenu);
    document.addEventListener('keydown', closeMenuByKeyboard);
    return () => {
      document.removeEventListener('mousedown', closeMenu);
      document.removeEventListener('keydown', closeMenuByKeyboard);
    };
  }, []);

  function startDragging(event: DragEvent<HTMLElement>) {
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', String(project.id));
    setDragging(true);
    onDragStart(project);
  }

  function finishDragging() {
    setDragging(false);
    onDragEnd();
  }

  function runFromMenu(action: () => void) {
    menuRef.current?.removeAttribute('open');
    action();
  }

  return (
    <article
      className={`card${moving ? ' card--moving' : ''}${dragging ? ' card--dragging' : ''}`}
      draggable={!moving}
      onDragStart={startDragging}
      onDragEnd={finishDragging}
      aria-busy={moving}
    >
      <header className="card__header">
        <span className="card__department">{describeDepartments(project)}</span>
        <details ref={menuRef} className="menu">
          <summary className="icon-button" aria-label={`Opções do projeto ${project.name}`} title="Opções">
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="19" cy="12" r="1.6" /></svg>
          </summary>
          <div className="menu__panel">
            <button type="button" onClick={() => runFromMenu(() => onEdit(project))} disabled={moving}>Editar datas e equipe</button>
            <p className="menu__label">Mover para</p>
            {projectStatuses.filter((status) => status !== project.status).map((status) => (
              <button
                key={status}
                type="button"
                className={`menu__move menu__move--${statusConfig[status].slug}`}
                onClick={() => runFromMenu(() => onMove(project, status))}
                disabled={moving}
              >
                {statusConfig[status].label}
              </button>
            ))}
            <hr />
            <button type="button" className="menu__danger" onClick={() => runFromMenu(() => onDelete(project))} disabled={moving}>Excluir projeto</button>
          </div>
        </details>
      </header>
      <h3 className="card__title">{project.name}</h3>
      <p className="card__people">{describeResponsibles(project)}</p>
      <ScheduleRuler project={project} today={today} />
      {moving && <span className="card__moving" role="status">Movendo…</span>}
    </article>
  );
}
