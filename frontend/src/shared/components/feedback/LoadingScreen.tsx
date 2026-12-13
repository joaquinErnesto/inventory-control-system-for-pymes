export function LoadingScreen() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-dvh items-center justify-center bg-paper"
    >
      <span className="font-mono text-xs uppercase tracking-wider text-muted">Cargando…</span>
    </div>
  )
}
