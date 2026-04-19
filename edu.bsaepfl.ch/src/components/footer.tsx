export function Footer() {
  return (
    <footer className="border-t border-[var(--color-border)] bg-[var(--color-primary)]">
      <div className="mx-auto max-w-6xl px-6 py-10 flex flex-col sm:flex-row items-center justify-between gap-4">
        <p className="text-sm text-[var(--color-text-muted)]">
          &copy; {new Date().getFullYear()} Blockchain Student Association at
          EPFL
        </p>
        <div className="flex items-center gap-5">
          <a
            href="https://bsaepfl.ch"
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors"
          >
            bsaepfl.ch
          </a>
          <a
            href="https://github.com/bsaepfl"
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors"
          >
            GitHub
          </a>
          <a
            href="https://x.com/babormusic_epfl"
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors"
          >
            X
          </a>
        </div>
      </div>
    </footer>
  );
}
