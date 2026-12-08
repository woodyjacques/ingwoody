import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import authService, { homeFor } from '../../services/authService';
import { errorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Loading } from '../../components/Loading';

export function VerifyEmail() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [error, setError] = useState<string | null>(null);
  const { setSession } = useAuth();
  const navigate = useNavigate();
  // El token se consume en el servidor: solo puede pedirse una vez por carga,
  // aunque React (StrictMode) o el contexto vuelvan a ejecutar el efecto.
  const asked = useRef<string | null>(null);

  useEffect(() => {
    if (!token) { setError('Falta el código de verificación.'); return; }
    if (asked.current === token) return;
    asked.current = token;
    authService.verifyEmail(token)
      .then(({ user }) => { setSession(user); toast.success('¡Correo confirmado! Tu cuenta está activa.'); navigate(homeFor(user.role), { replace: true }); })
      .catch((e) => setError(errorMessage(e)));
  }, [token, navigate, setSession]);

  if (!error) return <Loading full label="Confirmando tu correo…" />;
  return (
    <section className="container flex min-h-[60vh] items-center justify-center py-12">
      <div className="card card--pad-lg w-full max-w-md text-center">
        <h1 className="title">No pudimos confirmar</h1>
        <p className="alert alert--danger">{error}</p>
        <p className="mt-4 text-ink-2">Entra con tu correo y pide un nuevo enlace desde "Reenviar verificación".</p>
        <Link to="/entrar" className="btn btn--primary mt-5">Ir a entrar</Link>
      </div>
    </section>
  );
}
