import Link from "next/link";
import {
  Clock,
  BookOpen,
  ArrowRight,
  Lock,
  Signal,
  SignalLow,
  SignalMedium,
} from "lucide-react";
import type { CourseModule } from "@/data/modules";

const difficultyConfig = {
  Beginner: {
    icon: SignalLow,
    color: "text-emerald-400",
    bg: "bg-emerald-400/10",
  },
  Intermediate: {
    icon: SignalMedium,
    color: "text-amber-400",
    bg: "bg-amber-400/10",
  },
  Advanced: { icon: Signal, color: "text-red-400", bg: "bg-red-400/10" },
};

export function ModuleCard({ module }: { module: CourseModule }) {
  const diff = difficultyConfig[module.difficulty];
  const DiffIcon = diff.icon;
  const isAvailable = module.status === "available";

  const content = (
    <div
      className={`
      relative rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-6
      card-hover flex flex-col h-full
      ${!isAvailable ? "opacity-60" : ""}
    `}
    >
      {!isAvailable && (
        <div className="absolute top-4 right-4 flex items-center gap-1.5 text-xs text-[var(--color-text-muted)] bg-[var(--color-border)] rounded-full px-2.5 py-1">
          <Lock className="h-3 w-3" />
          Coming soon
        </div>
      )}

      {/* Tags */}
      <div className="flex flex-wrap gap-1.5 mb-4">
        {module.tags.slice(0, 3).map((tag) => (
          <span
            key={tag}
            className="text-xs px-2 py-0.5 rounded-full bg-[var(--color-accent)]/10 text-[var(--color-accent)]"
          >
            {tag}
          </span>
        ))}
      </div>

      {/* Title */}
      <h3 className="text-xl font-bold mb-1">{module.title}</h3>
      <p className="text-sm text-[var(--color-accent)] mb-3">
        {module.subtitle}
      </p>

      {/* Description */}
      <p className="text-sm text-[var(--color-text-muted)] leading-relaxed mb-5 flex-1">
        {module.description}
      </p>

      {/* Meta */}
      <div className="flex items-center gap-4 text-xs text-[var(--color-text-muted)] mb-4">
        <span className={`flex items-center gap-1 ${diff.color}`}>
          <DiffIcon className="h-3.5 w-3.5" />
          {module.difficulty}
        </span>
        <span className="flex items-center gap-1">
          <Clock className="h-3.5 w-3.5" />
          {module.totalDuration}
        </span>
        <span className="flex items-center gap-1">
          <BookOpen className="h-3.5 w-3.5" />
          {module.lessonsCount} modules
        </span>
      </div>

      {/* CTA */}
      {isAvailable && (
        <div className="flex items-center gap-1 text-sm font-medium text-[var(--color-accent)]">
          Start learning <ArrowRight className="h-4 w-4" />
        </div>
      )}
    </div>
  );

  if (isAvailable) {
    return <Link href={`/modules/${module.slug}`}>{content}</Link>;
  }

  return content;
}
