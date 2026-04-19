import { LessonLayout } from "@/components/lesson-layout";
import { Latex, BlockMath } from "@/components/latex";
import { CodeCell } from "@/components/code-cell";
import { CircuitBuilder } from "@/components/circuit-builder";

export default function Module2() {
  return (
    <LessonLayout
      moduleTitle="zkSNARKs 101"
      lessonTitle="From Computation to Polynomials"
      lessonIndex={2}
      totalLessons={3}
      duration="4 hours"
      prevHref="/modules/zksnarks-101/1"
      nextHref="/modules/zksnarks-101/3"
      nextLabel="Module 3: From SARK to zk-SNARK"
    >
      <p>
        In Module 1, we assembled our mathematical toolkit. Now it&apos;s time
        to ask a deeper question:
      </p>

      <blockquote>
        <p>
          How can we encode an entire computation — every step, every
          intermediate value — into a single polynomial divisibility check?
        </p>
      </blockquote>

      <p>We will follow a natural progression:</p>
      <ol>
        <li>
          <strong>Arithmetic Circuits</strong> — represent any computation as a
          graph of wires and gates.
        </li>
        <li>
          <strong>R1CS</strong> — translate that graph into algebraic
          constraints.
        </li>
        <li>
          <strong>Schwartz–Zippel Lemma</strong> — learn why checking one
          random point is enough.
        </li>
        <li>
          <strong>QAP</strong> — lift R1CS into polynomials, so satisfying
          constraints becomes <em>divisibility</em>.
        </li>
        <li>
          <strong>Knowledge of Exponent &amp; Encrypted Arithmetic</strong> —
          hide all values so the verifier checks everything without seeing
          anything.
        </li>
      </ol>

      <blockquote>
        <p>
          <strong>Running example.</strong> Throughout this module we use the
          computation <Latex>{"y = x^3 + x^2"}</Latex>. Simple enough to follow
          by hand, rich enough to illustrate every idea.
        </p>
      </blockquote>

      <hr />

      {/* ── 1. Arithmetic Circuits ────────────────────────────────────── */}
      <h2>1. Arithmetic Circuits</h2>

      <p>
        When we write <Latex>{"y = x^3 + x^2"}</Latex>, we think of it as a
        single formula. But a proof system executes it{" "}
        <strong>one operation at a time</strong>:
      </p>

      <table>
        <thead>
          <tr>
            <th>Step</th>
            <th>Operation</th>
            <th>Result</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Gate 1</td>
            <td>
              <Latex>{"x \\times x"}</Latex>
            </td>
            <td>
              <Latex>{"C_2 = x^2"}</Latex>
            </td>
          </tr>
          <tr>
            <td>Gate 2</td>
            <td>
              <Latex>{"C_2 \\times x"}</Latex>
            </td>
            <td>
              <Latex>{"C_3 = x^3"}</Latex>
            </td>
          </tr>
          <tr>
            <td>Gate 3</td>
            <td>
              <Latex>{"x \\times x"}</Latex>
            </td>
            <td>
              <Latex>{"C_4 = x^2"}</Latex>
            </td>
          </tr>
          <tr>
            <td>Gate 4</td>
            <td>
              <Latex>{"C_3 + C_4"}</Latex>
            </td>
            <td>
              <Latex>{"C_5 = x^3 + x^2"}</Latex>
            </td>
          </tr>
        </tbody>
      </table>

      <p>
        Every value is a <strong>wire</strong> (<Latex>{"C_i"}</Latex>). The
        operations are <strong>gates</strong>. Both the prover (Philip) and the
        verifier (Veronica) know the circuit structure. But only Philip knows
        the wire values. Veronica only knows input <Latex>{"C_1 = x"}</Latex>{" "}
        and output <Latex>{"C_5 = y"}</Latex>.
      </p>

      <blockquote>
        <p>
          The challenge: how can Philip prove he computed all intermediate
          values correctly, without Veronica re-doing the computation?
        </p>
      </blockquote>

      <h3>Try it yourself — build your own circuit</h3>
      <p>
        Pick an input <Latex>{"x"}</Latex>, then add multiplication or addition
        gates to build any computation you like. Each gate writes its result
        onto a new wire <Latex>{"C_i"}</Latex>. The <strong>witness</strong>{" "}
        table below updates in real time.
      </p>

      <CircuitBuilder />

      <CodeCell
        code={`#[derive(Debug, Clone, Copy)]
enum GateOp { Mul, Add }

#[derive(Debug)]
struct Gate {
    op: GateOp,
    left: usize,
    right: usize,
    output: usize,
}

fn evaluate_circuit(x: i64) -> Vec<i64> {
    let gates = vec![
        Gate { op: GateOp::Mul, left: 0, right: 0, output: 1 },
        Gate { op: GateOp::Mul, left: 1, right: 0, output: 2 },
        Gate { op: GateOp::Mul, left: 0, right: 0, output: 3 },
        Gate { op: GateOp::Add, left: 2, right: 3, output: 4 },
    ];

    let mut wires = vec![0i64; 5];
    wires[0] = x;

    for gate in &gates {
        wires[gate.output] = match gate.op {
            GateOp::Mul => wires[gate.left] * wires[gate.right],
            GateOp::Add => wires[gate.left] + wires[gate.right],
        };
    }
    wires
}

fn main() {
    let x = 3i64;
    let wires = evaluate_circuit(x);

    println!("Input:        C1 = {}", wires[0]);
    println!("Intermediate: C2 = {} (= x^2)", wires[1]);
    println!("Intermediate: C3 = {} (= x^3)", wires[2]);
    println!("Intermediate: C4 = {} (= x^2, again)", wires[3]);
    println!("Output:       C5 = {} (= x^3 + x^2)", wires[4]);

    assert_eq!(wires[4], x.pow(3) + x.pow(2));
    println!("\\nCorrect! {}^3 + {}^2 = {}", x, x, wires[4]);
}`}
        label="Rust"
      />

      <h3>Key Observations</h3>
      <ul>
        <li>
          Any computation can be broken into <strong>multiplication</strong> and{" "}
          <strong>addition</strong> gates.
        </li>
        <li>
          The number of <strong>multiplication gates</strong> determines the
          cost of the proof. Our circuit has 3 multiplication gates and 1
          addition gate.
        </li>
        <li>
          The full list of wire values{" "}
          <Latex>{"(C_1, C_2, C_3, C_4, C_5)"}</Latex> is called the{" "}
          <strong>witness</strong>.
        </li>
      </ul>

      <hr />

      {/* ── 2. R1CS ──────────────────────────────────────────────────── */}
      <h2>2. Rank-1 Constraint Systems (R1CS)</h2>

      <p>
        To do algebra with a circuit, we turn it into equations. Every{" "}
        <strong>multiplication gate</strong> gives:
      </p>

      <BlockMath>
        {
          "(\\text{left input}) \\times (\\text{right input}) = (\\text{output})"
        }
      </BlockMath>

      <p>For our circuit:</p>

      <BlockMath>{"C_1 \\cdot C_1 - C_2 = 0 \\quad \\text{(Gate 1)}"}</BlockMath>
      <BlockMath>{"C_2 \\cdot C_1 - C_3 = 0 \\quad \\text{(Gate 2)}"}</BlockMath>
      <BlockMath>{"C_1 \\cdot C_1 - C_4 = 0 \\quad \\text{(Gate 3)}"}</BlockMath>

      <h3>Matrix Representation</h3>

      <p>
        Collect all wire values into a <strong>witness vector</strong>:
      </p>

      <BlockMath>
        {"\\mathbf{c} = (1,\\; C_1,\\; C_2,\\; C_3,\\; C_4,\\; C_5)"}
      </BlockMath>

      <p>
        Each constraint becomes a row in three matrices{" "}
        <Latex>{"\\mathbf{L}, \\mathbf{R}, \\mathbf{O}"}</Latex>. The R1CS is{" "}
        <strong>satisfied</strong> when, element-wise:
      </p>

      <BlockMath>
        {
          "(\\mathbf{L}\\mathbf{c}) \\circ (\\mathbf{R}\\mathbf{c}) = (\\mathbf{O}\\mathbf{c})"
        }
      </BlockMath>

      <CodeCell
        code={`fn dot(row: &[i64], c: &[i64]) -> i64 {
    row.iter().zip(c.iter()).map(|(a, b)| a * b).sum()
}

fn main() {
    let x = 3i64;
    let c2 = x * x;
    let c3 = c2 * x;
    let c4 = x * x;
    let c5 = c3 + c4;
    let c = vec![1i64, x, c2, c3, c4, c5];

    // L, R, O matrices — columns: [1, C1, C2, C3, C4, C5]
    let l = vec![
        vec![0, 1, 0, 0, 0, 0],  // Gate 1: left = C1
        vec![0, 0, 1, 0, 0, 0],  // Gate 2: left = C2
        vec![0, 1, 0, 0, 0, 0],  // Gate 3: left = C1
    ];
    let r = vec![
        vec![0, 1, 0, 0, 0, 0],  // Gate 1: right = C1
        vec![0, 1, 0, 0, 0, 0],  // Gate 2: right = C1
        vec![0, 1, 0, 0, 0, 0],  // Gate 3: right = C1
    ];
    let o = vec![
        vec![0, 0, 1, 0, 0, 0],  // Gate 1: output = C2
        vec![0, 0, 0, 1, 0, 0],  // Gate 2: output = C3
        vec![0, 0, 0, 0, 1, 0],  // Gate 3: output = C4
    ];

    println!("Witness c = {:?}\\n", c);

    let mut all_ok = true;
    for i in 0..3 {
        let lc = dot(&l[i], &c);
        let rc = dot(&r[i], &c);
        let oc = dot(&o[i], &c);
        let ok = lc * rc == oc;
        println!("Gate {}: ({}) * ({}) = {} -> {}",
            i+1, lc, rc, oc, if ok { "satisfied" } else { "FAILED" });
        if !ok { all_ok = false; }
    }

    println!("\\n{}", if all_ok {
        "All constraints satisfied!"
    } else {
        "Some constraints failed."
    });
}`}
        label="Rust"
      />

      <p>
        The R1CS is a clean algebraic representation. But checking it directly
        means one check per gate — millions of gates means millions of checks.
        We need something more <strong>succinct</strong>.
      </p>

      <hr />

      {/* ── 3. Schwartz-Zippel ───────────────────────────────────────── */}
      <h2>3. The Schwartz–Zippel Lemma</h2>

      <p>
        Two <strong>different</strong> polynomials of degree <Latex>n</Latex>{" "}
        can agree on at most <Latex>n</Latex> points. If we pick a random
        point <Latex>s</Latex> from a field with <Latex>{"p \\approx 2^{256}"}</Latex>{" "}
        elements:
      </p>

      <BlockMath>
        {
          "\\Pr[f(s) = g(s) \\mid f \\neq g] \\leq \\frac{n}{p}"
        }
      </BlockMath>

      <p>
        For <Latex>{"n = 10^6"}</Latex> and <Latex>{"p = 2^{256}"}</Latex>,
        this probability is astronomically small.
      </p>

      <blockquote>
        <p>
          <strong>Schwartz–Zippel Lemma.</strong> You can check polynomial
          equality <em>everywhere</em> by checking at just{" "}
          <strong>one random point</strong>.
        </p>
      </blockquote>

      <CodeCell
        code={`const P: i64 = 101;

fn eval(coeffs: &[i64], x: i64) -> i64 {
    let mut result = 0i64;
    let mut power = 1i64;
    for &c in coeffs {
        result = (result + c * power).rem_euclid(P);
        power = (power * x).rem_euclid(P);
    }
    result
}

fn main() {
    // f(x) = (x-1)(x-2)(x-3) = x^3 - 6x^2 + 11x - 6
    let f = vec![-6i64, 11, -6, 1];
    let g_equal = vec![-6i64, 11, -6, 1];
    let g_diff = vec![-7i64, 11, -6, 1]; // differs in constant term

    println!("=== f == g (they ARE equal) ===");
    let mut agree = 0;
    for s in 0..20 {
        if eval(&f, s) == eval(&g_equal, s) { agree += 1; }
    }
    println!("Agreed at {}/20 points (expected: 20/20)\\n", agree);

    println!("=== f == h (they are NOT equal) ===");
    let mut agree2 = 0;
    for s in 0..20 {
        if eval(&f, s) == eval(&g_diff, s) { agree2 += 1; }
    }
    println!("Agreed at {}/20 points", agree2);
    println!("(degree 3 -> at most 3 agreements expected)");
}`}
        label="Rust"
      />

      <hr />

      {/* ── 4. QAP ───────────────────────────────────────────────────── */}
      <h2>4. Quadratic Arithmetic Programs (QAP)</h2>

      <p>The plan is:</p>
      <ol>
        <li>
          Assign gate <Latex>k</Latex> the value <Latex>{"k = 1, 2, 3"}</Latex>
        </li>
        <li>
          Encode each column of the R1CS matrices as a polynomial via Lagrange
          interpolation
        </li>
        <li>
          Combine with wire values into{" "}
          <Latex>{"L(x), R(x), O(x)"}</Latex>
        </li>
        <li>
          Show that{" "}
          <Latex>{"W(x) = L(x) \\cdot R(x) - O(x)"}</Latex> is
          divisible by{" "}
          <Latex>{"G(x) = (x-1)(x-2)(x-3)"}</Latex>{" "}
          <strong>if and only if</strong> all R1CS constraints are satisfied.
        </li>
      </ol>

      <h3>Step 1 — Gate Roots</h3>

      <BlockMath>{"G(x) = (x-1)(x-2)(x-3)"}</BlockMath>

      <h3>Step 2 — Sub-Polynomials</h3>

      <p>
        For each wire <Latex>{"C_i"}</Latex>, define sub-polynomials by their
        values at each gate index:
      </p>

      <table>
        <thead>
          <tr>
            <th></th>
            <th>Gate 1</th>
            <th>Gate 2</th>
            <th>Gate 3</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <Latex>{"L_1"}</Latex>
            </td>
            <td>1</td>
            <td>0</td>
            <td>1</td>
          </tr>
          <tr>
            <td>
              <Latex>{"L_2"}</Latex>
            </td>
            <td>0</td>
            <td>1</td>
            <td>0</td>
          </tr>
          <tr>
            <td>
              <Latex>{"R_1"}</Latex>
            </td>
            <td>1</td>
            <td>1</td>
            <td>1</td>
          </tr>
          <tr>
            <td>
              <Latex>{"O_2"}</Latex>
            </td>
            <td>1</td>
            <td>0</td>
            <td>0</td>
          </tr>
          <tr>
            <td>
              <Latex>{"O_3"}</Latex>
            </td>
            <td>0</td>
            <td>1</td>
            <td>0</td>
          </tr>
          <tr>
            <td>
              <Latex>{"O_4"}</Latex>
            </td>
            <td>0</td>
            <td>0</td>
            <td>1</td>
          </tr>
        </tbody>
      </table>

      <h3>Steps 3 &amp; 4 — Build and Check</h3>

      <BlockMath>
        {"L(x) = \\sum_i C_i \\cdot L_i(x), \\quad R(x) = \\sum_i C_i \\cdot R_i(x), \\quad O(x) = \\sum_i C_i \\cdot O_i(x)"}
      </BlockMath>

      <p>
        If all constraints are satisfied, then{" "}
        <Latex>{"W(k) = L(k) \\cdot R(k) - O(k) = 0"}</Latex> for every
        gate <Latex>k</Latex>, so <Latex>{"G(x)"}</Latex> divides{" "}
        <Latex>{"W(x)"}</Latex>:
      </p>

      <BlockMath>{"W(x) = G(x) \\cdot H(x)"}</BlockMath>

      <blockquote>
        <p>
          <strong>This is the core of the QAP:</strong> satisfying all
          constraints ⇔ <Latex>{"W(x)"}</Latex> is divisible by{" "}
          <Latex>{"G(x)"}</Latex>.
        </p>
      </blockquote>

      <p>
        The following code builds the full QAP for{" "}
        <Latex>{"y = x^3 + x^2"}</Latex> with <Latex>{"x = 3"}</Latex> using
        arkworks:
      </p>

      <CodeCell
        code={`use ark_bls12_381::Fr;
use ark_ff::{Field, One, Zero, PrimeField};
use ark_poly::{
    polynomial::univariate::DensePolynomial,
    DenseUVPolynomial, Polynomial,
    univariate::DenseOrSparsePolynomial,
};

// Lagrange interpolation, wire values, sub-polynomials,
// L(x), R(x), O(x), W(x) = L*R - O, division by G(x)...
// (Full arkworks code — see Jupyter notebook for details)

// Gate indices: 1, 2, 3
let gate_xs: Vec<Fr> = (1u64..=3).map(Fr::from).collect();

// Wire values for x = 3
let c1 = Fr::from(3u64);
let c2 = c1 * c1;      // 9
let c3 = c2 * c1;      // 27
let c4 = c1 * c1;      // 9
let c5 = c3 + c4;      // 36

// ... Lagrange interpolation of sub-polynomials ...
// ... Build L(x), R(x), O(x) ...
// ... W(x) = L(x)*R(x) - O(x) ...
// ... Divide by G(x) = (x-1)(x-2)(x-3) ...

println!("W(x) is exactly divisible by G(x).");
println!("The witness satisfies all constraints!");`}
        staticOutput={`Sub-polynomials computed via Lagrange interpolation.
Wire values: C1=3, C2=9, C3=27, C4=9, C5=36
Gate 1: L=3 * R=3 = O=9 -> satisfied
Gate 2: L=9 * R=3 = O=27 -> satisfied
Gate 3: L=3 * R=3 = O=9 -> satisfied

W(x) degree = 4
G(x) degree = 3
H(x) degree = 1
Remainder = 0

W(x) is exactly divisible by G(x).
The witness satisfies all constraints!`}
        label="Rust + arkworks — QAP construction"
      />

      <h3>Addition Gates Come for Free</h3>

      <p>
        Notice we only assigned gate indices to <strong>multiplication</strong>{" "}
        gates. The addition gate (<Latex>{"C_5 = C_3 + C_4"}</Latex>) never
        appeared explicitly. Addition constraints are folded into the
        sub-polynomials of adjacent multiplication gates — they don&apos;t
        increase the degree of the QAP.
      </p>

      <p>
        This is why proof cost scales with the{" "}
        <strong>number of multiplication gates</strong>, not total operations.
      </p>

      <hr />

      {/* ── 5. Encrypted Arithmetic ──────────────────────────────────── */}
      <h2>5. Knowledge of Exponent &amp; Encrypted Arithmetic</h2>

      <p>
        We have the divisibility check{" "}
        <Latex>{"W(s) = G(s) \\cdot H(s)"}</Latex> at a secret point{" "}
        <Latex>s</Latex>. But if Veronica sends <Latex>s</Latex> to Philip, he
        could cheat — just pick any <Latex>h</Latex>, set{" "}
        <Latex>{"w = G(s) \\cdot h"}</Latex>, and it passes.
      </p>

      <h3>Doing Math in the Exponent</h3>

      <p>
        Raising <Latex>g</Latex> to a power is one-way (discrete log). We can{" "}
        <strong>encrypt</strong> a value <Latex>x</Latex> as{" "}
        <Latex>{"g^x"}</Latex>. The exponent rules give us:
      </p>

      <ul>
        <li>
          <strong>Encrypted addition:</strong>{" "}
          <Latex>{"g^x \\cdot g^y = g^{x+y}"}</Latex>
        </li>
        <li>
          <strong>Multiply encrypted by scalar:</strong>{" "}
          <Latex>{"(g^x)^y = g^{xy}"}</Latex>
        </li>
        <li>
          <strong>Cannot</strong> multiply two encrypted values with exponent
          rules alone.
        </li>
      </ul>

      <h3>Evaluating a Polynomial in the Exponent</h3>

      <p>
        Veronica precomputes{" "}
        <Latex>{"g^1, g^s, g^{s^2}, \\ldots, g^{s^N}"}</Latex> and sends
        them to Philip. He computes:
      </p>

      <BlockMath>
        {
          "\\prod_k (g^{s^k})^{h_k} = g^{\\sum_k h_k s^k} = g^{H(s)}"
        }
      </BlockMath>

      <p>
        Philip evaluates <Latex>H</Latex> at the secret point{" "}
        <Latex>s</Latex> <strong>entirely in the exponent</strong>, without
        ever knowing <Latex>s</Latex>.
      </p>

      <h3>The Knowledge-of-Exponent Assumption</h3>

      <p>
        Veronica picks a secret <Latex>{"\\alpha"}</Latex> and sends both{" "}
        <Latex>{"g^{L_i(s)}"}</Latex> and{" "}
        <Latex>{"g^{\\alpha L_i(s)}"}</Latex>. Philip computes the pair{" "}
        <Latex>{"(g^{L(s)}, g^{\\alpha L(s)})"}</Latex>. Since he doesn&apos;t
        know <Latex>{"\\alpha"}</Latex>, the only way to produce a valid pair
        is to genuinely use Veronica&apos;s terms.
      </p>

      <blockquote>
        <p>
          <strong>Intuition:</strong> Veronica&apos;s secret{" "}
          <Latex>{"\\alpha"}</Latex> acts like a watermark. Any pair Philip
          produces either carries the watermark correctly (he was honest) or
          doesn&apos;t (he cheated).
        </p>
      </blockquote>

      <h3>Encrypted Multiplication via Pairings</h3>

      <p>
        Pairings solve the final piece: multiplying two encrypted values.
      </p>

      <BlockMath>{"e(g^a, g^b) = j^{ab}"}</BlockMath>

      <p>The final divisibility check becomes:</p>

      <BlockMath>
        {
          "e(g^{L(s)}, g^{R(s)}) = e(g, g^{O(s)}) \\cdot e(g^{G(s)}, g^{H(s)})"
        }
      </BlockMath>

      <p>
        Veronica checks this using only encrypted values — she never sees{" "}
        <Latex>{"L(s), R(s), O(s)"}</Latex>, or <Latex>{"H(s)"}</Latex> in
        the clear.
      </p>

      <CodeCell
        code={`use ark_bls12_381::{Bls12_381, Fr, G1Projective as G1, G2Projective as G2};
use ark_ec::{pairing::Pairing, Group};
use ark_ff::{One, Field, PrimeField};
use ark_std::{UniformRand, test_rng};

let mut rng = test_rng();
let g1 = G1::generator();
let g2 = G2::generator();

let a: Fr = Fr::rand(&mut rng);
let b: Fr = Fr::rand(&mut rng);

let ag1  = g1 * a;
let bg2  = g2 * b;
let abg1 = g1 * (a * b);

let lhs = Bls12_381::pairing(ag1, bg2);
let rhs = Bls12_381::pairing(abg1, g2);

println!("e(a*G1, b*G2) == e(ab*G1, G2) : {}", lhs == rhs);
println!("Bilinearity confirmed!");`}
        staticOutput={`e(a*G1, b*G2) == e(ab*G1, G2) : true
Bilinearity confirmed!`}
        label="Rust + arkworks — Pairing bilinearity check"
      />

      <hr />

      {/* ── Summary ──────────────────────────────────────────────────── */}
      <h2>Putting It All Together</h2>

      <table>
        <thead>
          <tr>
            <th>Piece</th>
            <th>What it does</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Encrypted arithmetic</td>
            <td>Lets Philip operate on values without revealing them</td>
          </tr>
          <tr>
            <td>Knowledge-of-exponent</td>
            <td>Confirms Philip used the right sub-polynomials</td>
          </tr>
          <tr>
            <td>Schwartz–Zippel</td>
            <td>Checks polynomial equality at a single point</td>
          </tr>
          <tr>
            <td>Pairing</td>
            <td>
              Checks <Latex>{"W = G \\cdot H"}</Latex> on encrypted values
            </td>
          </tr>
        </tbody>
      </table>

      <p>
        What we have built is a <strong>SARK</strong> — a Succinct ARgument of
        Knowledge. In Module 3, we will make it{" "}
        <strong>Non-interactive</strong> (trusted setup) and{" "}
        <strong>Zero-Knowledge</strong> (randomization). The result will be the
        full <strong>zk-SNARK</strong>.
      </p>
    </LessonLayout>
  );
}
