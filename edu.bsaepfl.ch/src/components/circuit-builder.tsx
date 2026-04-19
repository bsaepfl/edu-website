"use client";

import { useMemo, useState } from "react";
import { Plus, X, RotateCcw, ArrowRight } from "lucide-react";

type Op = "mul" | "add";

interface Gate {
  id: string;
  op: Op;
  left: number; // 1-based wire index
  right: number; // 1-based wire index
}

interface Wire {
  index: number; // 1-based
  value: number;
  source: string; // "input x" or "C_a × C_b" etc.
}

/**
 * Defaults model y = x^3 + x^2, matching the example in the lesson.
 */
const DEFAULT_GATES: Gate[] = [
  { id: "g1", op: "mul", left: 1, right: 1 }, // C2 = x*x
  { id: "g2", op: "mul", left: 2, right: 1 }, // C3 = C2*x
  { id: "g3", op: "mul", left: 1, right: 1 }, // C4 = x*x
  { id: "g4", op: "add", left: 3, right: 4 }, // C5 = C3 + C4
];

function opSymbol(op: Op) {
  return op === "mul" ? "×" : "+";
}

function sourceLabel(g: Gate): string {
  return `C${g.left} ${opSymbol(g.op)} C${g.right}`;
}

export function CircuitBuilder() {
  const [x, setX] = useState<number>(3);
  const [gates, setGates] = useState<Gate[]>(DEFAULT_GATES);

  const wires: Wire[] = useMemo(() => {
    const values: number[] = [x];
    const sources: string[] = ["input x"];
    for (const g of gates) {
      const l = values[g.left - 1];
      const r = values[g.right - 1];
      const v = g.op === "mul" ? l * r : l + r;
      values.push(v);
      sources.push(sourceLabel(g));
    }
    return values.map((value, i) => ({
      index: i + 1,
      value,
      source: sources[i],
    }));
  }, [x, gates]);

  const addGate = (op: Op) => {
    setGates((gs) => [
      ...gs,
      { id: `g${Date.now()}`, op, left: 1, right: 1 },
    ]);
  };

  const removeLast = () => {
    setGates((gs) => gs.slice(0, -1));
  };

  const updateGate = (id: string, patch: Partial<Gate>) => {
    setGates((gs) => gs.map((g) => (g.id === id ? { ...g, ...patch } : g)));
  };

  const reset = () => {
    setX(3);
    setGates(DEFAULT_GATES);
  };

  const output = wires[wires.length - 1];
  const mulCount = gates.filter((g) => g.op === "mul").length;
  const addCount = gates.filter((g) => g.op === "add").length;

  return (
    <div className="my-8 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] overflow-hidden not-prose">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3 px-5 py-3 border-b border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="flex items-center gap-2">
          <label className="text-xs text-[var(--color-text-muted)] uppercase tracking-wider">
            Input&nbsp;x
          </label>
          <input
            type="number"
            value={x}
            onChange={(e) => setX(Number(e.target.value) || 0)}
            className="w-20 px-2 py-1 text-sm bg-[var(--color-primary)] border border-[var(--color-border)] rounded text-[var(--color-text)] font-mono focus:outline-none focus:border-[var(--color-accent)]"
          />
        </div>

        <div className="flex-1" />

        <button
          onClick={() => addGate("mul")}
          className="flex items-center gap-1 text-xs font-medium px-3 py-1.5 rounded-lg bg-[var(--color-accent)]/10 text-[var(--color-accent)] hover:bg-[var(--color-accent)]/20 transition-colors"
        >
          <Plus className="h-3.5 w-3.5" />
          Mul gate ×
        </button>
        <button
          onClick={() => addGate("add")}
          className="flex items-center gap-1 text-xs font-medium px-3 py-1.5 rounded-lg bg-emerald-400/10 text-emerald-400 hover:bg-emerald-400/20 transition-colors"
        >
          <Plus className="h-3.5 w-3.5" />
          Add gate +
        </button>
        <button
          onClick={removeLast}
          disabled={gates.length === 0}
          className="flex items-center gap-1 text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors px-2 py-1.5 rounded disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <X className="h-3.5 w-3.5" />
          Remove last
        </button>
        <button
          onClick={reset}
          className="flex items-center gap-1 text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors px-2 py-1.5 rounded"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
      </div>

      {/* Circuit diagram */}
      <div className="px-5 py-5 bg-[#0d0d0f]">
        {/* Input wire */}
        <div className="flex items-center gap-2 mb-4">
          <span className="text-[10px] text-[var(--color-text-muted)] uppercase tracking-wider">
            Input
          </span>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[var(--color-accent)]/15 border border-[var(--color-accent)]/40">
            <span className="text-xs font-mono text-[var(--color-accent)]">
              C<sub>1</sub>
            </span>
            <span className="text-xs text-[var(--color-text-muted)]">= x =</span>
            <span className="text-sm font-mono text-[var(--color-text)]">
              {x}
            </span>
          </div>
        </div>

        {/* Gates */}
        {gates.length === 0 ? (
          <div className="text-center py-6 text-xs text-[var(--color-text-muted)]">
            No gates yet. Add a Mul or Add gate to start building your circuit.
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {gates.map((g, i) => {
              const outIdx = i + 2; // C1 = x, so gate i produces C_{i+2}
              const maxWire = i + 1; // wires available as inputs = C1..C_{i+1}
              const wireValue = wires[outIdx - 1]?.value;
              const isMul = g.op === "mul";
              const tone = isMul
                ? "text-[var(--color-accent)] border-[var(--color-accent)]/40 bg-[var(--color-accent)]/5"
                : "text-emerald-400 border-emerald-400/40 bg-emerald-400/5";

              return (
                <div
                  key={g.id}
                  className={`flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2 ${tone}`}
                >
                  <span className="text-[10px] uppercase tracking-wider opacity-70">
                    Gate {i + 1}
                  </span>

                  <WireSelect
                    value={g.left}
                    max={maxWire}
                    onChange={(v) => updateGate(g.id, { left: v })}
                  />

                  <OpToggle
                    op={g.op}
                    onChange={(op) => updateGate(g.id, { op })}
                  />

                  <WireSelect
                    value={g.right}
                    max={maxWire}
                    onChange={(v) => updateGate(g.id, { right: v })}
                  />

                  <ArrowRight className="h-3.5 w-3.5 opacity-60" />

                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[var(--color-card)] border border-[var(--color-border)]">
                    <span className="text-xs font-mono">
                      C<sub>{outIdx}</sub>
                    </span>
                    <span className="text-[var(--color-text-muted)] text-xs">=</span>
                    <span className="text-sm font-mono text-[var(--color-text)]">
                      {wireValue}
                    </span>
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Output */}
        {gates.length > 0 && output && (
          <div className="flex items-center gap-2 mt-4">
            <span className="text-[10px] text-[var(--color-text-muted)] uppercase tracking-wider">
              Output
            </span>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/40">
              <span className="text-xs font-mono text-emerald-400">
                y = C<sub>{output.index}</sub>
              </span>
              <span className="text-xs text-[var(--color-text-muted)]">=</span>
              <span className="text-sm font-mono text-[var(--color-text)]">
                {output.value}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Wire table */}
      <div className="px-5 py-4 border-t border-[var(--color-border)] bg-[var(--color-card)]">
        <div className="flex items-center justify-between mb-2">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
            Witness&nbsp;
            <span className="font-mono normal-case text-[10px]">
              (C<sub>1</sub>, …, C<sub>{wires.length}</sub>)
            </span>
          </h4>
          <span className="text-[10px] text-[var(--color-text-muted)]">
            {mulCount} mul · {addCount} add · {wires.length} wires
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-[var(--color-text-muted)] border-b border-[var(--color-border)]">
                <th className="py-1.5 pr-4 font-medium">Wire</th>
                <th className="py-1.5 pr-4 font-medium">Source</th>
                <th className="py-1.5 font-medium">Value</th>
              </tr>
            </thead>
            <tbody className="font-mono text-xs">
              {wires.map((w) => (
                <tr
                  key={w.index}
                  className="border-b border-[var(--color-border)]/50 last:border-0"
                >
                  <td className="py-1.5 pr-4 text-[var(--color-accent)]">
                    C<sub>{w.index}</sub>
                  </td>
                  <td className="py-1.5 pr-4 text-[var(--color-text-muted)]">
                    {w.source}
                  </td>
                  <td className="py-1.5 text-[var(--color-text)]">{w.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function WireSelect({
  value,
  max,
  onChange,
}: {
  value: number;
  max: number;
  onChange: (v: number) => void;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="text-xs font-mono px-2 py-1 rounded bg-[var(--color-card)] border border-[var(--color-border)] text-[var(--color-text)] focus:outline-none focus:border-current cursor-pointer"
    >
      {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
        <option key={n} value={n}>
          C{n}
        </option>
      ))}
    </select>
  );
}

function OpToggle({
  op,
  onChange,
}: {
  op: Op;
  onChange: (op: Op) => void;
}) {
  return (
    <button
      onClick={() => onChange(op === "mul" ? "add" : "mul")}
      className="text-sm font-mono font-bold px-2 py-1 rounded bg-[var(--color-card)] border border-[var(--color-border)] hover:border-current transition-colors"
      title="Click to toggle operator"
    >
      {opSymbol(op)}
    </button>
  );
}
