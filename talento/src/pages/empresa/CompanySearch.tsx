import { useEffect, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import toast from 'react-hot-toast';
import companyService from '../../services/companyService';
import type { SearchResult } from '../../services/companyService';
import type { PublicJunior } from '../../services/publicService';
import { errorMessage } from '../../services/api';
import { Empty, Field, Input, Pagination, Select } from '../../components/ui';
import { Loading } from '../../components/Loading';
import { JuniorCard } from '../../components/JuniorCard';
import { LEVELS, STACK_OPTIONS, stackLabel } from '../../data/stack';
import { CountrySelect } from '../../components/CountrySelect';
import { ReviewBanner } from '../../components/ReviewBanner';
import type { ProfileReview } from '../../services/review';

export function CompanySearch() {
  const [stack, setStack] = useState<string[]>([]);
  const [level, setLevel] = useState('');
  const [country, setCountry] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [countries, setCountries] = useState<string[]>([]);
  const [res, setRes] = useState<SearchResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAll, setShowAll] = useState(false);
  // null = aún no sabemos; la búsqueda solo se habilita cuando la empresa está aprobada.
  const [review, setReview] = useState<ProfileReview | null>(null);

  useEffect(() => { companyService.me().then((c) => setReview(c.review)).catch((e) => toast.error(errorMessage(e))); }, []);
  useEffect(() => { if (review?.status === 'approved') companyService.countries().then(setCountries).catch(() => undefined); }, [review?.status]);
  useEffect(() => {
    if (review?.status !== 'approved') return;
    setLoading(true);
    companyService.search({ stack, level: level || undefined, country: country || undefined, q: q || undefined, page }).then(setRes).catch((e) => toast.error(errorMessage(e))).finally(() => setLoading(false));
  }, [review?.status, stack, level, country, q, page]);

  const toggle = (k: string) => { setPage(1); setStack((s) => (s.includes(k) ? s.filter((x) => x !== k) : [...s, k])); };
  const clear = () => { setStack([]); setLevel(''); setCountry(''); setQ(''); setPage(1); };
  const update = (j: PublicJunior) => setRes((r) => (r ? { ...r, items: r.items.map((x) => (x.id === j.id ? j : x)) } : r));
  const popular = ['javascript', 'typescript', 'react', 'nodejs', 'nestjs', 'python', 'java', 'mysql', 'postgresql', 'react-native', 'flutter', 'php'];

  return (
    <div className="grid gap-6">
      <header><span className="eyebrow"><Search size={14} /> Buscar talento</span><h1 className="font-head text-3xl font-semibold">Juniors evaluados, ordenados por puntaje</h1></header>
      {!review ? <Loading /> : review.status !== 'approved' ? <ReviewBanner review={review} kind="company" /> : (<>
      <section className="card grid gap-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Nivel"><Select value={level} onChange={(e) => { setLevel(e.target.value); setPage(1); }}><option value="">Todos</option>{LEVELS.map((l) => <option key={l.key} value={l.key}>{l.label} · {l.desc}</option>)}</Select></Field>
          <Field label="País"><CountrySelect value={country} options={countries} emptyLabel="Todos" onChange={(c) => { setCountry(c); setPage(1); }} /></Field>
          <Field label="Nombre"><Input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Buscar por nombre" /></Field>
        </div>
        <div>
          <div className="flex items-center justify-between"><p className="field__label flex items-center gap-1.5"><SlidersHorizontal size={14} /> Stack {stack.length > 0 && `(${stack.length})`}</p><button className="text-xs font-bold text-forest" onClick={() => setShowAll((s) => !s)}>{showAll ? 'Ver menos' : 'Ver todas las tecnologías'}</button></div>
          <div className="mt-2 flex flex-wrap gap-1.5">{(showAll ? STACK_OPTIONS : Array.from(new Set([...stack, ...popular]))).map((k) => <button key={k} type="button" className={`chip ${stack.includes(k) ? 'chip--on' : ''}`} onClick={() => toggle(k)} aria-pressed={stack.includes(k)}>{stackLabel(k)}</button>)}</div>
        </div>
        {(stack.length || level || country || q) ? <button className="btn btn--ghost btn--sm w-fit" onClick={clear}><X size={14} /> Limpiar filtros</button> : null}
      </section>
      {loading && !res ? <Loading /> : res && res.items.length === 0 ? (
        <Empty title="Sin resultados con esos filtros" text="Prueba con menos tecnologías o sin filtrar por país. Solo aparecen juniors que ya presentaron el examen." action={<button className="btn btn--ghost" onClick={clear}>Limpiar filtros</button>} />
      ) : res ? (
        <>
          <p className="text-sm font-semibold text-muted">{res.total} candidato{res.total === 1 ? '' : 's'}{loading ? ' · actualizando…' : ''}</p>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{res.items.map((j) => <JuniorCard key={j.id} j={j} onChange={update} />)}</div>
          <Pagination page={res.page} pages={res.pages} onChange={setPage} />
        </>
      ) : null}
      </>)}
    </div>
  );
}
