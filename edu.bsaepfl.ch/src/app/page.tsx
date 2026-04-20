import { modules } from "@/data/modules";
import { ModuleCard } from "@/components/module-card";
import { GraduationCap, Users, BookOpen } from "lucide-react";

export default function Home() {
  const availableCount = modules.filter(
    (m) => m.status === "available"
  ).length;

  return (
    <>
      {/* Hero */}
      <section
        className="relative py-24 px-6"
        style={{ background: "var(--gradient-hero)" }}
      >
        <div className="mx-auto max-w-6xl">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 mb-6">
              <span className="text-xs font-medium px-3 py-1 rounded-full bg-[var(--color-accent)]/10 text-[var(--color-accent)] border border-[var(--color-accent)]/20">
                By the Blockchain Student Association at EPFL
              </span>
            </div>
            <h1 className="text-5xl sm:text-6xl font-bold tracking-tight leading-[1.1] mb-4">
              Learn blockchain,
              <br />
              <span className="gradient-text">from first principles.</span>
            </h1>
            <p className="text-lg text-[var(--color-text-muted)] leading-relaxed max-w-lg">
              Interactive, hands-on educational modules built by students for
              students. From cryptographic foundations to advanced protocol
              design.
            </p>
          </div>

          {/* Stats */}
          <div className="flex gap-8 mt-12">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-[var(--color-accent)]/10 flex items-center justify-center">
                <BookOpen className="h-5 w-5 text-[var(--color-accent)]" />
              </div>
              <div>
                <p className="text-2xl font-bold">{modules.length}</p>
                <p className="text-xs text-[var(--color-text-muted)]">
                  Modules
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                <GraduationCap className="h-5 w-5 text-emerald-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{availableCount}</p>
                <p className="text-xs text-[var(--color-text-muted)]">
                  Available now
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-amber-500/10 flex items-center justify-center">
                <Users className="h-5 w-5 text-amber-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">Open</p>
                <p className="text-xs text-[var(--color-text-muted)]">
                  Free for everyone
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Module list */}
      <section className="py-16 px-6">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-2xl font-bold mb-2">All Modules</h2>
          <p className="text-[var(--color-text-muted)] mb-8">
            Pick a topic and start learning at your own pace.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {modules.map((mod) => (
              <ModuleCard key={mod.slug} module={mod} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
