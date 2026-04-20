export default function LoadingModules() {
  return (
    <div className="py-24 px-6">
      <div className="mx-auto max-w-4xl flex flex-col items-center gap-4 text-[var(--color-text-muted)]">
        <div className="h-8 w-8 rounded-full border-2 border-[var(--color-border)] border-t-[var(--color-accent)] animate-spin" />
        <p className="text-sm">Loading…</p>
      </div>
    </div>
  );
}
