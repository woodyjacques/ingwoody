import { useEffect, useState } from 'react';
import type { ComponentType } from 'react';
import { Link } from 'react-router-dom';
import { Camera, Check, Copy, Download, FileText, ListChecks, PenLine, Share2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Github } from '../../components/BrandIcons';
import toast from 'react-hot-toast';
import juniorService from '../../services/juniorService';
import type { MyProfile, JuniorStats } from '../../services/juniorService';
import { errorMessage } from '../../services/api';
import { Avatar, Level, Score, Stat } from '../../components/ui';
import { Loading } from '../../components/Loading';
import { ReviewBanner } from '../../components/ReviewBanner';

const STEPS: Array<{ key: string; label: string; to: string; icon: ComponentType<{ size?: number }> }> = [
  { key: 'foto', label: 'Sube tu foto', to: '/junior/perfil#foto', icon: Camera },
  { key: 'stack', label: 'Elige tu stack', to: '/junior/perfil#stack', icon: PenLine },
  { key: 'github', label: 'Agrega tu GitHub', to: '/junior/perfil#enlaces', icon: Github },
  { key: 'bio', label: 'Escribe una bio corta', to: '/junior/perfil#stack', icon: PenLine },
  { key: 'cv', label: 'Sube tu CV en PDF', to: '/junior/perfil#cv', icon: FileText },
  { key: 'examen', label: 'Presenta el examen técnico', to: '/junior/examen', icon: ListChecks },
];

export function JuniorHome() {
  const { user } = useAuth();
  const credits = user?.junior?.credits ?? 0;
  const [p, setP] = useState<MyProfile | null>(null);
  const [stats, setStats] = useState<JuniorStats | null>(null);
  const [pdfBusy, setPdfBusy] = useState(false);

  useEffect(() => {
    juniorService.me().then(setP).catch((e) => toast.error(errorMessage(e)));
    juniorService.stats().then(setStats).catch(() => undefined);
  }, []);

  if (!p) return <Loading full />;
  const publicUrl = `${location.origin}/u/${p.slug}`;
  const done = STEPS.filter((s) => !p.missing.includes(s.key)).length;

  const copy = async () => {
    try { await navigator.clipboard.writeText(publicUrl); toast.success('Enlace copiado'); } catch { toast.error('No se pudo copiar. Cópialo manualmente: ' + publicUrl); }
  };
  const share = async () => {
    if (navigator.share) { try { await navigator.share({ title: `${p.fullName} · Talento`, url: publicUrl }); } catch { /* cancelado */ } } else copy();
  };
  const pdf = async () => {
    setPdfBusy(true);
    try {
      const { buildProfilePdf } = await import('../../utils/profilePdf');
      const blob = await buildProfilePdf(p, publicUrl);
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${p.slug}-talento.pdf`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      await copy();
    } catch (e: any) { toast.error(`No se pudo generar el PDF: ${e?.message || e}`); } finally { setPdfBusy(false); }
  };

  return (
    <div className="grid gap-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Avatar src={p.photoUrl} name={p.fullName} />
          <div>
            <p className="eyebrow">Hola</p>
            <h1 className="font-head text-3xl font-semibold">{p.fullName.split(' ')[0]}</h1>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn btn--ghost btn--sm" onClick={copy}><Copy size={16} /> Copiar enlace</button>
          <button className="btn btn--ghost btn--sm" onClick={share}><Share2 size={16} /> Compartir</button>
          <button className="btn btn--primary btn--sm" onClick={pdf} disabled={pdfBusy}><Download size={16} /> {pdfBusy ? 'Generando…' : 'Postularme con mi perfil'}</button>
        </div>
      </header>

      <ReviewBanner review={p.review} kind="junior" />
      {!p.isPublic && <p className="alert alert--warn">Tu perfil está oculto: las empresas no pueden verte. <Link to="/junior/perfil" className="underline">Cambiar</Link></p>}

      <div className="grid gap-4 md:grid-cols-4">
        <div className="card flex items-center gap-4 md:col-span-2">
          <Score score={p.score} size="lg" />
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">Examen técnico</p>
            {p.score !== null ? (<><Level level={p.level} /><p className="mt-1 text-sm text-muted">Puedes repetirlo cada 30 días.</p></>) : (<><p className="font-bold">Aún sin presentar</p><Link to="/junior/examen" className="text-sm font-bold text-forest">Presentar ahora</Link></>)}
          </div>
        </div>
        <Stat label="Vistas de tu perfil" value={stats?.views ?? '—'} hint={stats ? `visto por ${stats.companies} empresa${stats.companies === 1 ? '' : 's'}` : undefined} />
        <Stat label="Contactos" value={stats?.contacts ?? '—'} hint={stats ? `${stats.accepted} aceptado${stats.accepted === 1 ? '' : 's'}` : undefined} />
      </div>
      <div className="alert alert--info flex flex-wrap items-center justify-between gap-2"><span>Tienes <strong>{credits}</strong> crédito{credits === 1 ? '' : 's'}. Cada postulación a una vacante cuesta 1; si la empresa no responde, se te devuelve.</span><div className="flex gap-2"><Link to="/vacantes" className="btn btn--soft btn--sm">Ver vacantes</Link><Link to="/junior/creditos" className="btn btn--primary btn--sm">{credits === 0 ? 'Comprar créditos' : 'Mis créditos'}</Link></div></div>

      <section className="card card--pad-lg">
        <div className="flex items-center justify-between gap-3">
          <div><span className="eyebrow">Tu perfil</span><h2 className="text-2xl">{done === STEPS.length ? '¡Perfil completo!' : `${done} de ${STEPS.length} pasos listos`}</h2></div>
          <div className="h-2 w-32 overflow-hidden rounded-full bg-bg-2"><div className="h-full bg-forest transition-all" style={{ width: `${(done / STEPS.length) * 100}%` }} /></div>
        </div>
        <ul className="mt-5 grid gap-2 sm:grid-cols-2">
          {STEPS.map((s) => {
            const ok = !p.missing.includes(s.key);
            return (
              <li key={s.key}>
                <Link to={s.to} className={`panel flex items-center gap-3 transition hover:border-forest ${ok ? 'opacity-70' : ''}`}>
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${ok ? 'bg-forest text-white' : 'bg-forest-soft text-forest'}`}>{ok ? <Check size={18} /> : <s.icon size={18} />}</span>
                  <span className={`font-semibold ${ok ? 'line-through' : ''}`}>{s.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="card">
        <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">Tu enlace público</p>
        <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_auto]">
          <code className="flex min-w-0 items-center truncate rounded-lg bg-bg-2 px-3 py-2 text-sm">{publicUrl}</code>
          <Link to={`/u/${p.slug}`} className="btn btn--soft">Ver como lo ven las empresas</Link>
        </div>
        <p className="mt-3 text-sm text-muted">"Postularme con mi perfil" descarga un PDF de una página con tus datos, tu puntaje y un código QR a este enlace, y copia el enlace para que lo pegues en cualquier postulación.</p>
      </section>
    </div>
  );
}
