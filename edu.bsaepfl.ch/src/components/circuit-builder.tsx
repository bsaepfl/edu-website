"use client";

import { useCallback, useMemo, useState } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  type Node,
  type Edge,
  type Connection,
  type NodeChange,
  type EdgeChange,
  type OnConnect,
  ReactFlowProvider,
  MarkerType,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Plus, RotateCcw } from "lucide-react";

import { BlockMath } from "@/components/latex";
import { nodeTypes } from "@/components/circuit/nodes";
import {
  buildQAP,
  type CircuitEdge,
  type CircuitNode,
  type GateKind,
} from "@/components/circuit/qap";
import {
  polyAdd,
  polyConst,
  polyMul,
  polyScale,
  polySub,
  polyToLatex,
  polyX,
  type Polynomial,
} from "@/components/circuit/polynomial";

/* ---------- initial graph: y = x^3 + x^2 ---------- */

const INITIAL_NODES: Node[] = [
  {
    id: "input",
    type: "input",
    position: { x: 20, y: 150 },
    data: { x: 3 },
  },
  {
    id: "mul1",
    type: "mul",
    position: { x: 220, y: 60 },
    data: {},
  },
  {
    id: "mul2",
    type: "mul",
    position: { x: 420, y: 140 },
    data: {},
  },
  {
    id: "add1",
    type: "add",
    position: { x: 620, y: 110 },
    data: {},
  },
  {
    id: "out",
    type: "output",
    position: { x: 820, y: 110 },
    data: { label: "y" },
  },
];

const INITIAL_EDGES: Edge[] = [
  { id: "e1", source: "input", target: "mul1", targetHandle: "a" },
  { id: "e2", source: "input", target: "mul1", targetHandle: "b" },
  { id: "e3", source: "mul1", target: "mul2", targetHandle: "a" },
  { id: "e4", source: "input", target: "mul2", targetHandle: "b" },
  { id: "e5", source: "mul2", target: "add1", targetHandle: "a" },
  { id: "e6", source: "mul1", target: "add1", targetHandle: "b" },
  { id: "e7", source: "add1", target: "out", targetHandle: "in" },
];

function styleEdges(edges: Edge[]): Edge[] {
  return edges.map((e) => ({
    ...e,
    animated: false,
    markerEnd: { type: MarkerType.ArrowClosed, color: "#64748b" },
    style: { stroke: "#94a3b8", strokeWidth: 1.5 },
  }));
}

function isZeroPolynomial(poly: Polynomial): boolean {
  return poly.every((c) => Math.abs(c) < 1e-12);
}

function buildCircuitFormulaLatex(
  circuitNodes: CircuitNode[],
  circuitEdges: CircuitEdge[],
  outputNodeId: string | null,
  outputLabel: string
): string | null {
  if (!outputNodeId) return null;

  const byId = new Map(circuitNodes.map((n) => [n.id, n]));
  const inputsOf = new Map<string, Map<"a" | "b" | "in", string>>();
  for (const n of circuitNodes) inputsOf.set(n.id, new Map());
  for (const e of circuitEdges) {
    if (byId.has(e.source) && byId.has(e.target)) {
      inputsOf.get(e.target)!.set(e.targetHandle, e.source);
    }
  }

  const polyOf = (id: string, path = new Set<string>()): Polynomial | null => {
    if (path.has(id)) return null;
    const node = byId.get(id);
    if (!node) return null;

    const nextPath = new Set(path);
    nextPath.add(id);
    const input = (h: "a" | "b" | "in") => inputsOf.get(id)?.get(h) ?? null;

    switch (node.kind) {
      case "input":
        return polyX();
      case "const":
        return polyConst(node.value ?? 0);
      case "add": {
        const a = input("a");
        const b = input("b");
        if (!a || !b) return null;
        const left = polyOf(a, nextPath);
        const right = polyOf(b, nextPath);
        if (!left || !right) return null;
        return polyAdd(left, right);
      }
      case "sub": {
        const a = input("a");
        const b = input("b");
        if (!a || !b) return null;
        const left = polyOf(a, nextPath);
        const right = polyOf(b, nextPath);
        if (!left || !right) return null;
        return polySub(left, right);
      }
      case "neg": {
        const src = input("in");
        if (!src) return null;
        const inner = polyOf(src, nextPath);
        if (!inner) return null;
        return polyScale(inner, -1);
      }
      case "mul": {
        const a = input("a");
        const b = input("b");
        if (!a || !b) return null;
        const left = polyOf(a, nextPath);
        const right = polyOf(b, nextPath);
        if (!left || !right) return null;
        return polyMul(left, right);
      }
      case "output": {
        const src = input("in");
        if (!src) return null;
        return polyOf(src, nextPath);
      }
    }
  };

  const rhs = polyOf(outputNodeId);
  if (!rhs) return null;
  return `${outputLabel} = ${polyToLatex(rhs, "x")}`;
}

