export function Loading({ full = false, label = 'Cargando…' }: { full?: boolean; label?: string }) {
  return (
    <div className={`flex items-center justify-center gap-3 text-muted font-semibold ${full ? 'min-h-[60vh]' : 'py-10'}`} role="status">
      <span className="spinner" aria-hidden /> {label}
    </div>
  );
}
