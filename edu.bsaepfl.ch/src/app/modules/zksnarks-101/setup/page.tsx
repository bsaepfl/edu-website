import Link from "next/link";
import { ArrowLeft, ArrowRight, Clock, Terminal } from "lucide-react";
import { ZKSNARKS_LABS_CLONE_URL } from "@/data/zksnarks-labs";
import { LessonFigure } from "@/components/lesson-figure";

export default function ZksnarksSetupPage() {
  return (
    <div className="py-10 px-6">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center gap-2 text-sm text-[var(--color-text-muted)] mb-6">
          <Link
            href="/modules/zksnarks-101"
            className="hover:text-[var(--color-text)] transition-colors"
          >
            zkSNARKs 101
          </Link>
          <span>/</span>
          <span className="text-[var(--color-text)]">Setup</span>
        </div>

        <div className="mb-10">
          <p className="text-xs uppercase tracking-[0.15em] text-zinc-500 mb-3">
            Before Module 1
          </p>
          <h1 className="font-display text-3xl sm:text-4xl md:text-5xl tracking-tight mb-3">
            Local setup for hands-on exercises
          </h1>
          <div className="flex items-center gap-1.5 text-sm text-[var(--color-text-muted)]">
            <Clock className="h-4 w-4" />
            About 15 minutes
          </div>
        </div>

        <article className="prose-custom">
          <p>
            The course text lives on this site; the <strong>Rust exercises</strong>{" "}
            (Arkworks, small proofs-of-concept) live in a{" "}
            <strong>separate repository</strong> you clone on your machine. You
            only need the Rust toolchain and Git — dependencies are pulled
            automatically by Cargo when you build.
          </p>

          <h2>1. Install Rust with rustup</h2>
          <p>
            If you already have <code>rustc</code> and <code>cargo</code> in a
            terminal, skip to the next section. Otherwise install the official
            toolchain manager:
          </p>
          <ul>
            <li>
              <strong>macOS / Linux / WSL:</strong> in a terminal, run{" "}
              <code>curl --proto &apos;=https&apos; --tlsv1.2 -sSf https://sh.rustup.rs | sh</code>{" "}
              and follow the prompts, then restart the terminal (or run{" "}
              <code>source &quot;$HOME/.cargo/env&quot;</code>).
            </li>
            <li>
              <strong>Windows:</strong> download and run{" "}
              <a
                href="https://rustup.rs/"
                target="_blank"
                rel="noopener noreferrer"
              >
                rustup-init
              </a>
              , then use the &ldquo;Rust&rdquo; toolchain in PowerShell, CMD, or
              Git Bash.
            </li>
          </ul>
          <p>
            Official overview:{" "}
            <a
              href="https://www.rust-lang.org/tools/install"
              target="_blank"
              rel="noopener noreferrer"
            >
              rust-lang.org/tools/install
            </a>
            .
          </p>

          <h2>2. Check that Cargo works</h2>
          <p>Run:</p>
          <CmdBlock
            lines={["rustc --version", "cargo --version"]}
          />
          <p>
            You should see version lines for both commands. If the shell reports
            &ldquo;command not found&rdquo;, ensure{" "}
            <code>$HOME/.cargo/bin</code> is on your <code>PATH</code> (rustup
            usually configures this).
          </p>

          <h2>3. Clone the companion repository</h2>
          <p>
            Pick a folder for coursework, then clone the labs repo (replace the
            URL if your instructor gives a fork or mirror):
          </p>
          <CmdBlock lines={[`git clone ${ZKSNARKS_LABS_CLONE_URL}`, "cd zksnarks-101-labs"]} />
          <p>
            If the repository is not public yet, use the URL or archive your
            instructor provides instead of the placeholder above.
          </p>

          <h2>4. Fetch dependencies and build</h2>
          <p>
            Rust libraries (including <strong>arkworks </strong> crates) are
            declared in the repo&apos;s <code>Cargo.toml</code>. You do{" "}
            <strong>not</strong> install them system-wide. The first time you
            build, Cargo downloads crates from{" "}
            <a
              href="https://crates.io"
              target="_blank"
              rel="noopener noreferrer"
            >
              crates.io
            </a>{" "}
            and compiles them under <code>target/</code> — expect a few minutes
            and a few hundred MB of disk space.
          </p>
          <CmdBlock lines={["cargo build"]} />
          <p>
            To compile <em>and</em> run the automated checks (if the repo
            provides them):
          </p>
          <CmdBlock lines={["cargo test"]} />
          <p>
            Use <code>cargo run</code> only when the README names a specific
            binary; many course repos use tests or examples as the main workflow.
          </p>

          <h2>6. Editor support</h2>
          <p>
            Install the{" "}
            <a
              href="https://rust-analyzer.github.io/"
              target="_blank"
              rel="noopener noreferrer"
            >
              rust-analyzer
            </a>{" "}
            extension in VS Code, Cursor, or your IDE of choice. It uses the same{" "}
            <code>cargo</code> project as the terminal, so navigation and error
            highlighting match <code>cargo build</code>.
          </p>

          <h2>Troubleshooting</h2>
          <ul>
            <li>
              <strong>SSL / network errors when building:</strong> ensure you
              can reach <code>crates.io</code> (VPN or corporate proxy settings
              sometimes block Cargo).
            </li>
            <li>
              <strong>Very old Rust:</strong> run{" "}
              <code>rustup update</code> so the edition and dependencies in the
              repo match a recent stable toolchain.
            </li>
            <li>
              <strong>Missing system linker (Linux):</strong> install a C
              toolchain (e.g. <code>build-essential</code> on Debian/Ubuntu) —
              rustc needs it to link binaries.
            </li>
          </ul>

          <h2>Reference: full pipeline (Excalidraw)</h2>
          <p>
            Wide canvas export of the end-to-end pipeline for reference while
            you work through the lessons and labs.
          </p>
          <LessonFigure
            src="/zksnarks/excalidraw-zksnarks-output.svg"
            alt="Full Excalidraw zkSNARK pipeline: circuit, trusted setup, prover, verifier"
            caption="Excalidraw export of the full zkSNARK pipeline."
            className="my-6"
          />
        </article>

        <div className="flex items-center justify-between mt-16 pt-8 border-t border-[var(--color-border)]">
          <Link
            href="/modules/zksnarks-101"
            className="flex items-center gap-2 text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Course overview
          </Link>
          <Link
            href="/modules/zksnarks-101/1"
            className="flex items-center gap-2 text-sm font-medium text-[var(--color-accent)] hover:text-[var(--color-accent-hover)] transition-colors"
          >
            Start Module 1: Foundations
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}

function CmdBlock({ lines }: { lines: string[] }) {
  return (
    <div
      className="not-prose my-4 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden"
      role="region"
      aria-label="Terminal commands"
    >
      <div className="flex items-center gap-2 px-3 py-2 border-b border-[var(--color-border)] text-xs text-[var(--color-text-muted)]">
        <Terminal className="h-3.5 w-3.5 shrink-0" />
        Terminal
      </div>
      <pre className="p-4 text-sm font-mono text-[var(--color-text-muted)] overflow-x-auto leading-relaxed">
        {lines.join("\n")}
      </pre>
    </div>
  );
}
