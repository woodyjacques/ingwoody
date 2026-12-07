import { Link, useRouteError } from 'react-router-dom';

export function ErrorPage() {
  const err = useRouteError() as any;
  return (
    <main className="container flex min-h-dvh flex-col items-center justify-center text-center">
      <p className="eyebrow">Ups</p>
      <h1 className="title">Algo no salió como esperábamos</h1>
      <p className="lead mx-auto">{err?.statusText || err?.message || 'Error inesperado.'}</p>
      <Link to="/" className="btn btn--primary mt-6">Volver al inicio</Link>
    </main>
  );
}
