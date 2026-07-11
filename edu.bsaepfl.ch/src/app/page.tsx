import { modules } from "@/data/modules";
import { ModuleCard } from "@/components/module-card";
import { HeroMark } from "@/components/hero-mark";

export default function Home() {
  const availableCount = modules.filter(
    (m) => m.status === "available"
  ).length;

  const stats = [
    { value: String(modules.length), label: "Modules" },
    { value: String(availableCount), label: "Available now" },
    { value: "Free", label: "For everyone" },
  ];

  return (
    <>
      {/* Hero */}
      <section className="relative px-6 pt-16 pb-20 md:pt-24 md:pb-28">
        <div className="mx-auto max-w-6xl">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="max-w-2xl">
              <p className="text-[11px] uppercase tracking-[0.2em] text-zinc-500 mb-6">
                Blockchain Student Association at EPFL
              </p>
              <h1 className="font-display text-5xl sm:text-6xl md:text-7xl leading-[1.02] tracking-tight mb-6">
                Learn blockchain
                <br />
                from first principles.
              </h1>
              <p className="text-lg text-zinc-400 leading-relaxed max-w-xl">
                Interactive, hands-on courses built by students, for students.
                From cryptographic foundations to advanced protocol design, with
                runnable code and live demos throughout.
              </p>
            </div>

            {/* Smooth white mark: same cursor parallax as the BSA logo on the main site */}
            <div className="hidden lg:flex justify-center" aria-hidden="true">
              <HeroMark className="h-64 w-64 xl:h-80 xl:w-80" />
            </div>
          </div>

          {/* Stats */}
          <div className="flex flex-wrap gap-x-12 gap-y-4 mt-14">
            {stats.map((s) => (
              <div key={s.label}>
                <p className="font-display text-3xl md:text-4xl text-zinc-50">
                  {s.value}
                </p>
                <p className="text-xs uppercase tracking-[0.15em] text-zinc-500 mt-1">
                  {s.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Module list */}
      <section className="px-6 pb-24">
        <div className="mx-auto max-w-6xl">
          <div className="flex items-baseline justify-between border-t border-zinc-800 pt-10 mb-8">
            <h2 className="font-display text-3xl md:text-4xl tracking-tight">
              All modules
            </h2>
            <p className="text-sm text-zinc-500 hidden sm:block">
              Pick a topic and start learning at your own pace.
            </p>
          </div>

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
