import { useState } from 'react';
import { statusConfig } from '../config/status';
import type { Project, ProjectStatus } from '../types/project';
import { ProjectCard } from './ProjectCard';

interface KanbanColumnProps {
  status: ProjectStatus;
  projects: Project[];
  totalCount: number;
  today: string;
  movingProjectId: number | null;
  draggedProject: Project | null;
  onDragStart: (project: Project) => void;
  onDragEnd: () => void;
  onDropProject: (status: ProjectStatus) => void;
  onMove: (project: Project, targetStatus: ProjectStatus) => void;
  onEdit: (project: Project) => void;
  onDelete: (project: Project) => void;
}

export function KanbanColumn({
  status,
  projects,
  totalCount,
  today,
  movingProjectId,
  draggedProject,
  onDragStart,
  onDragEnd,
  onDropProject,
  onMove,
  onEdit,
  onDelete,
}: KanbanColumnProps) {
  const [dragOver, setDragOver] = useState(false);
  const config = statusConfig[status];
  const canReceiveProject = draggedProject !== null && draggedProject.status !== status;
  const filtered = projects.length !== totalCount;

  return (
    <section
      className={`column column--${config.slug}${canReceiveProject ? ' column--available' : ''}${dragOver && canReceiveProject ? ' column--over' : ''}`}
      aria-labelledby={`column-${status}`}
      onDragOver={(event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = canReceiveProject ? 'move' : 'none';
        setDragOver(canReceiveProject);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setDragOver(false);
        }
      }}
      onDrop={(event) => {
        event.preventDefault();
        setDragOver(false);
        if (canReceiveProject) {
          onDropProject(status);
        }
      }}
    >
      <header className="column__header">
        <h2 id={`column-${status}`}>{config.label}</h2>
        <span className="column__count numeric" aria-label={filtered ? `${projects.length} de ${totalCount} projetos` : `${totalCount} projetos`}>
          {filtered ? `${projects.length} de ${totalCount}` : totalCount}
        </span>
        <p>{config.description}</p>
      </header>
      <div className="column__cards">
        {canReceiveProject && <div className="column__drop">Soltar em {config.label}</div>}
        {projects.map((project) => (
          <ProjectCard
            key={project.id}
            project={project}
            today={today}
            moving={movingProjectId === project.id}
            onDragStart={onDragStart}
            onDragEnd={onDragEnd}
            onMove={onMove}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        ))}
        {projects.length === 0 && !canReceiveProject && (
          <p className="column__empty">{filtered ? 'Nenhum projeto com esse filtro.' : 'Nenhum projeto nesta etapa.'}</p>
        )}
      </div>
    </section>
  );
}
