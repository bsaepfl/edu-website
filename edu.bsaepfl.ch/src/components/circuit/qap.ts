/**
 * Circuit → QAP compiler for the interactive builder.
 *
 * Vocabulary:
 *  - Primary wires w[0..W-1] back the R1CS witness vector.
 *      w[0] = 1  (constant wire)
 *      w[1] = x  (circuit input)
 *      w[2], w[3], … = outputs of multiplication gates, in topological order.
 *  - Every other node (Const, Add, Sub, Neg) is a *linear combination* of
 *    primary wires — these are free in a QAP, they only change the
 *    coefficients of neighboring multiplication gates.
 */

import {
  lagrangeInterpolate,
  polyAdd,
  polyMul,
  polyScale,
  polySub,
  polyZero,
  type Polynomial,
} from "./polynomial";

export type GateKind =
  | "input" // produces wire x
  | "const" // scalar constant
  | "add"
  | "sub"
  | "neg"
  | "mul"
  | "output";

export interface CircuitNode {
  id: string;
  kind: GateKind;
  /** For const nodes, the scalar value. */
  value?: number;
}

export interface CircuitEdge {
  id: string;
  source: string;
  target: string;
  /** Which input of the target gate this edge feeds: "a", "b", or "in". */
  targetHandle: "a" | "b" | "in";
}

export interface QAPResult {
  /** Numeric wire values in primary-wire order. */
  witness: number[];
  /** Label for each primary wire (e.g. "1", "x", "C3"). */
  witnessLabels: string[];
  /** Which primary-wire indices come from each mul gate, in gate order. */
  mulGateWires: number[];
  /** Which node id the public output is tied to. */
  outputNodeId: string | null;
  /** Public output value (the witness entry the Output node selects). */
  outputValue: number | null;

  /** Per-gate R1CS rows over primary wires. */
  L_rows: number[][];
  R_rows: number[][];
  O_rows: number[][];

  /** Lagrange-interpolated polynomials (over τ). */
  L_poly: Polynomial;
  R_poly: Polynomial;
  O_poly: Polynomial;
  /** W(τ) = L(τ)·R(τ) − O(τ). */
  W_poly: Polynomial;
  /** T(τ) = ∏ (τ − k) for k = 1..n_mul. */
  T_poly: Polynomial;

  /** Any evaluation errors (cycle, dangling input, etc.). */
  errors: string[];
}

/** Empty linear-combination vector of given width. */
function zeros(n: number): number[] {
  return new Array<number>(n).fill(0);
}

function add(a: number[], b: number[]): number[] {
  const n = Math.max(a.length, b.length);
  const out = zeros(n);
  for (let i = 0; i < n; i++) out[i] = (a[i] ?? 0) + (b[i] ?? 0);
  return out;
}

function sub(a: number[], b: number[]): number[] {
  const n = Math.max(a.length, b.length);
  const out = zeros(n);
  for (let i = 0; i < n; i++) out[i] = (a[i] ?? 0) - (b[i] ?? 0);
  return out;
}

function neg(a: number[]): number[] {
  return a.map((c) => -c);
}

function topoSort(
  nodes: CircuitNode[],
  edges: CircuitEdge[]
): { order: string[]; ok: boolean } {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const incoming = new Map<string, CircuitEdge[]>();
  const outgoing = new Map<string, CircuitEdge[]>();
  for (const n of nodes) {
    incoming.set(n.id, []);
    outgoing.set(n.id, []);
  }
  for (const e of edges) {
    if (byId.has(e.source) && byId.has(e.target)) {
      incoming.get(e.target)!.push(e);
      outgoing.get(e.source)!.push(e);
    }
  }

  const indeg = new Map<string, number>();
  for (const n of nodes) indeg.set(n.id, incoming.get(n.id)!.length);

  const order: string[] = [];
  const queue: string[] = [];
  for (const n of nodes) if ((indeg.get(n.id) ?? 0) === 0) queue.push(n.id);

  while (queue.length > 0) {
    const id = queue.shift()!;
    order.push(id);
    for (const e of outgoing.get(id) ?? []) {
      indeg.set(e.target, (indeg.get(e.target) ?? 0) - 1);
      if (indeg.get(e.target) === 0) queue.push(e.target);
    }
  }

  return { order, ok: order.length === nodes.length };
}

/**
 * Main pipeline. Returns a fully-populated QAPResult (possibly with errors
 * when the graph is incomplete — the UI should gracefully degrade).
 */
