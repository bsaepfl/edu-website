import { LessonLayout } from "@/components/lesson-layout";
import { Latex, BlockMath } from "@/components/latex";
import { CodeCell } from "@/components/code-cell";
import { CircuitBuilder } from "@/components/circuit-builder";
import { LessonFigure } from "@/components/lesson-figure";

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

      <blockquote>
        <p>
          All Rust snippets in this module come from the companion repository{" "}
          <a
            href="https://github.com/bsaepfl/zksnarks-101-labs.git"
            target="_blank"
            rel="noopener noreferrer"
          >
            github.com/bsaepfl/zksnarks-101-labs
          </a>
          . Clone it locally if you want to run, tweak, or extend the code
          yourself — every cell on this page is pre-executed with the output
          shown directly below it.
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

      <LessonFigure
        src="/zksnarks/circuit.svg"
        alt="Arithmetic circuit with gates and wires for a small computation"
        caption="A computation as a circuit: wires hold values; gates are additions or multiplications."
        className="my-6"
      />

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

      <p>
        The Rust snippet below makes that circuit explicit. It hardcodes the
        gates for <Latex>{"y = x^3 + x^2"}</Latex>, evaluates them one by one,
        and records every intermediate wire value in the witness.
      </p>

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

/// Evaluate the circuit for y = x^3 + x^2 and return all wire values.
fn evaluate_circuit(x: i64) -> Vec<i64> {
    // Wire indices: 0 = C1 (input x), 1 = C2, 2 = C3, 3 = C4, 4 = C5 (output)
    let gates = vec![
        Gate { op: GateOp::Mul, left: 0, right: 0, output: 1 }, // C2 = x * x
        Gate { op: GateOp::Mul, left: 1, right: 0, output: 2 }, // C3 = C2 * x
        Gate { op: GateOp::Mul, left: 0, right: 0, output: 3 }, // C4 = x * x
        Gate { op: GateOp::Add, left: 2, right: 3, output: 4 }, // C5 = C3 + C4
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

pub fn circuit_demo() {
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
        staticOutput={`Input:        C1 = 3
Intermediate: C2 = 9 (= x^2)
Intermediate: C3 = 27 (= x^3)
Intermediate: C4 = 9 (= x^2, again)
Output:       C5 = 36 (= x^3 + x^2)

Correct! 3^3 + 3^2 = 36`}
        readOnly
        label="module2 / circuit_demo"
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

      <p>
        The addition gate has not disappeared. It is a purely{" "}
        <strong>linear</strong> relation, so we can write it as:
      </p>

      <BlockMath>
        {"(C_3 + C_4) \\cdot 1 - C_5 = 0 \\quad \\text{(Gate 4)}"}
      </BlockMath>

      <p>
        In the compact matrix view below, we keep the three multiplicative rows
        explicit and then check this final linear relation separately. That is
        also the reason additions will look cheaper later on: they do not
        contribute a new multiplication constraint.
      </p>

      <h3>Matrix Representation</h3>

      <p>
        Collect all wire values into a <strong>witness vector</strong>:
      </p>

      <BlockMath>
        {"\\mathbf{c} = (1,\\; C_1,\\; C_2,\\; C_3,\\; C_4,\\; C_5)"}
      </BlockMath>

      <p>
        The leading <Latex>1</Latex> is there so constraints can include <strong>constant terms</strong>. Without it, rows could only describe
        linear combinations of witness wires. With it, a row can also encode
        expressions like <Latex>{"C_3 + C_4 - C_5"}</Latex> or, more generally,
        things such as <Latex>{"x + 5"}</Latex> by putting the constant in the
        first column. Even in our example, the linear relation{" "}
        <Latex>{"(C_3 + C_4) \\cdot 1 - C_5 = 0"}</Latex> uses this idea.
      </p>

      <p>
        With columns ordered as{" "}
        <Latex>{"(1,\\; C_1,\\; C_2,\\; C_3,\\; C_4,\\; C_5)"}</Latex>, the
        three multiplicative gates give the concrete matrices:
      </p>

      <BlockMath>
        {
          "\\mathbf{L} = \\begin{bmatrix} 0 & 1 & 0 & 0 & 0 & 0 \\\\ 0 & 0 & 1 & 0 & 0 & 0 \\\\ 0 & 1 & 0 & 0 & 0 & 0 \\end{bmatrix}, \\quad \\mathbf{R} = \\begin{bmatrix} 0 & 1 & 0 & 0 & 0 & 0 \\\\ 0 & 1 & 0 & 0 & 0 & 0 \\\\ 0 & 1 & 0 & 0 & 0 & 0 \\end{bmatrix}, \\quad \\mathbf{O} = \\begin{bmatrix} 0 & 0 & 1 & 0 & 0 & 0 \\\\ 0 & 0 & 0 & 1 & 0 & 0 \\\\ 0 & 0 & 0 & 0 & 1 & 0 \\end{bmatrix}"
        }
      </BlockMath>

      <p>
        Each <strong>row</strong> corresponds to one multiplication gate, and
        each <strong>column</strong> corresponds to one witness entry. The
        addition gate still sits outside these three rows as the separate
        linear check <Latex>{"C_3 + C_4 = C_5"}</Latex>.
      </p>

      <p>
        Each multiplicative constraint becomes a row in{" "}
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

pub fn r1cs_demo() {
    let x = 3i64;
    let c2 = x * x;
    let c3 = c2 * x;
    let c4 = x * x;
    let c5 = c3 + c4;

    // c = [1, C1, C2, C3, C4, C5]
    let c = vec![1i64, x, c2, c3, c4, c5];

    // L, R, O matrices for the multiplicative constraints.
    // The addition gate is the separate linear relation:
    // (C3 + C4) * 1 = C5
    // Columns: [ 1,  C1, C2, C3, C4, C5 ]
    let l = vec![
        vec![0, 1, 0, 0, 0, 0], // Gate 1: left = C1
        vec![0, 0, 1, 0, 0, 0], // Gate 2: left = C2
        vec![0, 1, 0, 0, 0, 0], // Gate 3: left = C1
    ];
    let r = vec![
        vec![0, 1, 0, 0, 0, 0], // Gate 1: right = C1
        vec![0, 1, 0, 0, 0, 0], // Gate 2: right = C1
        vec![0, 1, 0, 0, 0, 0], // Gate 3: right = C1
    ];
    let o = vec![
        vec![0, 0, 1, 0, 0, 0], // Gate 1: output = C2
        vec![0, 0, 0, 1, 0, 0], // Gate 2: output = C3
        vec![0, 0, 0, 0, 1, 0], // Gate 3: output = C4
    ];

    println!("Witness c = {:?}", c);
    println!();

    let mut all_satisfied = true;
    for i in 0..3 {
        let lc = dot(&l[i], &c);
        let rc = dot(&r[i], &c);
        let oc = dot(&o[i], &c);
        let satisfied = lc * rc == oc;
        println!(
            "Gate {}: ({}) * ({}) = {} → {}",
            i + 1,
            lc,
            rc,
            oc,
            if satisfied { "satisfied" } else { "FAILED" }
        );
        if !satisfied {
            all_satisfied = false;
        }
    }

    let add_satisfied = c3 + c4 == c5;
    println!(
        "Gate 4: ({}) + ({}) = {} → {}",
        c3,
        c4,
        c5,
        if add_satisfied { "satisfied" } else { "FAILED" }
    );

    println!();
    if all_satisfied && add_satisfied {
        println!("All constraints satisfied! The witness is valid.");
    } else {
        println!("Some constraints failed — the witness is invalid.");
    }
}`}
        staticOutput={`Witness c = [1, 3, 9, 27, 9, 36]

Gate 1: (3) * (3) = 9 → satisfied
Gate 2: (9) * (3) = 27 → satisfied
Gate 3: (3) * (3) = 9 → satisfied
Gate 4: (27) + (9) = 36 → satisfied

All constraints satisfied! The witness is valid.`}
        readOnly
        label="module2 / r1cs_demo"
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

fn eval_poly_mod(coeffs: &[i64], x: i64) -> i64 {
    let mut result = 0i64;
    let mut power = 1i64;
    for &c in coeffs {
        result = (result + c * power).rem_euclid(P);
        power = (power * x).rem_euclid(P);
    }
    result
}

pub fn schwartz_zippel_demo() {
    // f(x) = (x-1)(x-2)(x-3) = x^3 - 6x^2 + 11x - 6
    let f = vec![-6i64, 11, -6, 1];

    // g(x) = same polynomial → f == g
    let g_equal = vec![-6i64, 11, -6, 1];

    // h(x) = x^3 - 6x^2 + 11x - 7 (differs only in constant term)
    let g_diff = vec![-7i64, 11, -6, 1];

    println!("=== Checking f == g (they ARE equal) ===");
    let mut agreements = 0;
    for s in 0..20 {
        let fs = eval_poly_mod(&f, s);
        let gs = eval_poly_mod(&g_equal, s);
        if fs == gs {
            agreements += 1;
        }
    }
    println!("Agreed at {}/20 random points (expected: 20/20)", agreements);

    println!("\\n=== Checking f == h (they are NOT equal) ===");
    let mut agreements2 = 0;
    for s in 0..20 {
        let fs = eval_poly_mod(&f, s);
        let hs = eval_poly_mod(&g_diff, s);
        if fs == hs {
            agreements2 += 1;
        }
    }
    println!("Agreed at {}/20 random points", agreements2);
    println!("(degree = 3, so at most 3 agreements expected over a large field)");
}`}
        staticOutput={`=== Checking f == g (they ARE equal) ===
Agreed at 20/20 random points (expected: 20/20)

=== Checking f == h (they are NOT equal) ===
Agreed at 0/20 random points
(degree = 3, so at most 3 agreements expected over a large field)`}
        readOnly
        label="module2 / schwartz_zippel_demo"
      />

      <hr />

      {/* ── 4. QAP ───────────────────────────────────────────────────── */}
      <h2>4. Quadratic Arithmetic Programs (QAP)</h2>

      <p>
        A <strong>Quadratic Arithmetic Program</strong> is the polynomial form
        of our R1CS. Instead of checking each gate one by one, we encode the
        whole system into a few polynomials and reduce correctness to a single{" "}
        <strong>divisibility check</strong>.
      </p>

      <p>
        This is the key compression step: many local circuit constraints become
        one global algebraic statement that we can later test at a secret
        random point.
      </p>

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

      <p>
        Here the <Latex>x</Latex> in <Latex>{"G(x)"}</Latex> is a{" "}
        <strong>formal polynomial variable</strong>, not the circuit input{" "}
        <Latex>x</Latex> from <Latex>{"y = x^3 + x^2"}</Latex>. We use the
        points <Latex>{"x = 1, 2, 3"}</Latex> to label the three multiplication
        gates, so evaluating a polynomial at one of these values means
        “look at that gate”.
      </p>

      <h3>Step 2 — Sub-Polynomials</h3>

      <p>
        For each wire <Latex>{"C_i"}</Latex>, define sub-polynomials by their
        values at each gate index:
      </p>

      <p>
        The index <Latex>i</Latex> tells us <strong>which witness wire</strong>{" "}
        we are talking about. The argument <Latex>x</Latex> tells us{" "}
        <strong>which gate position</strong> we are querying. Concretely:
      </p>

      <p>
        <Latex>{"L_i(k)"}</Latex> is the coefficient of wire{" "}
        <Latex>{"C_i"}</Latex> on the <strong>left input</strong> of gate{" "}
        <Latex>k</Latex>, <Latex>{"R_i(k)"}</Latex> is its coefficient on the{" "}
        <strong>right input</strong>, and <Latex>{"O_i(k)"}</Latex> is its
        coefficient on the <strong>output</strong>.
      </p>

      <p>
        For example, <Latex>{"L_1"}</Latex> has values{" "}
        <Latex>{"(1, 0, 1)"}</Latex> because wire <Latex>{"C_1"}</Latex>{" "}
        appears on the left side of gates 1 and 3, but not gate 2. Likewise,
        <Latex>{"O_3"}</Latex> has values <Latex>{"(0, 1, 0)"}</Latex> because
        wire <Latex>{"C_3"}</Latex> is the output of gate 2 only.
      </p>

      <p>
        This is exactly the link with the R1CS matrices: each sub-polynomial is
        obtained from <strong>one column</strong> of{" "}
        <Latex>{"\\mathbf{L}, \\mathbf{R}, \\mathbf{O}"}</Latex>. For instance,
        the <Latex>{"C_1"}</Latex> column of <Latex>{"\\mathbf{L}"}</Latex> is{" "}
        <Latex>{"(1, 0, 1)"}</Latex>, so interpolating those three gate values
        gives <Latex>{"L_1(x)"}</Latex>. The <Latex>{"C_3"}</Latex> column of{" "}
        <Latex>{"\\mathbf{O}"}</Latex> is <Latex>{"(0, 1, 0)"}</Latex>, so it
        becomes <Latex>{"O_3(x)"}</Latex>.
      </p>

      <p>
        So the QAP is not inventing new information: it is just turning each
        relevant <strong>matrix column</strong> into a polynomial that can be
        evaluated at gate positions. Columns that are all zero correspond to the
        zero polynomial and are usually omitted from the notation.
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
        These are the <strong>combined</strong> polynomials for one specific
        witness. When we plug in a gate index <Latex>k</Latex>, they recover
        the three linear forms of that gate:
      </p>

      <BlockMath>
        {"L(k) = \\sum_i C_i L_i(k), \\quad R(k) = \\sum_i C_i R_i(k), \\quad O(k) = \\sum_i C_i O_i(k)"}
      </BlockMath>

      <p>
        If all constraints are satisfied, then{" "}
        <Latex>{"W(k) = L(k) \\cdot R(k) - O(k) = 0"}</Latex> for every
        gate <Latex>k</Latex>, so <Latex>{"G(x)"}</Latex> divides{" "}
        <Latex>{"W(x)"}</Latex>:
      </p>

      <p>
        Why does vanishing at the same points imply divisibility? By the{" "}
        <strong>factor theorem</strong>, if <Latex>{"W(1) = 0"}</Latex> then{" "}
        <Latex>{"(x-1)"}</Latex> is a factor of <Latex>{"W(x)"}</Latex>. The
        same holds for <Latex>{"x = 2"}</Latex> and <Latex>{"x = 3"}</Latex>.
        Since these are distinct roots, all three linear factors multiply
        together, so:
      </p>

      <BlockMath>
        {"W(1)=W(2)=W(3)=0 \\;\\Longrightarrow\\; (x-1)(x-2)(x-3) \\mid W(x)"}
      </BlockMath>

      <p>
        That is exactly why the target polynomial{" "}
        <Latex>{"G(x) = (x-1)(x-2)(x-3)"}</Latex> is chosen this way: it
        collects the gate roots into a single polynomial. If{" "}
        <Latex>{"G(x)"}</Latex> divides <Latex>{"W(x)"}</Latex>, then{" "}
        <Latex>{"W(x)"}</Latex> automatically vanishes at every gate position.
      </p>

      <BlockMath>{"W(x) = G(x) \\cdot H(x)"}</BlockMath>

      <p>
        Now we can separate what is <strong>public</strong> from what is{" "}
        <strong>private</strong>. The circuit structure, the gate indices, the
        target polynomial <Latex>{"G(x)"}</Latex>, and the sub-polynomials{" "}
        <Latex>{"L_i(x), R_i(x), O_i(x)"}</Latex> are fixed entirely by the
        circuit, so they are public and known by everyone.
      </p>

      <p>
        By contrast, the combined polynomials{" "}
        <Latex>{"L(x), R(x), O(x), W(x), H(x)"}</Latex> depend on the actual
        witness values used by the prover. In our example, the circuit and the
        public input/output <Latex>{"x"}</Latex> and <Latex>{"y"}</Latex> are
        known, while intermediate values like <Latex>{"C_2, C_3, C_4"}</Latex>{" "}
        remain private.
      </p>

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
use ark_ff::{One, Zero};
use ark_poly::{
    polynomial::univariate::DensePolynomial,
    univariate::DenseOrSparsePolynomial,
    DenseUVPolynomial, Polynomial,
};
use module1::lagrange_interpolate;

fn scale_poly(p: &DensePolynomial<Fr>, s: Fr) -> DensePolynomial<Fr> {
    DensePolynomial::from_coefficients_vec(p.coeffs.iter().map(|c| *c * s).collect())
}

fn add_polys(a: &DensePolynomial<Fr>, b: &DensePolynomial<Fr>) -> DensePolynomial<Fr> {
    a + b
}

pub fn qap_demo() {
    // Gate indices as field elements: gates numbered 1, 2, 3
    let gate_xs: Vec<Fr> = (1u64..=3).map(Fr::from).collect();

    // ── Sub-polynomials for each wire ─────────────────────────────────────────
    // Wires: C1=x, C2=x^2, C3=x^3, C4=x^2, C5=x^3+x^2
    // Gates: 1: C1*C1->C2,  2: C2*C1->C3,  3: C1*C1->C4
    let l1 = lagrange_interpolate(&gate_xs, &[Fr::from(1u64), Fr::from(0u64), Fr::from(1u64)]);
    let l2 = lagrange_interpolate(&gate_xs, &[Fr::from(0u64), Fr::from(1u64), Fr::from(0u64)]);
    let r1 = lagrange_interpolate(&gate_xs, &[Fr::from(1u64), Fr::from(1u64), Fr::from(1u64)]);
    let o2 = lagrange_interpolate(&gate_xs, &[Fr::from(1u64), Fr::from(0u64), Fr::from(0u64)]);
    let o3 = lagrange_interpolate(&gate_xs, &[Fr::from(0u64), Fr::from(1u64), Fr::from(0u64)]);
    let o4 = lagrange_interpolate(&gate_xs, &[Fr::from(0u64), Fr::from(0u64), Fr::from(1u64)]);

    println!("Sub-polynomials computed via Lagrange interpolation.");
    println!("L1 degree = {}", l1.degree());
    println!("R1 degree = {}", r1.degree());
    println!("O2 degree = {}", o2.degree());

    // ── Wire values for x = 3 ──────────────────────────────────────────────────
    let x_val = Fr::from(3u64);
    let c1: Fr = x_val;
    let c2: Fr = c1 * c1;
    let c3: Fr = c2 * c1;
    let c4: Fr = c1 * c1;
    let c5: Fr = c3 + c4;

    println!("Wire values for x = 3:");
    println!("  C1 = {:?}", c1);
    println!("  C2 = {:?}", c2);
    println!("  C3 = {:?}", c3);
    println!("  C4 = {:?}", c4);
    println!("  C5 = {:?} (expected {})", c5, 3i64.pow(3) + 3i64.pow(2));

    // ── Build L(x), R(x), O(x) ─────────────────────────────────────────────────
    let l_poly = add_polys(&scale_poly(&l1, c1), &scale_poly(&l2, c2));
    let r_poly = scale_poly(&r1, c1);
    let o_poly = add_polys(
        &add_polys(&scale_poly(&o2, c2), &scale_poly(&o3, c3)),
        &scale_poly(&o4, c4),
    );

    // ── Verify L * R = O at each gate ──────────────────────────────────────────
    for (k, &gx) in gate_xs.iter().enumerate() {
        let l_at_k = l_poly.evaluate(&gx);
        let r_at_k = r_poly.evaluate(&gx);
        let o_at_k = o_poly.evaluate(&gx);
        let check = l_at_k * r_at_k == o_at_k;
        println!(
            "Gate {}: L={:?} * R={:?} = O={:?} → {}",
            k + 1, l_at_k, r_at_k, o_at_k, if check { "✓" } else { "✗" }
        );
    }

    // ── Build W(x) = L(x)*R(x) - O(x) and check divisibility by G(x) ──────────
    let lr_poly = &l_poly * &r_poly;
    let neg_o: DensePolynomial<Fr> = DensePolynomial::from_coefficients_vec(
        o_poly.coeffs.iter().map(|c| -*c).collect(),
    );
    let w_poly = &lr_poly + &neg_o;

    // G(x) = (x-1)(x-2)(x-3)
    let g1 = DensePolynomial::from_coefficients_vec(vec![-Fr::from(1u64), Fr::one()]);
    let g2 = DensePolynomial::from_coefficients_vec(vec![-Fr::from(2u64), Fr::one()]);
    let g3 = DensePolynomial::from_coefficients_vec(vec![-Fr::from(3u64), Fr::one()]);
    let g_poly = &(&g1 * &g2) * &g3;

    let (h_poly, remainder) = DenseOrSparsePolynomial::from(w_poly.clone())
        .divide_with_q_and_r(&DenseOrSparsePolynomial::from(g_poly.clone()))
        .expect("Division failed");

    println!("W(x) degree = {}", w_poly.degree());
    println!("G(x) degree = {}", g_poly.degree());
    println!("H(x) degree = {}", h_poly.degree());

    let is_divisible = remainder.coeffs.iter().all(|c| c.is_zero());
    if is_divisible {
        println!("\\n✓ W(x) is exactly divisible by G(x).");
        println!("  This confirms the witness (C1..C5) satisfies all constraints!");
    } else {
        println!("\\n✗ W(x) is NOT divisible by G(x). The witness is invalid.");
    }
}`}
        staticOutput={`Sub-polynomials computed via Lagrange interpolation.
L1 degree = 2
R1 degree = 0
O2 degree = 2
Wire values for x = 3:
  C1 = BigInt([3, 0, 0, 0])
  C2 = BigInt([9, 0, 0, 0])
  C3 = BigInt([27, 0, 0, 0])
  C4 = BigInt([9, 0, 0, 0])
  C5 = BigInt([36, 0, 0, 0]) (expected 36)
Gate 1: L=BigInt([3, 0, 0, 0]) * R=BigInt([3, 0, 0, 0]) = O=BigInt([9, 0, 0, 0]) → ✓
Gate 2: L=BigInt([9, 0, 0, 0]) * R=BigInt([3, 0, 0, 0]) = O=BigInt([27, 0, 0, 0]) → ✓
Gate 3: L=BigInt([3, 0, 0, 0]) * R=BigInt([3, 0, 0, 0]) = O=BigInt([9, 0, 0, 0]) → ✓
W(x) degree = 0
G(x) degree = 3
H(x) degree = 0

✓ W(x) is exactly divisible by G(x).
  This confirms the witness (C1..C5) satisfies all constraints!`}
        readOnly
        label="module2 / qap_demo (arkworks)"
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

      <h3>Try it yourself — build your own circuit</h3>
      <p>
        Now that the QAP construction is on the table, you can play with the
        circuit directly. Pick an input <Latex>{"x"}</Latex>, add gates, and
        watch the <strong>witness</strong> and the resulting{" "}
        <Latex>{"L(\\tau), R(\\tau), O(\\tau), W(\\tau)"}</Latex> polynomials
        update in real time.
      </p>

      <CircuitBuilder />

      <hr />

      {/* ── 5. Encrypted Arithmetic ──────────────────────────────────── */}
      <h2>5. Knowledge of Exponent &amp; Encrypted Arithmetic</h2>

      <p>
        Up to now, our QAP check has been completely <strong>in the clear</strong>.
        Philip and Veronica can both talk about{" "}
        <Latex>{"L(s), R(s), O(s), H(s)"}</Latex> as ordinary field elements.
        But a real proof system cannot simply reveal all of these values,
        because they are built from the prover&apos;s private witness.
      </p>

      <p>
        The next step is therefore cryptographic: keep the same algebraic check,
        but hide the values inside group elements so Veronica can verify
        correctness <strong>without learning the witness</strong>. This is where
        knowledge of exponent and pairings enter the picture.
      </p>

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
        Here <strong>Veronica is the verifier</strong> and{" "}
        <strong>Philip is the prover</strong>. Veronica samples a secret{" "}
        <Latex>{"\\alpha"}</Latex> that only she knows. For each public circuit
        term, she gives Philip two encrypted versions: the plain one{" "}
        <Latex>{"g^{L_i(s)}"}</Latex> and the{" "}
        <Latex>{"\\alpha"}</Latex>-tagged one{" "}
        <Latex>{"g^{\\alpha L_i(s)}"}</Latex>.
      </p>

      <p>
        Philip then combines these public encodings using his private witness
        coefficients, producing both <Latex>{"g^{L(s)}"}</Latex> and{" "}
        <Latex>{"g^{\\alpha L(s)}"}</Latex>. The key point is that Philip never
        learns <Latex>{"\\alpha"}</Latex> itself: he only sees encodings that
        already contain it in the exponent.
      </p>

      <p>
        The knowledge-of-exponent assumption says, informally, that if the
        prover can output a pair with the correct hidden{" "}
        <Latex>{"\\alpha"}</Latex>-relation, then he must have actually built it
        from Veronica&apos;s provided pieces rather than forged it from scratch.
        In other words, Philip cannot fake the{" "}
        <Latex>{"g^{\\alpha L(s)}"}</Latex> part unless he uses the same witness
        combination as in <Latex>{"g^{L(s)}"}</Latex>.
      </p>

      <blockquote>
        <p>
          <strong>Intuition:</strong> Veronica&apos;s secret{" "}
          <Latex>{"\\alpha"}</Latex> acts like a hidden watermark chosen by the
          verifier. If the prover combines the public encodings honestly, the
          watermark is preserved in the second term. If he tries to cheat, he
          does not know <Latex>{"\\alpha"}</Latex>, so he cannot reproduce that
          same hidden relation.
        </p>
      </blockquote>

      <h3>Encrypted Multiplication via Pairings</h3>

      <p>
        Pairings solve the final piece: multiplying two encrypted values.
      </p>

      <BlockMath>{"e(g^a, g^b) = j^{ab}"}</BlockMath>

      <p>
        Recall the plain QAP identity we want to verify at the secret point{" "}
        <Latex>s</Latex>:
      </p>

      <BlockMath>{"L(s) \\cdot R(s) = O(s) + G(s) \\cdot H(s)"}</BlockMath>

      <p>
        If these values were public, Veronica could check that equation
        directly. But they are hidden inside group elements such as{" "}
        <Latex>{"g^{L(s)}"}</Latex> and <Latex>{"g^{R(s)}"}</Latex>. Pairings
        let her recover the <strong>product in the exponent</strong>, while
        ordinary group multiplication lets her add exponents on the right-hand
        side.
      </p>

      <p>
        So the verifier checks the <strong>encrypted version</strong> of the
        same identity:
      </p>

      <BlockMath>
        {
          "e(g^{L(s)}, g^{R(s)}) = e(g, g^{O(s)}) \\cdot e(g^{G(s)}, g^{H(s)})"
        }
      </BlockMath>

      <p>
        The left-hand side encodes <Latex>{"L(s)R(s)"}</Latex>. The right-hand
        side encodes <Latex>{"O(s)"}</Latex> and{" "}
        <Latex>{"G(s)H(s)"}</Latex>, whose exponents add together. So this
        pairing equation is exactly the hidden form of{" "}
        <Latex>{"L(s)R(s) = O(s) + G(s)H(s)"}</Latex>.
      </p>

      <p>
        Veronica checks this using only encrypted values — she never sees{" "}
        <Latex>{"L(s), R(s), O(s)"}</Latex>, or <Latex>{"H(s)"}</Latex> in
        the clear.
      </p>

      <CodeCell
        code={`use ark_bls12_381::{Bls12_381, Fr, G1Projective as G1, G2Projective as G2};
use ark_ec::{pairing::Pairing, Group};
use ark_std::{test_rng, UniformRand};

pub fn pairing_demo() {
    let mut rng = test_rng();

    let g1 = G1::generator();
    let g2 = G2::generator();

    let a: Fr = Fr::rand(&mut rng);
    let b: Fr = Fr::rand(&mut rng);

    let ag1 = g1 * a;
    let bg2 = g2 * b;
    let abg1 = g1 * (a * b);

    let lhs = Bls12_381::pairing(ag1, bg2);
    let rhs = Bls12_381::pairing(abg1, g2);

    println!("e(a·G1, b·G2) == e(ab·G1, G2) : {}", lhs == rhs);
    println!("\\nBilinearity confirmed: the pairing multiplies values in the exponent.");
    println!("This is what makes the final divisibility check possible.");
}`}
        staticOutput={`e(a·G1, b·G2) == e(ab·G1, G2) : true

Bilinearity confirmed: the pairing multiplies values in the exponent.
This is what makes the final divisibility check possible.`}
        readOnly
        label="module2 / pairing_demo (arkworks)"
      />

      <hr />

      {/* ── 6. Exercise ─────────────────────────────────────────────── */}
      <h2>6. Exercise: Build a QAP from Scratch</h2>

      <p>
        Now it&apos;s your turn. Build a QAP for the simplest possible circuit
        — a single multiplication <Latex>{"z = a \\cdot b"}</Latex> with{" "}
        <Latex>{"a = 4, b = 5, z = 20"}</Latex>. Only one multiplication gate
        means the target polynomial is just{" "}
        <Latex>{"G(x) = (x - 1)"}</Latex>, and each sub-polynomial is a
        constant. The reference solution below checks divisibility and then
        verifies <Latex>{"W(s) = G(s) \\cdot H(s)"}</Latex> at a random
        Schwartz–Zippel point <Latex>s</Latex>:
      </p>

      <CodeCell
        code={`use ark_bls12_381::Fr;
use ark_ff::{One, Zero};
use ark_poly::{
    polynomial::univariate::DensePolynomial,
    univariate::DenseOrSparsePolynomial,
    DenseUVPolynomial, Polynomial,
};
use ark_std::{test_rng, UniformRand};

fn scale_poly(p: &DensePolynomial<Fr>, s: Fr) -> DensePolynomial<Fr> {
    DensePolynomial::from_coefficients_vec(p.coeffs.iter().map(|c| *c * s).collect())
}

/// Build a QAP for the circuit z = a * b with a=4, b=5, z=20.
/// Witness vector: c = [1, C1=a, C2=b, C3=z]. One gate: C1 * C2 = C3.
pub fn exercise() {
    // Task 1: witness values
    let _c0 = Fr::one();
    let c1 = Fr::from(4u64);
    let c2 = Fr::from(5u64);
    let c3 = c1 * c2; // z = a * b = 20

    // Task 2: sub-polynomials (one gate at index 1 → each is a constant polynomial)
    let l1 = DensePolynomial::from_coefficients_vec(vec![Fr::one()]);
    let r2 = DensePolynomial::from_coefficients_vec(vec![Fr::one()]);
    let o3 = DensePolynomial::from_coefficients_vec(vec![Fr::one()]);

    // Task 3: L(x) = C1*L1(x), R(x) = C2*R2(x), O(x) = C3*O3(x)
    let l_poly = scale_poly(&l1, c1);
    let r_poly = scale_poly(&r2, c2);
    let o_poly = scale_poly(&o3, c3);

    // Task 4: W(x) = L(x)*R(x) - O(x),  G(x) = (x - 1)
    let neg_o: DensePolynomial<Fr> = DensePolynomial::from_coefficients_vec(
        o_poly.coeffs.iter().map(|c| -*c).collect(),
    );
    let w_poly: DensePolynomial<Fr> = &(&l_poly * &r_poly) + &neg_o;
    let g_poly = DensePolynomial::from_coefficients_vec(vec![-Fr::one(), Fr::one()]);

    let (h_poly, remainder) = DenseOrSparsePolynomial::from(w_poly.clone())
        .divide_with_q_and_r(&DenseOrSparsePolynomial::from(g_poly.clone()))
        .unwrap();

    let is_divisible = remainder.coeffs.iter().all(|c| c.is_zero());
    assert!(is_divisible, "W(x) should be divisible by G(x)!");
    println!("Task 4 ✓  W(x) is divisible by G(x)");

    // Task 5: Schwartz-Zippel check at a random point s
    let mut rng = test_rng();
    let s = Fr::rand(&mut rng);

    let ws = w_poly.evaluate(&s);
    let gs = g_poly.evaluate(&s);
    let hs = h_poly.evaluate(&s);

    assert_eq!(ws, gs * hs, "Schwartz-Zippel check failed!");
    println!("Task 5 ✓  W(s) = G(s) * H(s) at a random point s");
    println!("\\nAll tasks complete! You have built a QAP from scratch.");
}`}
        staticOutput={`Task 4 ✓  W(x) is divisible by G(x)
Task 5 ✓  W(s) = G(s) * H(s) at a random point s

All tasks complete! You have built a QAP from scratch.`}
        readOnly
        label="module2 / exercise (arkworks)"
      />

      <p>
        With the QAP and pairing-based checks in place, we are ready to turn
        this into a full zkSNARK. In the next module we add{" "}
        <strong>trusted setup</strong>,{" "}
        <strong>zero-knowledge blinding</strong>, and the full{" "}
        <strong>Groth16 verification equation</strong> on BLS12-381.
      </p>
    </LessonLayout>
  );
}