/* ---------- main component ---------- */

function CircuitBuilderInner() {
  const [x, setX] = useState<number>(3);
  const [nodes, setNodes] = useState<Node[]>(INITIAL_NODES);
  const [edges, setEdges] = useState<Edge[]>(styleEdges(INITIAL_EDGES));
  const [nextId, setNextId] = useState<number>(100);

  /* ---- update Constant node values without resetting the graph ---- */
  const updateConstValue = useCallback(
    (id: string, v: number) => {
      setNodes((ns) =>
        ns.map((n) =>
          n.id === id
            ? { ...n, data: { ...(n.data ?? {}), value: v } }
            : n
        )
      );
    },
    [setNodes]
  );

  /* ---- build the QAP from the current graph ---- */
  const qapInput = useMemo(() => {
    const circuitNodes: CircuitNode[] = nodes.map((n) => ({
      id: n.id,
      kind: (n.type ?? "input") as GateKind,
      value:
        n.type === "const"
          ? ((n.data as { value?: number } | undefined)?.value ?? 0)
          : undefined,
    }));
    const circuitEdges: CircuitEdge[] = edges
      .filter((e) => e.targetHandle === "a" || e.targetHandle === "b" || e.targetHandle === "in")
      .map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        targetHandle: e.targetHandle as "a" | "b" | "in",
      }));
    return { circuitNodes, circuitEdges };
  }, [nodes, edges]);

  const qap = useMemo(
    () => buildQAP(qapInput.circuitNodes, qapInput.circuitEdges, x),
    [qapInput, x]
  );

  const circuitFormulaLatex = useMemo(() => {
    const outputNode =
      nodes.find((n) => n.id === qap.outputNodeId) ??
      nodes.find((n) => n.type === "output");
    const outputLabel =
      ((outputNode?.data as { label?: string } | undefined)?.label ?? "y");
    return buildCircuitFormulaLatex(
      qapInput.circuitNodes,
      qapInput.circuitEdges,
      outputNode?.id ?? qap.outputNodeId,
      outputLabel
    );
  }, [nodes, qap.outputNodeId, qapInput]);

  const nodesForFlow = useMemo(() => {
    // Inject live data (x value, constant setters, gate results, output).
    const qapNodeValue = new Map<string, number>();
    // Recompute node values from circuit spec (cheap, O(N)).
    const byId = new Map(qapInput.circuitNodes.map((n) => [n.id, n]));
    const inputsOf = new Map<string, Map<"a" | "b" | "in", string>>();
    for (const n of qapInput.circuitNodes) inputsOf.set(n.id, new Map());
    for (const e of qapInput.circuitEdges) {
      if (byId.has(e.source) && byId.has(e.target)) {
        inputsOf.get(e.target)!.set(e.targetHandle, e.source);
      }
    }
    // topo sort
    const indeg = new Map<string, number>();
    for (const n of qapInput.circuitNodes)
      indeg.set(n.id, inputsOf.get(n.id)!.size);
    const outgoing = new Map<string, string[]>();
    for (const n of qapInput.circuitNodes) outgoing.set(n.id, []);
    for (const e of qapInput.circuitEdges) {
      if (byId.has(e.source) && byId.has(e.target)) {
        outgoing.get(e.source)!.push(e.target);
      }
    }
    const queue: string[] = [];
    for (const n of qapInput.circuitNodes)
      if ((indeg.get(n.id) ?? 0) === 0) queue.push(n.id);
    const order: string[] = [];
    while (queue.length) {
      const id = queue.shift()!;
      order.push(id);
      for (const t of outgoing.get(id) ?? []) {
        indeg.set(t, (indeg.get(t) ?? 0) - 1);
        if (indeg.get(t) === 0) queue.push(t);
      }
    }
    const getVal = (id: string, h: "a" | "b" | "in"): number => {
      const src = inputsOf.get(id)?.get(h);
      return src ? qapNodeValue.get(src) ?? 0 : 0;
    };
    for (const id of order) {
      const n = byId.get(id)!;
      switch (n.kind) {
        case "input":
          qapNodeValue.set(id, x);
          break;
        case "const":
          qapNodeValue.set(id, n.value ?? 0);
          break;
        case "add":
          qapNodeValue.set(id, getVal(id, "a") + getVal(id, "b"));
          break;
        case "sub":
          qapNodeValue.set(id, getVal(id, "a") - getVal(id, "b"));
          break;
        case "neg":
          qapNodeValue.set(id, -getVal(id, "in"));
          break;
        case "mul":
          qapNodeValue.set(id, getVal(id, "a") * getVal(id, "b"));
          break;
        case "output":
          qapNodeValue.set(id, getVal(id, "in"));
          break;
      }
    }

    return nodes.map((n) => {
      switch (n.type) {
        case "input":
          return { ...n, data: { x } };
        case "const":
          return {
            ...n,
            data: {
              value:
                ((n.data as { value?: number } | undefined)?.value ?? 0),
              onChange: (v: number) => updateConstValue(n.id, v),
            },
          };
        case "output":
          return {
            ...n,
            data: {
              label: ((n.data as { label?: string } | undefined)?.label) ?? "y",
              value: qapNodeValue.get(n.id),
            },
          };
        case "mul":
        case "add":
        case "sub":
        case "neg":
          return { ...n, data: { result: qapNodeValue.get(n.id) } };
        default:
          return n;
      }
    });
  }, [nodes, qapInput, x, updateConstValue]);

  /* ---- React Flow handlers ---- */

  const onNodesChange = useCallback(
    (changes: NodeChange[]) =>
      setNodes((ns) => applyNodeChanges(changes, ns)),
    []
  );
  const onEdgesChange = useCallback(
    (changes: EdgeChange[]) =>
      setEdges((es) => applyEdgeChanges(changes, es)),
    []
  );
  const onConnect: OnConnect = useCallback(
    (conn: Connection) => {
      // Enforce: one incoming edge per (target, targetHandle).
      setEdges((es) => {
        const pruned = es.filter(
          (e) =>
            !(
              e.target === conn.target && e.targetHandle === conn.targetHandle
            )
        );
        return styleEdges(addEdge(conn, pruned));
      });
    },
    []
  );

  /* ---- add / reset ---- */

  const addNode = (kind: GateKind) => {
    const id = `${kind}${nextId}`;
    setNextId((v) => v + 1);
    const base = { id, position: { x: 260 + Math.random() * 160, y: 260 + Math.random() * 80 } };
    if (kind === "const") {
      setNodes((ns) => [...ns, { ...base, type: "const", data: { value: 1 } }]);
    } else if (kind === "output") {
      setNodes((ns) => [...ns, { ...base, type: "output", data: { label: "y" } }]);
    } else if (kind === "input") {
      // Only one input is meaningful; skip if one exists.
      setNodes((ns) =>
        ns.some((n) => n.type === "input")
          ? ns
          : [...ns, { ...base, type: "input", data: { x } }]
      );
    } else {
      setNodes((ns) => [...ns, { ...base, type: kind, data: {} }]);
    }
  };

  const reset = () => {
    setX(3);
    setNodes(INITIAL_NODES);
    setEdges(styleEdges(INITIAL_EDGES));
    setNextId(100);
  };

  /* ---- polynomial display ---- */

  const nMul = qap.mulGateWires.length;
  const hasPolys = nMul > 0 && qap.errors.length === 0;
  const wIsZero = isZeroPolynomial(qap.W_poly);

  return (
    <div className="my-8 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] overflow-hidden not-prose">
      {/* ----- toolbar ----- */}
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

        <PaletteButton label="+ Mul ×"  color="accent"  onClick={() => addNode("mul")} />
        <PaletteButton label="+ Add +"  color="emerald" onClick={() => addNode("add")} />
        <PaletteButton label="+ Sub −"  color="sky"     onClick={() => addNode("sub")} />
        <PaletteButton label="+ Neg −a" color="rose"    onClick={() => addNode("neg")} />
        <PaletteButton label="+ Const" color="amber"    onClick={() => addNode("const")} />
        <PaletteButton label="+ Output" color="emerald" onClick={() => addNode("output")} />
        <button
          onClick={reset}
          className="flex items-center gap-1 text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors px-2 py-1.5 rounded"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
      </div>

      {/* ----- canvas ----- */}
      <div className="h-[440px] bg-[#0d0d0f]">
        <ReactFlow
          nodes={nodesForFlow}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          nodeTypes={nodeTypes}
          fitView
          proOptions={{ hideAttribution: true }}
          defaultEdgeOptions={{
            markerEnd: { type: MarkerType.ArrowClosed, color: "#64748b" },
            style: { stroke: "#94a3b8", strokeWidth: 1.5 },
          }}
          colorMode="dark"
        >
          <Background gap={20} size={1} color="#1e293b" />
          <MiniMap
            pannable
            zoomable
            maskColor="rgba(0,0,0,0.6)"
            nodeColor={() => "#38bdf8"}
          />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>

      {/* ----- QAP polynomials panel ----- */}
      <div className="px-5 py-4 border-t border-[var(--color-border)] bg-[var(--color-card)]">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
            QAP polynomials
            <span className="font-mono normal-case text-[10px] ml-2 text-[var(--color-text-muted)]/70">
              {nMul > 0
                ? `${nMul} mul gate${nMul === 1 ? "" : "s"} · G(τ) degree ${nMul}`
                : "no mul gates yet"}
            </span>
          </h4>
          <span className="text-[10px] text-[var(--color-text-muted)] font-mono">
            witness = ({qap.witnessLabels.join(", ")}) = ({qap.witness
              .map((v) => (Number.isInteger(v) ? v : v.toFixed(2)))
              .join(", ")})
          </span>
        </div>

        <p className="mb-3 text-[11px] leading-relaxed text-[var(--color-text-muted)]">
          Here <span className="font-mono text-[var(--color-text)]">τ</span> is
          the QAP polynomial variable: plugging in{" "}
          <span className="font-mono text-[var(--color-text)]">
            τ = 1, 2, ...
          </span>{" "}
          picks out gate 1, gate 2, and so on. It is different from the circuit
          input <span className="font-mono text-[var(--color-text)]">x</span>.
        </p>

        {circuitFormulaLatex && (
          <div className="mb-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2">
            <div className="text-[10px] uppercase tracking-wider text-[var(--color-text-muted)] mb-1">
              Current circuit
            </div>
            <BlockMath>{circuitFormulaLatex}</BlockMath>
          </div>
        )}

        {qap.errors.length > 0 && (
          <ul className="mb-3 text-xs text-amber-400 list-disc list-inside">
            {qap.errors.map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
        )}

        {hasPolys ? (
          <div className="space-y-2 text-sm">
            <PolyLine name="L" poly={qap.L_poly} />
            <PolyLine name="R" poly={qap.R_poly} />
            <PolyLine name="O" poly={qap.O_poly} />
            <PolyLine name="G" poly={qap.T_poly} />
            <PolyLine name="W" poly={qap.W_poly} highlight />
            <div className="pt-1 text-[10px] text-[var(--color-text-muted)] font-mono">
              {wIsZero ? (
                <>
                  For this particular circuit and witness,{" "}
                  <span className="text-[var(--color-text)]">W(τ)</span>{" "}
                  simplifies to the zero polynomial. In general it only needs to
                  vanish on {"{"}
                  {Array.from({ length: nMul }, (_, i) => i + 1).join(", ")}
                  {"}"}, equivalently to be divisible by the target polynomial{" "}
                  <span className="text-[var(--color-text)]">G(τ)</span>.
                </>
              ) : (
                <>
                  W(τ) = L(τ)·R(τ) − O(τ) · vanishes on {"{"}
                  {Array.from({ length: nMul }, (_, i) => i + 1).join(", ")}
                  {"}"} ⇔ the witness satisfies every gate constraint.
                </>
              )}
            </div>
            {qap.outputNodeId && qap.outputValue !== null && (
              <div className="pt-2 text-xs text-[var(--color-text-muted)] font-mono">
                public output{" "}
                <span className="text-emerald-400">
                  y = {formatNumber(qap.outputValue)}
                </span>
              </div>
            )}
          </div>
        ) : (
          <p className="text-xs text-[var(--color-text-muted)]">
            Add at least one multiplication gate and wire up its inputs to see
            the L, R, O, W polynomials.
          </p>
        )}
      </div>
    </div>
  );
}

