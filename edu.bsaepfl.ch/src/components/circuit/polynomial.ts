/**
 * Minimal rational-arithmetic univariate polynomial.
 *
 * Coefficients are JavaScript numbers — acceptable here because the
 * pedagogical circuits stay small (a few gates, small integer inputs)
 * and the user only sees the result, never a field element. For
 * production QAPs we'd switch to BigInts / exact rationals.
 */

export type Polynomial = number[]; // coefficient vector, low degree first

export function polyZero(): Polynomial {
  return [0];
}

export function polyConst(c: number): Polynomial {
  return [c];
}

export function polyX(): Polynomial {
  return [0, 1];
}

export function polyDegree(p: Polynomial): number {
  let d = p.length - 1;
  while (d > 0 && Math.abs(p[d]) < 1e-12) d--;
  return d;
}

export function polyTrim(p: Polynomial): Polynomial {
  const d = polyDegree(p);
  return p.slice(0, d + 1);
}

export function polyAdd(a: Polynomial, b: Polynomial): Polynomial {
  const n = Math.max(a.length, b.length);
  const out = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) out[i] = (a[i] ?? 0) + (b[i] ?? 0);
  return polyTrim(out);
}

export function polySub(a: Polynomial, b: Polynomial): Polynomial {
  const n = Math.max(a.length, b.length);
  const out = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) out[i] = (a[i] ?? 0) - (b[i] ?? 0);
  return polyTrim(out);
}

export function polyScale(a: Polynomial, s: number): Polynomial {
  return polyTrim(a.map((c) => c * s));
}

export function polyMul(a: Polynomial, b: Polynomial): Polynomial {
  const out = new Array<number>(a.length + b.length - 1).fill(0);
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < b.length; j++) {
      out[i + j] += a[i] * b[j];
    }
  }
  return polyTrim(out);
}

export function polyEval(p: Polynomial, x: number): number {
  let r = 0;
  for (let i = p.length - 1; i >= 0; i--) r = r * x + p[i];
  return r;
}

/**
 * Lagrange interpolation. Given (x_i, y_i), returns the unique polynomial
 * of degree < n passing through them.
 */
export function lagrangeInterpolate(
  xs: number[],
  ys: number[]
): Polynomial {
  const n = xs.length;
  let result: Polynomial = polyZero();
  for (let i = 0; i < n; i++) {
    let basis: Polynomial = [1];
    let denom = 1;
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      basis = polyMul(basis, [-xs[j], 1]);
      denom *= xs[i] - xs[j];
    }
    if (Math.abs(denom) < 1e-12) {
      throw new Error("Lagrange interpolation: non-distinct x values");
    }
    result = polyAdd(result, polyScale(basis, ys[i] / denom));
  }
  return result;
}

/* ------------------------------------------------------------------ */
/* Rendering                                                           */
/* ------------------------------------------------------------------ */

/** Rounds near-integer coefficients to clean up 1e-16 interpolation noise. */
function cleanCoeff(c: number): number {
  const rounded = Math.round(c);
  return Math.abs(c - rounded) < 1e-9 ? rounded : c;
}

/** Format one coefficient as a compact LaTeX fragment like "-\\tfrac{3}{2}" or "2". */
function formatCoeff(c: number): string {
  const clean = cleanCoeff(c);
  if (Number.isInteger(clean)) return String(clean);
  // try to render as a small fraction
  for (let denom = 2; denom <= 24; denom++) {
    const num = clean * denom;
    if (Math.abs(num - Math.round(num)) < 1e-7) {
      const sign = num < 0 ? "-" : "";
      return `${sign}\\tfrac{${Math.abs(Math.round(num))}}{${denom}}`;
    }
  }
  return clean.toFixed(3);
}

function formatTerm(absCoeffStr: string, power: number, variable: string): string {
  if (power === 0) return absCoeffStr;
  const varPart = power === 1 ? variable : `${variable}^{${power}}`;
  if (absCoeffStr === "1") return varPart;
  // If the coefficient is a \tfrac, keep the multiplication implicit.
  return `${absCoeffStr}${varPart}`;
}

/**
 * Render a polynomial as a LaTeX string in the given variable.
 * Returns "0" when the polynomial is the zero polynomial.
 */
export function polyToLatex(p: Polynomial, variable = "\\tau"): string {
  const deg = polyDegree(p);
  if (deg === 0 && Math.abs(p[0]) < 1e-12) return "0";

  const parts: string[] = [];
  for (let i = deg; i >= 0; i--) {
    const c = cleanCoeff(p[i] ?? 0);
    if (Math.abs(c) < 1e-12) continue;

    const absStr = formatCoeff(Math.abs(c));
    const term = formatTerm(absStr, i, variable);

    if (parts.length === 0) {
      parts.push(c < 0 ? `-${term}` : term);
    } else {
      parts.push(c < 0 ? `- ${term}` : `+ ${term}`);
    }
  }

  return parts.join(" ");
}
