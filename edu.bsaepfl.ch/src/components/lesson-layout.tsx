import Link from "next/link";
import { ArrowLeft, ArrowRight, Clock } from "lucide-react";

interface LessonLayoutProps {
  moduleTitle: string;
  lessonTitle: string;
  lessonIndex: number;
  totalLessons: number;
  duration: string;
  children: React.ReactNode;
  prevHref?: string;
  prevLabel?: string;
  nextHref?: string;
  nextLabel?: string;
}

export function LessonLayout({
  moduleTitle,
  lessonTitle,
  lessonIndex,
  totalLessons,
  duration,
  children,
  prevHref,
  prevLabel,
  nextHref,
  nextLabel,
}: LessonLayoutProps) {
  return (
    <div className="py-10 px-6">
      <div className="mx-auto max-w-3xl">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-[var(--color-text-muted)] mb-6">
          <Link
            href="/modules/zksnarks-101"
            className="hover:text-[var(--color-text)] transition-colors"
          >
            {moduleTitle}
          </Link>
          <span>/</span>
          <span className="text-[var(--color-text)]">
            Module {lessonIndex}
          </span>
        </div>

        {/* Header */}
        <div className="mb-10">
          <p className="text-xs uppercase tracking-[0.15em] text-zinc-500 mb-3">
            Module {lessonIndex} of {totalLessons}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl md:text-5xl tracking-tight mb-3">
            {lessonTitle}
          </h1>
          <div className="flex items-center gap-1.5 text-sm text-[var(--color-text-muted)]">
            <Clock className="h-4 w-4" />
            {duration}
          </div>
        </div>

        {/* Progress */}
        <div className="mb-10">
          <div className="progress-bar h-1.5">
            <div
              className="progress-bar-fill"
              style={{
                width: `${(lessonIndex / totalLessons) * 100}%`,
              }}
            />
          </div>
        </div>

        {/* Content */}
        <article className="prose-custom">{children}</article>

        {/* Navigation */}
        <div className="flex items-center justify-between mt-16 pt-8 border-t border-[var(--color-border)]">
          {prevHref ? (
            <Link
              href={prevHref}
              className="flex items-center gap-2 text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              {prevLabel ?? "Previous module"}
            </Link>
          ) : (
            <div />
          )}
          {nextHref ? (
            <Link
              href={nextHref}
              className="flex items-center gap-2 text-sm font-medium text-[var(--color-accent)] hover:text-[var(--color-accent-hover)] transition-colors"
            >
              {nextLabel ?? "Next module"}
              <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <div />
          )}
        </div>
      </div>
    </div>
  );
}