function formatNumber(v: number): string {
  if (Number.isInteger(v)) return String(v);
  return v.toFixed(3);
}

function PolyLine({
  name,
  poly,
  highlight,
}: {
  name: string;
  poly: number[];
  highlight?: boolean;
}) {
  const latex = `${name}(\\tau) = ${polyToLatex(poly)}`;
  return (
    <div
      className={
        highlight
          ? "rounded bg-[var(--color-accent)]/5 px-3 py-1.5 border border-[var(--color-accent)]/30"
          : "px-3 py-1"
      }
    >
      <BlockMath>{latex}</BlockMath>
    </div>
  );
}

function PaletteButton({
  label,
  color,
  onClick,
}: {
  label: string;
  color: "accent" | "emerald" | "sky" | "rose" | "amber";
  onClick: () => void;
}) {
  const colors: Record<string, string> = {
    accent: "bg-[var(--color-accent)]/10 text-[var(--color-accent)] hover:bg-[var(--color-accent)]/20",
    emerald: "bg-emerald-400/10 text-emerald-400 hover:bg-emerald-400/20",
    sky: "bg-sky-400/10 text-sky-400 hover:bg-sky-400/20",
    rose: "bg-rose-400/10 text-rose-400 hover:bg-rose-400/20",
    amber: "bg-amber-400/10 text-amber-400 hover:bg-amber-400/20",
  };
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1 text-xs font-medium px-3 py-1.5 rounded-lg transition-colors ${colors[color]}`}
    >
      <Plus className="h-3.5 w-3.5" />
      {label.replace(/^\+\s*/, "")}
    </button>
  );
}

export function CircuitBuilder() {
  return (
    <ReactFlowProvider>
      <CircuitBuilderInner />
    </ReactFlowProvider>
  );
}
