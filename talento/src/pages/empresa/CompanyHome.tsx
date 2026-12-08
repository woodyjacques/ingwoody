import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Coins, Building2 } from 'lucide-react';
import toast from 'react-hot-toast';
import companyService from '../../services/companyService';
import type { MyCompany } from '../../services/companyService';
import contactsService from '../../services/contactsService';
import type { CompanyContact } from '../../services/contactsService';
import { errorMessage } from '../../services/api';
import { Stat, fmtDate } from '../../components/ui';
import { Loading } from '../../components/Loading';
import { ReviewBanner } from '../../components/ReviewBanner';
import { CONTACT_STATUS_LABEL } from '../../services/contactsService';

export function CompanyHome() {
  const [c, setC] = useState<MyCompany | null>(null);
  const [recent, setRecent] = useState<CompanyContact[]>([]);
  useEffect(() => {
    companyService.me().then(setC).catch((e) => toast.error(errorMessage(e)));
    contactsService.forCompany().then((l) => setRecent(l.slice(0, 5))).catch(() => undefined);
  }, []);
  if (!c) return <Loading full />;
  return (
    <div className="grid gap-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div><span className="eyebrow">Panel</span><h1 className="font-head text-3xl font-semibold">{c.name}</h1></div>
        <div className="flex gap-2"><Link to="/empresa/buscar" className="btn btn--primary btn--sm"><Search size={16} /> Buscar talento</Link><Link to="/empresa/creditos" className="btn btn--ghost btn--sm"><Coins size={16} /> Comprar créditos</Link></div>
      </header>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Créditos disponibles" value={c.credits} hint="1 crédito = 1 contacto" />
        <Stat label="Contactos enviados" value={c.stats.contacts} hint={`${c.stats.pending} esperando respuesta`} />
        <Stat label="Aceptados" value={c.stats.accepted} hint={c.stats.contacts ? `${Math.round((c.stats.accepted / c.stats.contacts) * 100)}% de aceptación` : undefined} />
        <Stat label="Guardados" value={c.stats.saved} />
      </div>
      <ReviewBanner review={c.review} kind="company" />
      {(!c.logoUrl || !c.about) && <div className="alert alert--info flex flex-wrap items-center justify-between gap-2"><span>Completa el perfil de tu empresa con logo y una descripción: los juniors lo ven cuando los contactas.</span><Link to="/empresa/perfil" className="btn btn--soft btn--sm"><Building2 size={16} /> Completar perfil</Link></div>}
      {c.credits === 0 && <div className="alert alert--warn flex flex-wrap items-center justify-between gap-2"><span>No tienes créditos. Puedes buscar y guardar candidatos, pero para contactarlos necesitas al menos 1.</span><Link to="/empresa/creditos" className="btn btn--primary btn--sm">Ver paquetes</Link></div>}
      <section className="card card--pad-lg">
        <div className="flex items-center justify-between"><h2 className="text-xl">Últimos contactos</h2><Link to="/empresa/contactos" className="text-sm font-bold text-forest">Ver todos</Link></div>
        {recent.length === 0 ? <p className="mt-3 text-sm text-muted">Aún no has contactado a nadie. <Link to="/empresa/buscar" className="font-bold text-forest">Empieza buscando</Link>.</p> : (
          <table className="table mt-3"><thead><tr><th>Candidato</th><th>Estado</th><th>Fecha</th></tr></thead><tbody>
            {recent.map((k) => <tr key={k.id}><td>{k.junior ? <Link to={`/u/${k.junior.slug}`} className="font-semibold hover:text-forest">{k.junior.fullName}</Link> : '—'}</td><td>{CONTACT_STATUS_LABEL[k.status]}</td><td className="text-muted">{fmtDate(k.createdAt)}</td></tr>)}
          </tbody></table>
        )}
      </section>
    </div>
  );
}
