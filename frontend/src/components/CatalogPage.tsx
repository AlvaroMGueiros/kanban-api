import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { catalogApi } from '../api/catalogApi';
import type { Department, Responsible, ResponsibleRequest } from '../types/project';
import { Alert } from './Alert';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';

type CatalogMode = 'responsibles' | 'departments';
type CatalogRecord = Responsible | Department;

interface CatalogPageProps {
  mode: CatalogMode;
}

const emptyResponsible: ResponsibleRequest = { name: '', email: '', role: '', department: '' };

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Não foi possível concluir a operação.';
}

export function CatalogPage({ mode }: CatalogPageProps) {
  const [records, setRecords] = useState<CatalogRecord[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [responsibleForm, setResponsibleForm] = useState<ResponsibleRequest>(emptyResponsible);
  const [departmentName, setDepartmentName] = useState('');
  const [message, setMessage] = useState<{ tone: 'danger' | 'success'; text: string } | null>(null);
  const [recordToDelete, setRecordToDelete] = useState<CatalogRecord | null>(null);
  const [busy, setBusy] = useState(false);

  const loadRecords = useCallback(async () => {
    try {
      if (mode === 'responsibles') {
        const [responsibles, departmentList] = await Promise.all([
          catalogApi.listResponsibles(),
          catalogApi.listDepartments(),
        ]);
        setRecords(responsibles);
        setDepartments(departmentList);
      } else {
        setRecords(await catalogApi.listDepartments());
      }
    } catch (error) {
      setMessage({ tone: 'danger', text: getErrorMessage(error) });
    }
  }, [mode]);

  useEffect(() => {
    clearForm();
    void loadRecords();
  }, [loadRecords]);

  function clearForm() {
    setEditingId(null);
    setResponsibleForm(emptyResponsible);
    setDepartmentName('');
  }

  async function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      if (mode === 'responsibles') {
        if (editingId) {
          await catalogApi.updateResponsible(editingId, responsibleForm);
        } else {
          await catalogApi.createResponsible(responsibleForm);
        }
        setResponsibleForm(emptyResponsible);
      } else {
        if (editingId) {
          await catalogApi.updateDepartment(editingId, departmentName);
        } else {
          await catalogApi.createDepartment(departmentName);
        }
        setDepartmentName('');
      }
      clearForm();
      setMessage({ tone: 'success', text: 'Cadastro salvo com sucesso.' });
      await loadRecords();
    } catch (error) {
      setMessage({ tone: 'danger', text: getErrorMessage(error) });
    } finally {
      setBusy(false);
    }
  }

  function editRecord(record: CatalogRecord) {
    setEditingId(record.id);
    if (mode === 'responsibles') {
      const responsible = record as Responsible;
      setResponsibleForm({
        name: responsible.name,
        email: responsible.email,
        role: responsible.role,
        department: responsible.department,
      });
    } else {
      setDepartmentName(record.name);
    }
  }

  async function confirmDeletion() {
    if (!recordToDelete) {
      return;
    }
    setBusy(true);
    try {
      if (mode === 'responsibles') {
        await catalogApi.deleteResponsible(recordToDelete.id);
      } else {
        await catalogApi.deleteDepartment(recordToDelete.id);
      }
      setRecordToDelete(null);
      setMessage({ tone: 'success', text: 'Cadastro excluído com sucesso.' });
      await loadRecords();
    } catch (error) {
      setMessage({ tone: 'danger', text: getErrorMessage(error) });
    } finally {
      setBusy(false);
    }
  }

  const title = mode === 'responsibles' ? 'Responsáveis' : 'Secretarias';

  const isResponsibles = mode === 'responsibles';
  const field = (label: string, input: ReactNode) => <label className="field"><span>{label}</span>{input}</label>;

  return (
    <div className="catalog">
      <header className="catalog__header">
        <h1>{title}</h1>
        <p>
          {isResponsibles
            ? `${records.length} ${records.length === 1 ? 'pessoa pode' : 'pessoas podem'} ser atribuídas aos projetos.`
            : `${records.length} ${records.length === 1 ? 'secretaria disponível' : 'secretarias disponíveis'} para os responsáveis.`}
        </p>
      </header>
      {message && <Alert message={message.text} tone={message.tone} onClose={() => setMessage(null)} />}
      <div className="catalog__layout">
        <form className="catalog__form" onSubmit={submitForm}>
          <h2>{editingId ? 'Editar cadastro' : isResponsibles ? 'Nova pessoa responsável' : 'Nova secretaria'}</h2>
          {isResponsibles ? (
            <>
              {field('Nome', <input required value={responsibleForm.name} onChange={(event) => setResponsibleForm((current) => ({ ...current, name: event.target.value }))} />)}
              {field('E-mail', <input required type="email" value={responsibleForm.email} onChange={(event) => setResponsibleForm((current) => ({ ...current, email: event.target.value }))} />)}
              {field('Cargo', <input required value={responsibleForm.role} onChange={(event) => setResponsibleForm((current) => ({ ...current, role: event.target.value }))} />)}
              {field('Secretaria', (
                <select required value={responsibleForm.department} onChange={(event) => setResponsibleForm((current) => ({ ...current, department: event.target.value }))}>
                  <option value="">Selecione</option>
                  {departments.map((department) => <option key={department.id} value={department.name}>{department.name}</option>)}
                </select>
              ))}
            </>
          ) : (
            field('Nome da secretaria', <input required maxLength={120} value={departmentName} onChange={(event) => setDepartmentName(event.target.value)} />)
          )}
          <div className="catalog__form-actions">
            {editingId && <button type="button" className="button button--quiet" onClick={clearForm}>Cancelar</button>}
            <button type="submit" className="button button--primary" disabled={busy}>{editingId ? 'Salvar alterações' : 'Cadastrar'}</button>
          </div>
        </form>
        <div className="catalog__table-wrap">
          <table className="catalog__table">
            <thead>
              <tr>
                <th scope="col">Nome</th>
                {isResponsibles && <><th scope="col">Cargo</th><th scope="col">Secretaria</th></>}
                <th scope="col"><span className="sr-only">Ações</span></th>
              </tr>
            </thead>
            <tbody>
              {records.map((record) => (
                <tr key={record.id} className={editingId === record.id ? 'is-editing' : undefined}>
                  <td>
                    <strong>{record.name}</strong>
                    {isResponsibles && <small>{(record as Responsible).email}</small>}
                  </td>
                  {isResponsibles && <><td>{(record as Responsible).role}</td><td>{(record as Responsible).department}</td></>}
                  <td className="catalog__actions">
                    <button type="button" className="button button--quiet" onClick={() => editRecord(record)}>Editar</button>
                    <button type="button" className="icon-button catalog__delete" onClick={() => setRecordToDelete(record)} aria-label={`Excluir ${record.name}`} title="Excluir">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12h10l1-12M9 7V4h6v3" /></svg>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {records.length === 0 && <p className="catalog__empty">Nenhum cadastro ainda. Use o formulário ao lado para criar o primeiro.</p>}
        </div>
      </div>
      {recordToDelete && <ConfirmDeleteModal subjectName={recordToDelete.name} subjectLabel={isResponsibles ? 'responsável' : 'secretaria'} deleting={busy} onCancel={() => setRecordToDelete(null)} onConfirm={() => void confirmDeletion()} />}
    </div>
  );
}