export function buildQAP(
  nodes: CircuitNode[],
  edges: CircuitEdge[],
  xValue: number
): QAPResult {
  const errors: string[] = [];

  const byId = new Map(nodes.map((n) => [n.id, n]));
  const { order, ok } = topoSort(nodes, edges);
  if (!ok) errors.push("Circuit has a cycle — wires cannot feed back.");

  // Map targetHandle → source node id, per target node.
  const inputsOf = new Map<string, Map<"a" | "b" | "in", string>>();
  for (const n of nodes) inputsOf.set(n.id, new Map());
  for (const e of edges) {
    if (byId.has(e.source) && byId.has(e.target)) {
      inputsOf.get(e.target)!.set(e.targetHandle, e.source);
    }
  }

  // Pass 1: find all multiplication gates in topo order, allocate a primary
  // wire per mul gate output. Witness layout is therefore known up front.
  const mulNodeIds = order.filter((id) => byId.get(id)?.kind === "mul");
  const W = 2 + mulNodeIds.length; // const-1, x, then each mul output
  const witnessLabels: string[] = ["1", "x"];
  const mulGateWires: number[] = [];
  const mulWireIndex = new Map<string, number>(); // mul node id → wire index
  for (let k = 0; k < mulNodeIds.length; k++) {
    const wireIdx = 2 + k;
    mulGateWires.push(wireIdx);
    mulWireIndex.set(mulNodeIds[k], wireIdx);
    witnessLabels.push(`C${wireIdx}`);
  }

  // Pass 2: compute per-node LC (linear combination of primary wires) and
  // per-node numeric value.
  const lc = new Map<string, number[]>();
  const value = new Map<string, number>();

  for (const id of order) {
    const n = byId.get(id)!;
    const inputs = inputsOf.get(id)!;
    const getLc = (h: "a" | "b" | "in"): number[] => {
      const src = inputs.get(h);
      if (!src) {
        errors.push(`Node ${n.id} is missing input "${h}"`);
        return zeros(W);
      }
      return lc.get(src) ?? zeros(W);
    };
    const getVal = (h: "a" | "b" | "in"): number => {
      const src = inputs.get(h);
      if (!src) return 0;
      return value.get(src) ?? 0;
    };

    switch (n.kind) {
      case "input": {
        const v = zeros(W);
        v[1] = 1;
        lc.set(id, v);
        value.set(id, xValue);
        break;
      }
      case "const": {
        const v = zeros(W);
        v[0] = n.value ?? 0;
        lc.set(id, v);
        value.set(id, n.value ?? 0);
        break;
      }
      case "add": {
        lc.set(id, add(getLc("a"), getLc("b")));
        value.set(id, getVal("a") + getVal("b"));
        break;
      }
      case "sub": {
        lc.set(id, sub(getLc("a"), getLc("b")));
        value.set(id, getVal("a") - getVal("b"));
        break;
      }
      case "neg": {
        lc.set(id, neg(getLc("in")));
        value.set(id, -getVal("in"));
        break;
      }
      case "mul": {
        // Mul's LC is a fresh primary wire.
        const idx = mulWireIndex.get(id)!;
        const v = zeros(W);
        v[idx] = 1;
        lc.set(id, v);
        value.set(id, getVal("a") * getVal("b"));
        break;
      }
      case "output": {
        lc.set(id, getLc("in"));
        value.set(id, getVal("in"));
        break;
      }
    }
  }

  // Numerical witness vector.
  const witness = zeros(W);
  witness[0] = 1;
  witness[1] = xValue;
  for (let k = 0; k < mulNodeIds.length; k++) {
    const id = mulNodeIds[k];
    witness[2 + k] = value.get(id) ?? 0;
  }

  // Pass 3: R1CS rows. For each mul gate k with inputs a, b:
  //   L_row_k = LC of its "a" input
  //   R_row_k = LC of its "b" input
  //   O_row_k = unit vector on the gate's output wire
  const L_rows: number[][] = [];
  const R_rows: number[][] = [];
  const O_rows: number[][] = [];
  for (let k = 0; k < mulNodeIds.length; k++) {
    const id = mulNodeIds[k];
    const inputs = inputsOf.get(id)!;
    const aSrc = inputs.get("a");
    const bSrc = inputs.get("b");
    L_rows.push(aSrc ? [...(lc.get(aSrc) ?? zeros(W))] : zeros(W));
    R_rows.push(bSrc ? [...(lc.get(bSrc) ?? zeros(W))] : zeros(W));
    const o = zeros(W);
    o[2 + k] = 1;
    O_rows.push(o);
  }

  // Pass 4: Lagrange-interpolate per-wire selector polynomials over k = 1..n_mul.
  const nMul = mulNodeIds.length;
  let L_poly: Polynomial = polyZero();
  let R_poly: Polynomial = polyZero();
  let O_poly: Polynomial = polyZero();

  if (nMul > 0) {
    const gateXs = Array.from({ length: nMul }, (_, i) => i + 1);
    for (let i = 0; i < W; i++) {
      const ly = L_rows.map((row) => row[i] ?? 0);
      const ry = R_rows.map((row) => row[i] ?? 0);
      const oy = O_rows.map((row) => row[i] ?? 0);
      const L_i = lagrangeInterpolate(gateXs, ly);
      const R_i = lagrangeInterpolate(gateXs, ry);
      const O_i = lagrangeInterpolate(gateXs, oy);
      const w = witness[i];
      L_poly = polyAdd(L_poly, polyScale(L_i, w));
      R_poly = polyAdd(R_poly, polyScale(R_i, w));
      O_poly = polyAdd(O_poly, polyScale(O_i, w));
    }
  }

  const W_poly: Polynomial = polySub(polyMul(L_poly, R_poly), O_poly);

  // T(τ) = ∏ (τ − k)
  let T_poly: Polynomial = [1];
  for (let k = 1; k <= nMul; k++) {
    T_poly = polyMul(T_poly, [-k, 1]);
  }

  // Locate the Output node → its driving wire's numeric value.
  const outputNode = nodes.find((n) => n.kind === "output");
  let outputValue: number | null = null;
  const outputNodeId = outputNode?.id ?? null;
  if (outputNode) {
    const src = inputsOf.get(outputNode.id)?.get("in");
    if (src) outputValue = value.get(src) ?? null;
    else errors.push("Output node is not wired.");
  }

  return {
    witness,
    witnessLabels,
    mulGateWires,
    outputNodeId,
    outputValue,
    L_rows,
    R_rows,
    O_rows,
    L_poly,
    R_poly,
    O_poly,
    W_poly,
    T_poly,
    errors,
  };
}
