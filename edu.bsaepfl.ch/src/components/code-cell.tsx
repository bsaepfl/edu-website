"use client";

import { useState, useCallback } from "react";
import {
  Play,
  Loader2,
  RotateCcw,
  Terminal,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import Editor from "react-simple-code-editor";
import Prism from "prismjs";
import "prismjs/components/prism-clike";
import "prismjs/components/prism-rust";

interface CodeCellProps {
  /** Initial source code */
  code: string;
  /** Pre-computed output to show if the cell can't run on the playground */
  staticOutput?: string;
  /** If true, the user cannot edit or run — just view */
  readOnly?: boolean;
  /** Label shown above the cell */
  label?: string;
}

function highlight(code: string): string {
  return Prism.highlight(code, Prism.languages.rust, "rust");
}

export function CodeCell({
  code,
  staticOutput,
  readOnly = false,
  label,
}: CodeCellProps) {
  const [source, setSource] = useState(code);
  const [output, setOutput] = useState(staticOutput ?? "");
  const [running, setRunning] = useState(false);
  const [hasRun, setHasRun] = useState(!!staticOutput);
  const [expanded, setExpanded] = useState(false);

  const isPlaygroundCell = !readOnly && !staticOutput;
  const lineCount = source.split("\n").length;

  const run = useCallback(async () => {
    setRunning(true);
    setOutput("");
    try {
      const res = await fetch("/api/run-rust", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: source }),
      });
      const data = await res.json();
      if (data.error) {
        setOutput(`Error: ${data.error}`);
      } else {
        setOutput(
          data.success
            ? data.stdout || "(no output)"
            : data.stderr || "Compilation failed"
        );
      }
    } catch {
      setOutput("Error: could not reach the Rust Playground");
    } finally {
      setRunning(false);
      setHasRun(true);
    }
  }, [source]);

  const reset = useCallback(() => {
    setSource(code);
    setOutput(staticOutput ?? "");
    setHasRun(!!staticOutput);
  }, [code, staticOutput]);

  const editorLocked = readOnly || !!staticOutput;

  return (
    <div className="my-6 rounded-xl border border-[var(--color-border)] bg-[#0d0d0f] overflow-hidden">
      {/* Header */}
      <div
        className={`flex items-center justify-between px-4 py-2 bg-[var(--color-card)] ${
          expanded ? "border-b border-[var(--color-border)]" : ""
        }`}
      >
        <button
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-2 text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors min-w-0"
          aria-expanded={expanded}
        >
          {expanded ? (
            <ChevronDown className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 shrink-0" />
          )}
          <Terminal className="h-3.5 w-3.5 shrink-0" />
          <span>{label ?? "Rust"}</span>
          <span className="text-[10px] text-[var(--color-text-muted)]/70">
            {expanded ? "hide code and output" : `show code (${lineCount} lines)`}
          </span>
          {readOnly && (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--color-border)] text-[var(--color-text-muted)]">
              read-only
            </span>
          )}
          {staticOutput && !readOnly && (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400">
              requires arkworks — output pre-computed
            </span>
          )}
        </button>
        <div className="flex items-center gap-1.5">
          {expanded && !readOnly && source !== code && (
            <button
              onClick={reset}
              className="flex items-center gap-1 text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors px-2 py-1 rounded"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          )}
          {isPlaygroundCell && (
            <button
              onClick={run}
              disabled={running}
              className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-[var(--color-accent)] text-white hover:bg-[var(--color-accent-hover)] transition-colors disabled:opacity-50"
            >
              {running ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
              {running ? "Running…" : "Run"}
            </button>
          )}
        </div>
      </div>

      {/* Editor (hidden when collapsed) */}
      {expanded && (
        <div className="code-cell-editor text-sm">
          <Editor
            value={source}
            onValueChange={(v) => !editorLocked && setSource(v)}
            highlight={highlight}
            padding={16}
            readOnly={editorLocked}
            textareaClassName="code-cell-textarea"
            preClassName="code-cell-pre"
            style={{
              fontFamily:
                "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
              fontSize: "13px",
              lineHeight: "1.6",
              tabSize: 4,
              minHeight: "120px",
            }}
          />
        </div>
      )}

      {/* Output */}
      {expanded && hasRun && output && (
        <div className="border-t border-[var(--color-border)] bg-[#0a0a0c] px-4 py-3">
          <pre className="text-xs text-[var(--color-text-muted)] font-mono whitespace-pre-wrap">
            {output}
          </pre>
        </div>
      )}
    </div>
  );
}
