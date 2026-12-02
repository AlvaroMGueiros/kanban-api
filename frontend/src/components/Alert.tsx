interface AlertProps {
  message: string;
  tone: 'danger' | 'success';
  onClose: () => void;
}

/** Aviso com a mensagem da API. Erros ficam até serem fechados, porque trazem a dica do que ajustar. */
export function Alert({ message, tone, onClose }: AlertProps) {
  return (
    <div className={`alert alert--${tone}`} role={tone === 'danger' ? 'alert' : 'status'}>
      <span className="alert__mark" aria-hidden="true" />
      <p>{message}</p>
      <button type="button" className="icon-button" onClick={onClose} aria-label="Fechar mensagem">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
      </button>
    </div>
  );
}
