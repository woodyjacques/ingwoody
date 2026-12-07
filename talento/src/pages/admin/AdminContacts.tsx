import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import adminService from '../../services/adminService';
import { CONTACT_STATUS_LABEL } from '../../services/contactsService';
import { errorMessage } from '../../services/api';
import { Select, fmtDate } from '../../components/ui';
import { Loading } from '../../components/Loading';

export function AdminContacts() {
  const [status, setStatus] = useState('');
  const [list, setList] = useState<any[] | null>(null);
  useEffect(() => { setList(null); adminService.contacts(status).then(setList).catch((e) => toast.error(errorMessage(e))); }, [status]);
  return (
    <div className="grid gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3"><div><span className="eyebrow">Admin</span><h1 className="font-head text-3xl font-semibold">Contactos</h1></div><Select value={status} onChange={(e) => setStatus(e.target.value)} className="max-w-xs"><option value="">Todos</option>{Object.entries(CONTACT_STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></header>
      {!list ? <Loading /> : list.length === 0 ? <p className="card text-sm text-muted">Sin contactos.</p> : (
        <div className="card overflow-x-auto p-0"><table className="table"><thead><tr><th>Empresa</th><th>Junior</th><th>Estado</th><th>Enviado</th><th>Respondido</th><th>Crédito</th></tr></thead><tbody>
          {list.map((c) => <tr key={c.id}>
            <td>{c.company?.name}</td>
            <td>{c.junior ? <Link to={`/admin/juniors/${c.junior.id}`} className="font-semibold hover:text-forest">{c.junior.fullName}</Link> : '—'}</td>
            <td>{CONTACT_STATUS_LABEL[c.status as keyof typeof CONTACT_STATUS_LABEL] || c.status}</td>
            <td className="text-muted">{fmtDate(c.createdAt, true)}</td><td className="text-muted">{fmtDate(c.respondedAt, true)}</td>
            <td>{c.refunded ? 'Devuelto' : 'Consumido'}</td>
          </tr>)}
        </tbody></table></div>
      )}
    </div>
  );
}
