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
  Beginner: { icon: SignalLow },
  Intermediate: { icon: SignalMedium },
  Advanced: { icon: Signal },
};

export function ModuleCard({ module }: { module: CourseModule }) {
  const diff = difficultyConfig[module.difficulty];
  const DiffIcon = diff.icon;
  const isAvailable = module.status === "available";

  const content = (
    <div
      className={`
      group relative rounded-xl border border-zinc-800 bg-[var(--color-card)] p-6
      card-hover flex flex-col h-full
      ${!isAvailable ? "opacity-60" : "hover:border-zinc-700"}
    `}
    >
      {!isAvailable && (
        <div className="absolute top-4 right-4 flex items-center gap-1.5 text-xs text-zinc-500 border border-zinc-800 rounded-full px-2.5 py-1">
          <Lock className="h-3 w-3" />
          Coming soon
        </div>
      )}

      {/* Tags */}
      <div className="flex flex-wrap gap-1.5 mb-4">
        {module.tags.slice(0, 3).map((tag) => (
          <span
            key={tag}
            className="text-[11px] px-2 py-0.5 rounded-full border border-zinc-800 text-zinc-400"
          >
            {tag}
          </span>
        ))}
      </div>

      {/* Title */}
      <h3 className="font-display text-3xl md:text-4xl tracking-tight mb-1.5">
        {module.title}
      </h3>
      <p className="text-base text-zinc-400 mb-3">{module.subtitle}</p>

      {/* Description */}
      <p className="text-sm text-zinc-500 leading-relaxed mb-5 flex-1">
        {module.description}
      </p>

      {/* Meta */}
      <div className="flex items-center gap-4 text-xs text-zinc-500 mb-4">
        <span className="flex items-center gap-1">
          <DiffIcon className="h-3.5 w-3.5" />
          {module.difficulty}
        </span>
        <span className="flex items-center gap-1">
          <Clock className="h-3.5 w-3.5" />
          {module.totalDuration}
        </span>
        <span className="flex items-center gap-1">
          <BookOpen className="h-3.5 w-3.5" />
          {module.lessonsCount} parts
        </span>
      </div>

      {/* CTA */}
      {isAvailable && (
        <div className="flex items-center gap-1.5 text-sm font-medium text-zinc-200 group-hover:text-white transition-colors">
          Start learning
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </div>
      )}
    </div>
  );

  if (isAvailable) {
    return <Link href={`/modules/${module.slug}`}>{content}</Link>;
  }

  return content;
}
