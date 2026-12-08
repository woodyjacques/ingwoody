import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import adminService from '../../services/adminService';
import { CONTACT_STATUS_LABEL } from '../../services/contactsService';
import { errorMessage } from '../../services/api';
import { Select, fmtDate } from '../../components/ui';
import { Loading } from '../../components/Loading';
import { DataCard, DataCards, Field as F, Fields } from '../../components/DataCard';

export function AdminContacts() {
  const [status, setStatus] = useState('');
  const [list, setList] = useState<any[] | null>(null);
  useEffect(() => { setList(null); adminService.contacts(status).then(setList).catch((e) => toast.error(errorMessage(e))); }, [status]);
  return (
    <div className="grid gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3"><div><span className="eyebrow">Admin</span><h1 className="font-head text-3xl font-semibold">Contactos</h1></div><Select value={status} onChange={(e) => setStatus(e.target.value)} className="max-w-xs"><option value="">Todos</option>{Object.entries(CONTACT_STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></header>
      {!list ? <Loading /> : list.length === 0 ? <p className="card text-sm text-muted">Sin contactos.</p> : (
        <DataCards>
          {list.map((c) => (
            <DataCard
              key={c.id}
              title={c.company?.name || '—'}
              subtitle={<>→ {c.junior ? <Link to={`/admin/juniors/${c.junior.id}`} className="font-semibold text-forest">{c.junior.fullName}</Link> : '—'}</>}
              badges={<span className={`chip ${c.status === 'accepted' ? 'chip--ok' : c.status === 'rejected' ? 'chip--danger' : c.status === 'pending' ? 'chip--sand' : 'chip--muted'}`}>{CONTACT_STATUS_LABEL[c.status as keyof typeof CONTACT_STATUS_LABEL] || c.status}</span>}
            >
              <Fields cols={3}>
                <F label="Enviado">{fmtDate(c.createdAt, true)}</F>
                <F label="Respondido">{c.respondedAt ? fmtDate(c.respondedAt, true) : 'Sin respuesta'}</F>
                <F label="Crédito">{c.refunded ? 'Devuelto' : 'Consumido'}</F>
              </Fields>
            </DataCard>
          ))}
        </DataCards>
      )}
    </div>
  );
}
