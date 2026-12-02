import { useEffect, useState, type FormEvent } from 'react';
import { previewStatus, statusConfig } from '../config/status';
import { todayIso } from '../lib/dates';
import type { Project, ProjectRequest, Responsible } from '../types/project';
import { ResponsibleMultiSelect } from './ResponsibleMultiSelect';

interface ProjectFormModalProps {
  project: Project | null;
  responsibles: Responsible[];
  saving: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onSubmit: (request: ProjectRequest) => void;
}

interface ProjectFormState {
  name: string;
  responsibleIds: number[];
  plannedStartDate: string;
  plannedEndDate: string;
  actualStartDate: string;
  actualEndDate: string;
}

type DateField = 'plannedStartDate' | 'plannedEndDate' | 'actualStartDate' | 'actualEndDate';

function createFormState(project: Project | null): ProjectFormState {
  return {
    name: project?.name ?? '',
    responsibleIds: project?.responsibles.map((responsible) => responsible.id) ?? [],
    plannedStartDate: project?.plannedStartDate ?? '',
    plannedEndDate: project?.plannedEndDate ?? '',
    actualStartDate: project?.actualStartDate ?? '',
    actualEndDate: project?.actualEndDate ?? '',
  };
}

function optionalDate(value: string): string | null {
  return value || null;
}

export function ProjectFormModal({
  project,
  responsibles,
  saving,
  errorMessage,
  onClose,
  onSubmit,
}: ProjectFormModalProps) {
  const [formState, setFormState] = useState(() => createFormState(project));
  const status = previewStatus(
    {
      plannedStartDate: optionalDate(formState.plannedStartDate),
      plannedEndDate: optionalDate(formState.plannedEndDate),
      actualStartDate: optionalDate(formState.actualStartDate),
      actualEndDate: optionalDate(formState.actualEndDate),
    },
    todayIso(),
  );

  useEffect(() => {
    setFormState(createFormState(project));
  }, [project]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !saving) {
        onClose();
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose, saving]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit({
      name: formState.name.trim(),
      responsibleIds: formState.responsibleIds,
      plannedStartDate: optionalDate(formState.plannedStartDate),
      plannedEndDate: optionalDate(formState.plannedEndDate),
      actualStartDate: optionalDate(formState.actualStartDate),
      actualEndDate: optionalDate(formState.actualEndDate),
    });
  }

  function dateInput(field: DateField, label: string) {
    return (
      <label className="field">
        <span>{label}</span>
        <input
          type="date"
          value={formState[field]}
          onChange={(event) => setFormState((current) => ({ ...current, [field]: event.target.value }))}
        />
      </label>
    );
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-form-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="modal__header">
          <h2 id="project-form-title">{project ? 'Editar projeto' : 'Novo projeto'}</h2>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Fechar formulário">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </header>

        <form onSubmit={handleSubmit}>
          {errorMessage && <div className="form-error" role="alert">{errorMessage}</div>}

          <label className="field">
            <span>Nome do projeto</span>
            <input
              required
              autoFocus
              maxLength={200}
              value={formState.name}
              onChange={(event) => setFormState((current) => ({ ...current, name: event.target.value }))}
              placeholder="Ex.: Reforma da escola municipal"
            />
          </label>

          <fieldset className="form-group">
            <legend>Responsáveis</legend>
            {responsibles.length === 0 ? (
              <p className="form-group__note">Nenhum responsável cadastrado. Cadastre um em Responsáveis antes de criar o projeto.</p>
            ) : (
              <ResponsibleMultiSelect
                responsibles={responsibles}
                selectedIds={formState.responsibleIds}
                onChange={(responsibleIds) => setFormState((current) => ({ ...current, responsibleIds }))}
              />
            )}
          </fieldset>

          <div className="schedule-fields">
            <fieldset className="form-group">
              <legend>Previsto</legend>
              {dateInput('plannedStartDate', 'Início previsto')}
              {dateInput('plannedEndDate', 'Término previsto')}
            </fieldset>
            <fieldset className="form-group">
              <legend>Realizado</legend>
              {dateInput('actualStartDate', 'Início realizado')}
              {dateInput('actualEndDate', 'Término realizado')}
            </fieldset>
          </div>

          <p className={`status-preview status-preview--${statusConfig[status].slug}`} aria-live="polite">
            <span className="status-preview__swatch" aria-hidden="true" />
            <span>Com essas datas, o projeto fica em <strong>{statusConfig[status].label}</strong>.</span>
          </p>

          <footer className="modal__footer">
            <button type="button" className="button button--quiet" onClick={onClose} disabled={saving}>Cancelar</button>
            <button
              type="submit"
              className="button button--primary"
              disabled={saving || responsibles.length === 0 || formState.responsibleIds.length === 0}
            >
              {saving ? 'Salvando…' : 'Salvar projeto'}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}
