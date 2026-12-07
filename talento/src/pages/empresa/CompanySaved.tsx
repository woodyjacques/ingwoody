import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import companyService from '../../services/companyService';
import type { PublicJunior } from '../../services/publicService';
import { errorMessage } from '../../services/api';
import { Empty } from '../../components/ui';
import { Loading } from '../../components/Loading';
import { JuniorCard } from '../../components/JuniorCard';

export function CompanySaved() {
  const [list, setList] = useState<PublicJunior[] | null>(null);
  useEffect(() => { companyService.saved().then(setList).catch((e) => toast.error(errorMessage(e))); }, []);
  if (!list) return <Loading full />;
  return (
    <div className="grid gap-6">
      <header><span className="eyebrow">Guardados</span><h1 className="font-head text-3xl font-semibold">Candidatos guardados</h1></header>
      {list.length === 0 ? <Empty title="No has guardado candidatos" text="Usa el marcador en cada tarjeta para volver a ellos después." action={<Link to="/empresa/buscar" className="btn btn--primary">Buscar talento</Link>} /> : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{list.map((j) => <JuniorCard key={j.id} j={j} onChange={(u) => { if (!u.saved) setList((l) => l!.filter((x) => x.id !== u.id)); }} />)}</div>
      )}
    </div>
  );
}
