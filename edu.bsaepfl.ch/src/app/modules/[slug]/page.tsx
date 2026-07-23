import { notFound } from "next/navigation";
import Link from "next/link";
import { modules } from "@/data/modules";
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  BookOpen,
  Users,
  CheckCircle2,
  Lock,
  Signal,
  SignalLow,
  SignalMedium,
  Terminal,
} from "lucide-react";

const difficultyConfig = {
  Beginner: { icon: SignalLow, color: "text-zinc-400", label: "Beginner" },
  Intermediate: { icon: SignalMedium, color: "text-zinc-400", label: "Intermediate" },
  Advanced: { icon: Signal, color: "text-zinc-400", label: "Advanced" },
};

export function generateStaticParams() {
  return modules
    .filter((m) => m.status === "available" && !m.externalUrl)
    .map((m) => ({ slug: m.slug }));
}

export default async function ModulePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const mod = modules.find((m) => m.slug === slug);

  if (!mod || mod.status !== "available" || mod.externalUrl) {
    notFound();
  }

  const diff = difficultyConfig[mod.difficulty];
  const DiffIcon = diff.icon;

  return (
    <div className="py-12 px-6">
      <div className="mx-auto max-w-4xl">
        {/* Back */}
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors mb-8"
        >
          <ArrowLeft className="h-4 w-4" />
          All modules
        </Link>

        {/* Header */}
        <div className="mb-10">
          <div className="flex flex-wrap gap-1.5 mb-4">
            {mod.tags.map((tag) => (
              <span
                key={tag}
                className="text-[11px] px-2.5 py-0.5 rounded-full border border-zinc-800 text-zinc-400"
              >
                {tag}
              </span>
            ))}
          </div>

          <h1 className="font-display text-4xl sm:text-5xl md:text-6xl tracking-tight mb-2">
            {mod.title}
          </h1>
          <p className="text-lg text-zinc-400 mb-4">{mod.subtitle}</p>
          <p className="text-[var(--color-text-muted)] leading-relaxed max-w-2xl">
            {mod.description}
          </p>

          {/* Meta row */}
          <div className="flex flex-wrap items-center gap-5 mt-6 text-sm text-[var(--color-text-muted)]">
            <span className={`flex items-center gap-1.5 ${diff.color}`}>
              <DiffIcon className="h-4 w-4" />
              {diff.label}
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="h-4 w-4" />
              {mod.totalDuration}
            </span>
            <span className="flex items-center gap-1.5">
              <BookOpen className="h-4 w-4" />
              {mod.lessonsCount} modules
            </span>
            <span className="flex items-center gap-1.5">
              <Users className="h-4 w-4" />
              {mod.authors.join(", ")}
            </span>
          </div>
        </div>

        {/* Prerequisites */}
        {mod.prerequisites.length > 0 && (
          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-6 mb-8">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--color-text-muted)] mb-3">
              Prerequisites
            </h2>
            <ul className="space-y-2">
              {mod.prerequisites.map((pre) => (
                <li
                  key={pre}
                  className="flex items-center gap-2 text-sm text-[var(--color-text-muted)]"
                >
                  <CheckCircle2 className="h-4 w-4 text-zinc-400 shrink-0" />
                  {pre}
                </li>
              ))}
            </ul>
          </div>
        )}

        {slug === "zksnarks-101" && (
          <Link
            href="/modules/zksnarks-101/setup"
            className="flex items-start gap-4 rounded-xl border border-[var(--color-accent)]/30 bg-[var(--color-accent)]/5 p-5 mb-8 card-hover"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--color-accent)]/15 text-[var(--color-accent)]">
              <Terminal className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-2xl md:text-3xl tracking-tight text-[var(--color-text)] mb-1.5">
                Hands-on: Rust toolchain &amp; exercise repo
              </h2>
              <p className="text-sm text-[var(--color-text-muted)] leading-relaxed mb-2">
                Install rustup and Cargo, clone the companion labs repository,
                and run your first <code className="text-[var(--color-accent)]">cargo build</code>. Do this once before Module 1 if you want to code along.
              </p>
              <span className="inline-flex items-center gap-1 text-sm font-medium text-[var(--color-accent)]">
                Open setup guide
                <ArrowRight className="h-4 w-4" />
              </span>
            </div>
          </Link>
        )}

        {/* Lesson list */}
        <div>
          <h2 className="font-display text-3xl md:text-4xl tracking-tight mb-6">
            Course content
          </h2>

          <div className="space-y-3">
            {mod.lessons.map((lesson, idx) => {
              const isAvailable = lesson.available === true;
              const inner = (
                <div className="flex items-start gap-4">
                  <div
                    className={`flex items-center justify-center h-11 w-11 rounded-full text-lg font-bold shrink-0 mt-1 ${
                      isAvailable
                        ? "bg-[var(--color-accent)]/10 text-[var(--color-accent)]"
                        : "bg-[var(--color-border)] text-[var(--color-text-muted)]"
                    }`}
                  >
                    {isAvailable ? idx + 1 : <Lock className="h-4 w-4" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-4">
                      <h3 className="font-display text-2xl md:text-3xl tracking-tight flex items-center gap-2">
                        {lesson.title}
                        {!isAvailable && (
                          <span className="text-[10px] font-medium uppercase tracking-wider px-2 py-0.5 rounded-full bg-[var(--color-border)] text-[var(--color-text-muted)]">
                            Coming Soon
                          </span>
                        )}
                      </h3>
                      <span className="text-xs text-[var(--color-text-muted)] shrink-0 flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {lesson.duration}
                      </span>
                    </div>
                    <p className="text-sm text-[var(--color-text-muted)] mt-1 leading-relaxed">
                      {lesson.description}
                    </p>
                    {isAvailable && (
                      <div className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[var(--color-accent)]">
                        Start lesson
                        <ArrowRight className="h-3.5 w-3.5" />
                      </div>
                    )}
                  </div>
                </div>
              );

              if (isAvailable) {
                return (
                  <Link
                    key={idx}
                    href={`/modules/${mod.slug}/${idx + 1}`}
                    className="block rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 card-hover"
                  >
                    {inner}
                  </Link>
                );
              }
              return (
                <div
                  key={idx}
                  className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 opacity-60 cursor-not-allowed"
                  aria-disabled="true"
                >
                  {inner}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
