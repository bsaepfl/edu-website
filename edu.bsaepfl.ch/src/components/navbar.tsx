import Link from "next/link";
import Image from "next/image";

export function Navbar() {
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b border-[var(--color-border)] bg-[var(--color-primary)]/95 backdrop-blur-sm">
      <div className="mx-auto max-w-6xl flex items-center justify-between px-6 h-16">
        <Link href="/" className="flex items-center gap-2.5 group">
          <Image
            src="/favicon.ico"
            alt="BSA Education logo"
            width={24}
            height={24}
            className="h-6 w-6 rounded-sm"
          />
          <span className="font-bold text-lg tracking-tight">
            <span className="text-[var(--color-text)]">BSA</span>
            <span className="text-[var(--color-text-muted)]"> Education</span>
          </span>
        </Link>

        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors"
          >
            Modules
          </Link>
          <a
            href="https://bsaepfl.ch"
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors"
          >
            BSA Website
          </a>
        </div>
      </div>
    </nav>
  );
}
