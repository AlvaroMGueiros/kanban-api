import { useEffect } from 'react';

interface ConfirmDeleteModalProps {
  subjectName: string;
  subjectLabel: string;
  deleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDeleteModal({ subjectName, subjectLabel, deleting, onCancel, onConfirm }: ConfirmDeleteModalProps) {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !deleting) {
        onCancel();
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [deleting, onCancel]);

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={deleting ? undefined : onCancel}>
      <section
        className="modal modal--confirm"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-delete-title"
        aria-describedby="confirm-delete-description"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <h2 id="confirm-delete-title">Excluir {subjectLabel}?</h2>
        <p id="confirm-delete-description">
          <strong>{subjectName}</strong> será removido de forma permanente. Não dá para desfazer.
        </p>
        <footer className="modal__footer">
          <button type="button" className="button button--quiet" onClick={onCancel} disabled={deleting}>
            Cancelar
          </button>
          <button type="button" className="button button--danger" onClick={onConfirm} disabled={deleting} autoFocus>
            {deleting ? 'Excluindo…' : `Excluir ${subjectLabel}`}
          </button>
        </footer>
      </section>
    </div>
  );
}
