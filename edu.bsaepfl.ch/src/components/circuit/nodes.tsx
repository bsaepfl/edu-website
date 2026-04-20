"use client";

import { memo } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";

/* ---------- shared styling ---------- */

const CARD =
  "rounded-lg border shadow-lg font-mono text-xs select-none " +
  "backdrop-blur-sm bg-[var(--color-card)]/95 text-[var(--color-text)]";

const HANDLE_IN =
  "!bg-[var(--color-accent)] !border-[var(--color-accent)] !w-3 !h-3";
const HANDLE_OUT =
  "!bg-emerald-400 !border-emerald-400 !w-3 !h-3";

/* ---------- node data shapes ---------- */

export interface InputNodeData {
  x: number;
}
export interface ConstNodeData {
  value: number;
  onChange: (v: number) => void;
}
export interface BinaryNodeData {
  result?: number;
}
export interface UnaryNodeData {
  result?: number;
}
export interface OutputNodeData {
  label: string;
  value?: number | null;
}

type InputN = { data: InputNodeData };
type ConstN = { data: ConstNodeData };
type BinN = { data: BinaryNodeData };
type UnaryN = { data: UnaryNodeData };
type OutN = { data: OutputNodeData };

function fmt(v: number | null | undefined): string {
  if (v === null || v === undefined || Number.isNaN(v)) return "—";
  if (Number.isInteger(v)) return String(v);
  return v.toFixed(2);
}

/* ---------- Input node (value of x) ---------- */

export const InputNode = memo(function InputNode(props: NodeProps) {
  const { x } = (props as unknown as InputN).data;
  return (
    <div
      className={`${CARD} border-[var(--color-accent)]/60 px-3 py-2 w-[130px]`}
    >
      <div className="text-[10px] uppercase tracking-wider text-[var(--color-accent)] mb-1">
        Input
      </div>
      <div className="flex items-center justify-between">
        <span className="text-sm">x</span>
        <span className="text-sm text-[var(--color-text)]">{fmt(x)}</span>
      </div>
      <Handle type="source" position={Position.Right} className={HANDLE_OUT} />
    </div>
  );
});

/* ---------- Constant node ---------- */

export const ConstNode = memo(function ConstNode(props: NodeProps) {
  const { value, onChange } = (props as unknown as ConstN).data;
  return (
    <div
      className={`${CARD} border-amber-500/60 px-3 py-2 w-[130px]`}
    >
      <div className="text-[10px] uppercase tracking-wider text-amber-400 mb-1">
        Constant
      </div>
      <input
        type="number"
        value={Number.isFinite(value) ? value : 0}
        onChange={(e) => onChange(Number(e.target.value) || 0)}
        className="w-full px-2 py-1 text-sm bg-[var(--color-primary)] border border-[var(--color-border)] rounded text-[var(--color-text)] font-mono focus:outline-none focus:border-amber-400 nodrag"
      />
      <Handle type="source" position={Position.Right} className={HANDLE_OUT} />
    </div>
  );
});

/* ---------- Binary gate ---------- */

function BinaryGate({
  label,
  symbol,
  tone,
  result,
}: {
  label: string;
  symbol: string;
  tone: string;
  result?: number;
}) {
  return (
    <div className={`${CARD} ${tone} px-3 py-2 w-[130px]`}>
      <Handle
        id="a"
        type="target"
        position={Position.Left}
        style={{ top: "35%" }}
        className={HANDLE_IN}
      />
      <Handle
        id="b"
        type="target"
        position={Position.Left}
        style={{ top: "75%" }}
        className={HANDLE_IN}
      />

      <div className="text-[10px] uppercase tracking-wider opacity-80 mb-1">
        {label}
      </div>
      <div className="flex items-center justify-between">
        <span className="text-lg font-bold">{symbol}</span>
        <span className="text-sm text-[var(--color-text)]">{fmt(result)}</span>
      </div>
      <div className="text-[10px] text-[var(--color-text-muted)] mt-1 flex justify-between">
        <span>a</span>
        <span>b</span>
      </div>

      <Handle type="source" position={Position.Right} className={HANDLE_OUT} />
    </div>
  );
}

export const MulNode = memo(function MulNode(props: NodeProps) {
  const { result } = (props as unknown as BinN).data;
  return (
    <BinaryGate
      label="Mul gate"
      symbol="×"
      tone="border-[var(--color-accent)]/60 text-[var(--color-accent)]"
      result={result}
    />
  );
});

export const AddNode = memo(function AddNode(props: NodeProps) {
  const { result } = (props as unknown as BinN).data;
  return (
    <BinaryGate
      label="Add gate"
      symbol="+"
      tone="border-emerald-400/60 text-emerald-300"
      result={result}
    />
  );
});

export const SubNode = memo(function SubNode(props: NodeProps) {
  const { result } = (props as unknown as BinN).data;
  return (
    <BinaryGate
      label="Sub gate"
      symbol="−"
      tone="border-sky-400/60 text-sky-300"
      result={result}
    />
  );
});

/* ---------- Neg (unary) ---------- */

export const NegNode = memo(function NegNode(props: NodeProps) {
  const { result } = (props as unknown as UnaryN).data;
  return (
    <div
      className={`${CARD} border-rose-400/60 px-3 py-2 w-[120px] text-rose-300`}
    >
      <Handle
        id="in"
        type="target"
        position={Position.Left}
        className={HANDLE_IN}
      />
      <div className="text-[10px] uppercase tracking-wider opacity-80 mb-1">
        Neg
      </div>
      <div className="flex items-center justify-between">
        <span className="text-lg font-bold">−a</span>
        <span className="text-sm text-[var(--color-text)]">{fmt(result)}</span>
      </div>
      <Handle type="source" position={Position.Right} className={HANDLE_OUT} />
    </div>
  );
});

/* ---------- Output node ---------- */

export const OutputNode = memo(function OutputNode(props: NodeProps) {
  const { label, value } = (props as unknown as OutN).data;
  return (
    <div
      className={`${CARD} border-emerald-500/60 px-3 py-2 w-[130px] text-emerald-300`}
    >
      <Handle
        id="in"
        type="target"
        position={Position.Left}
        className={HANDLE_IN}
      />
      <div className="text-[10px] uppercase tracking-wider opacity-80 mb-1">
        Output
      </div>
      <div className="flex items-center justify-between">
        <span className="text-sm">{label}</span>
        <span className="text-sm text-[var(--color-text)]">{fmt(value)}</span>
      </div>
    </div>
  );
});

export const nodeTypes = {
  input: InputNode,
  const: ConstNode,
  mul: MulNode,
  add: AddNode,
  sub: SubNode,
  neg: NegNode,
  output: OutputNode,
};
