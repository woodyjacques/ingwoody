import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import contactsService from '../../services/contactsService';
import type { TokenContact } from '../../services/contactsService';
import { errorMessage } from '../../services/api';
import { Loading } from '../../components/Loading';
import { Empty, fmtDate, timeLeft } from '../../components/ui';

/** Página que abren los botones del correo "Me interesa / No, gracias". No requiere sesión. */
export function ContactRespond() {
  const { token = '' } = useParams();
  const [params] = useSearchParams();
  const [c, setC] = useState<TokenContact | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ status: string; companyEmail: string | null } | null>(null);

  useEffect(() => { contactsService.byToken(token).then(setC).catch((e) => setError(errorMessage(e))); }, [token]);

  const respond = async (action: 'aceptar' | 'rechazar') => {
    setBusy(true);
    try {
      const r = await contactsService.respond(token, action);
      setResult({ status: r.status, companyEmail: r.companyEmail });
      toast.success(action === 'aceptar' ? 'Compartimos tu correo con la empresa' : 'Listo, avisamos a la empresa');
    } catch (e) { toast.error(errorMessage(e)); setError(errorMessage(e)); } finally { setBusy(false); }
  };

  if (error && !c) return <section className="container py-16"><Empty title="Enlace no válido" text={error} action={<Link to="/" className="btn btn--primary">Ir al inicio</Link>} /></section>;
  if (!c) return <Loading full />;

  const status = result?.status || c.status;
  const pre = params.get('r');

  return (
    <section className="container flex min-h-[60vh] justify-center py-12">
      <div className="card card--pad-lg w-full max-w-xl">
        <span className="eyebrow">Contacto de empresa</span>
        <h1 className="title">{c.company.name} quiere hablar contigo</h1>
        <p className="text-sm text-muted">{c.company.country} · {c.company.size} personas{c.company.website ? <> · <a className="font-bold text-forest" href={c.company.website} target="_blank" rel="noreferrer">sitio web</a></> : null} · enviado el {fmtDate(c.createdAt)}</p>
        <blockquote className="panel mt-5 whitespace-pre-wrap border-l-4 border-l-sand">{c.message}</blockquote>

        {status === 'sent' && !c.expired && (
          <>
            <p className="mt-5 text-ink-2">Hola, {c.juniorName}. Si te interesa, compartiremos tu correo con {c.company.contactName} y recibirás el suyo. Si no, nadie recibe tus datos. Tienes {timeLeft(c.expiresAt)} para responder.</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button className={`btn btn--primary ${pre === 'aceptar' ? 'ring-4 ring-forest/30' : ''}`} onClick={() => respond('aceptar')} disabled={busy}>Me interesa</button>
              <button className={`btn btn--ghost ${pre === 'rechazar' ? 'ring-4 ring-forest/30' : ''}`} onClick={() => respond('rechazar')} disabled={busy}>No, gracias</button>
            </div>
          </>
        )}
        {status === 'sent' && c.expired && <p className="alert alert--warn mt-5">Este contacto se cerró porque pasaron 48 horas sin respuesta.</p>}
        {status === 'accepted' && (
          <div className="alert alert--info mt-5">
            Aceptaste este contacto. Escríbele a <strong>{result?.companyEmail || c.companyEmail || 'la empresa (revisa tu correo)'}</strong>. También recibiste un correo con los datos.
          </div>
        )}
        {status === 'rejected' && <p className="alert alert--info mt-5">Indicaste que no estás disponible. La empresa ya fue avisada.</p>}
        {status === 'no_response' && <p className="alert alert--warn mt-5">Este contacto se cerró sin respuesta.</p>}

        <Link to="/junior/contactos" className="mt-6 block text-sm font-semibold text-muted hover:text-forest">Ver todos mis contactos en el panel</Link>
      </div>
    </section>
  );
}
