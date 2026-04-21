import { LessonLayout } from "@/components/lesson-layout";
import { Latex, BlockMath } from "@/components/latex";
import { CodeCell } from "@/components/code-cell";

export default function Module3() {
  return (
    <LessonLayout
      moduleTitle="zkSNARKs 101"
      lessonTitle="From SARK to zk-SNARK: Groth16 End-to-End"
      lessonIndex={3}
      totalLessons={3}
      duration="4 hours"
      prevHref="/modules/zksnarks-101/2"
      prevLabel="Module 2: From Computation to Polynomials"
      nextHref="/modules/zksnarks-101"
      nextLabel="Back to zkSNARKs 101 overview"
    >
      <p>
        In Module 2 we saw that satisfying an R1CS reduces to a single
        polynomial identity{" "}
        <Latex>{"L(x) \\cdot R(x) - O(x) = G(x) \\cdot H(x)"}</Latex>, and that
        pairings let us check such an identity on encrypted values.
      </p>
      <p>
        That gave us a <strong>SARK</strong>: a succinct, non-interactive,
        sound argument of knowledge — but not yet zero-knowledge, and not
        really efficient. In this module we close all three gaps and build a
        full, working <strong>Groth16</strong> prover and verifier in Rust.
      </p>

      <blockquote>
        <p>
          <strong>Mental model.</strong> Groth16 has three phases. First, setup
          builds an encrypted lookup table for one fixed circuit. Then the
          prover combines that table with a private witness to form a proof.
          Finally, the verifier checks one pairing equation using only public
          data. The rest of this module just makes those three sentences
          precise.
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

      <p>
        We&apos;ll follow three steps:
      </p>
      <ol>
        <li>
          <strong>Trusted setup</strong> — sample one secret evaluation point
          and a few extra random setup scalars (called{" "}
          <strong>blinders</strong>), publish encrypted evaluations (the
          Structured Reference String), then throw the secrets away.
        </li>
        <li>
          <strong>Zero-knowledge blinding</strong> — randomize every proof with
          fresh per-proof values <Latex>{"r, s"}</Latex> so two proofs of the
          same witness look completely different.
        </li>
        <li>
          <strong>Groth16 verification</strong> — one pairing equation checks
          correctness, knowledge-soundness, and zero-knowledge all at once.
        </li>
      </ol>

      <blockquote>
        <p>
          <strong>Running example.</strong> We keep the circuit{" "}
          <Latex>{"y = x^3 + x^2"}</Latex> from Module 2, so you can trace
          every cell against wire values <Latex>{"x = 3"}</Latex>,{" "}
          <Latex>{"y = 36"}</Latex> that you already know by heart.
        </p>
      </blockquote>

      <hr />

      {/* ── 1. Trusted Setup ───────────────────────────────────────────── */}
      <h2>1. Trusted Setup &amp; the Structured Reference String</h2>

      <p>
        <strong>Goal of this section:</strong> turn the public QAP data of the
        circuit into reusable encrypted material. After setup, the prover will
        no longer manipulate plain values like <Latex>{"L_i(\\tau)"}</Latex> or{" "}
        <Latex>{"R_i(\\tau)"}</Latex> directly; it will only combine their
        encoded versions from the SRS.
      </p>

      <p>
        The verifier cannot see the secret witness, but she needs a way to
        evaluate the QAP polynomials at a secret point{" "}
        <Latex>\tau</Latex>. The trick: let a trusted setup party sample{" "}
        <Latex>\tau</Latex> together with blinding scalars{" "}
        <Latex>\alpha</Latex>, <Latex>\beta</Latex>, <Latex>\gamma</Latex>,{" "}
        <Latex>\delta</Latex>, publish encrypted evaluations, and then{" "}
        <strong>destroy</strong> the secrets. Anything published lives on an
        elliptic curve, so no one can recover the underlying scalars.
      </p>

      <p>
        This <Latex>{"\\tau"}</Latex> is the same kind of hidden evaluation
        point that we called <Latex>{"s"}</Latex> in Module 2. We rename it here
        only to avoid a clash with the later Groth16 blinding scalar{" "}
        <Latex>{"s"}</Latex> used in the proof itself.
      </p>

      <p>
        These setup secrets appear all at once, so it helps to separate their
        roles before looking at the SRS itself. None of them belong to the
        prover&apos;s witness or the verifier&apos;s public input: they exist only
        during setup and are discarded afterwards.
      </p>

      <p>
        A <strong>blinder</strong> is just an extra random secret scalar added
        for cryptographic reasons, not because the original circuit needs it.
        The computation <Latex>{"y = x^3 + x^2"}</Latex> does not involve{" "}
        <Latex>{"\\alpha, \\beta, \\gamma, \\delta"}</Latex> at all. These
        values are introduced by the setup to hide structure, separate public
        from private terms, and prevent the prover from mixing pieces of the
        proof in invalid ways.
      </p>

      <table>
        <thead>
          <tr>
            <th>Secret</th>
            <th>Role</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <Latex>{"\\tau"}</Latex>
            </td>
            <td>
              The secret evaluation point for the QAP. This is the same hidden
              point as Module 2&apos;s <Latex>{"s"}</Latex>; we write{" "}
              <Latex>{"\\tau"}</Latex> here so it does not collide with the
              later proof-randomness scalar <Latex>{"s"}</Latex>.
            </td>
          </tr>
          <tr>
            <td>
              <Latex>{"\\alpha, \\beta"}</Latex>
            </td>
            <td>
              Extra setup trapdoors that tie the prover&apos;s encrypted linear
              combinations to the expected left/right QAP structure. They are part
              of the knowledge-soundness machinery.
            </td>
          </tr>
          <tr>
            <td>
              <Latex>{"\\gamma"}</Latex>
            </td>
            <td>
              Separates the <strong>public-input</strong> contribution from the
              rest. This is why verifier-side terms use{" "}
              <Latex>{"K_i(\\tau)/\\gamma"}</Latex>.
            </td>
          </tr>
          <tr>
            <td>
              <Latex>{"\\delta"}</Latex>
            </td>
            <td>
              Blinds the prover-only terms, including the private witness part
              and the quotient/H-query. This keeps the proof well-formed without
              exposing the witness directly.
            </td>
          </tr>
        </tbody>
      </table>

      <h3>What the SRS contains</h3>
      <p>
        The SRS is much easier to read as a few <strong>families of published
        curve points</strong> rather than as one giant formula. For our QAP, the
        setup publishes:
      </p>

      <p>
        Before reading the table, here is the notation. Writing{" "}
        <Latex>{"[u]_1"}</Latex> means “encode the scalar <Latex>u</Latex> as a
        point in the first curve group <Latex>{"G_1"}</Latex>,” and{" "}
        <Latex>{"[u]_2"}</Latex> means the same in{" "}
        <Latex>{"G_2"}</Latex>. Concretely:
      </p>

      <BlockMath>{"[u]_1 = u \\cdot G_1, \\quad [u]_2 = u \\cdot G_2"}</BlockMath>

      <p>
        So <Latex>{"[L_i(\\tau)]_1"}</Latex> is <strong>not</strong> the plain
        scalar <Latex>{"L_i(\\tau)"}</Latex>; it is that value hidden inside a
        group element. The index <Latex>i</Latex> ranges over wires of the
        circuit, and braces such as <Latex>{"\\{[L_i(\\tau)]_1\\}"}</Latex>{" "}
        mean “the whole family of such encodings for every wire.”
      </p>

      <table>
        <thead>
          <tr>
            <th>Family</th>
            <th>Published elements</th>
            <th>Why they matter</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Setup constants</td>
            <td>
              <Latex>{"[\\alpha]_1, [\\beta]_{1,2}, [\\gamma]_2, [\\delta]_{1,2}"}</Latex>
            </td>
            <td>
              These are the encrypted versions of the setup secrets themselves.
            </td>
          </tr>
          <tr>
            <td>Selector queries</td>
            <td>
              <Latex>{"\\{[L_i(\\tau)]_1\\}, \\{[R_i(\\tau)]_{1,2}\\}"}</Latex>
            </td>
            <td>
              They let the prover and verifier assemble{" "}
              <Latex>{"L(\\tau)"}</Latex> and <Latex>{"R(\\tau)"}</Latex> from
              witness coefficients.
            </td>
          </tr>
          <tr>
            <td>Public-input queries</td>
            <td>
              <Latex>{"\\{[K_i(\\tau)/\\gamma]_1\\}"}</Latex>
            </td>
            <td>
              These are the terms the verifier can safely use for the public
              wires only.
            </td>
          </tr>
          <tr>
            <td>Private-witness queries</td>
            <td>
              <Latex>{"\\{[K_i(\\tau)/\\delta]_1\\}"}</Latex>
            </td>
            <td>
              These are the corresponding prover-only terms for the private
              witness wires.
            </td>
          </tr>
          <tr>
            <td>H-query</td>
            <td>
              <Latex>{"\\{[\\tau^k G(\\tau)/\\delta]_1\\}"}</Latex>
            </td>
            <td>
              This lets the prover encode the quotient polynomial{" "}
              <Latex>{"H(x)"}</Latex> in the exponent.
            </td>
          </tr>
        </tbody>
      </table>

      <p>
        The only new composite term here is{" "}
        <Latex>{"K_i(\\tau) = \\beta L_i(\\tau) + \\alpha R_i(\\tau) + O_i(\\tau)"}</Latex>.
        It packages together the three selector families into the combination
        Groth16 needs later in the proof.
      </p>

      <blockquote>
        <p>
          <strong>Mental picture.</strong> The SRS is an encrypted lookup table
          for this circuit. It lets the prover recover exactly the encoded
          quantities needed at the hidden point <Latex>{"\\tau"}</Latex>,
          without ever learning <Latex>{"\\tau"}</Latex> itself.
        </p>
      </blockquote>

      <p>
        The verification key is a small subset:{" "}
        <Latex>{"([\\alpha]_1, [\\beta]_2, [\\gamma]_2, [\\delta]_2, \\{[K_i(\\tau)/\\gamma]_1\\})"}</Latex>.
        The proving key contains everything else.
      </p>

      <CodeCell
        code={`use ark_bls12_381::{Bls12_381, Fr, G1Projective as G1, G2Projective as G2};
use ark_ec::Group;
use ark_ff::{Field, One, Zero};
use ark_std::{test_rng, UniformRand};

pub fn setup() -> (ProvingKey, VerificationKey) {
    let mut rng = test_rng();
    let tau   = sample_nonzero(&mut rng);
    let alpha = sample_nonzero(&mut rng);
    let beta  = sample_nonzero(&mut rng);
    let gamma = sample_nonzero(&mut rng);
    let delta = sample_nonzero(&mut rng);

    let (l_i, r_i, o_i, g_poly) = selector_polys();
    let tau_powers: Vec<Fr> = (0..=1usize)
        .scan(Fr::one(), |state, _| {
            let current = *state;
            *state *= tau;
            Some(current)
        })
        .collect();

    let l_tau: Vec<Fr> = l_i.iter().map(|p| p.evaluate(&tau)).collect();
    let r_tau: Vec<Fr> = r_i.iter().map(|p| p.evaluate(&tau)).collect();
    let o_tau: Vec<Fr> = o_i.iter().map(|p| p.evaluate(&tau)).collect();
    let gamma_inv = gamma.inverse().unwrap();
    let delta_inv = delta.inverse().unwrap();
    let g_tau = g_poly.evaluate(&tau);

    // K_i(τ) = β L_i(τ) + α R_i(τ) + O_i(τ)
    let k_tau: Vec<Fr> = l_tau.iter().zip(r_tau.iter()).zip(o_tau.iter())
        .map(|((lv, rv), ov)| beta * *lv + alpha * *rv + *ov)
        .collect();

    let pk = ProvingKey {
        alpha_g1: G1::generator() * alpha,
        beta_g1:  G1::generator() * beta,
        beta_g2:  G2::generator() * beta,
        gamma_g2: G2::generator() * gamma,
        delta_g1: G1::generator() * delta,
        delta_g2: G2::generator() * delta,
        l_tau_g1: l_tau.iter().map(|v| G1::generator() * *v).collect(),
        r_tau_g1: r_tau.iter().map(|v| G1::generator() * *v).collect(),
        r_tau_g2: r_tau.iter().map(|v| G2::generator() * *v).collect(),
        k_private_over_delta: k_tau[2..].iter()
            .map(|v| G1::generator() * (*v * delta_inv)).collect(),
        h_query_g1: tau_powers.iter()
            .map(|p| G1::generator() * (*p * g_tau * delta_inv)).collect(),
        k_public_over_gamma: k_tau[..2].iter()
            .map(|v| G1::generator() * (*v * gamma_inv)).collect(),
    };

    let vk = VerificationKey {
        alpha_g1: pk.alpha_g1,
        beta_g2:  pk.beta_g2,
        gamma_g2: pk.gamma_g2,
        delta_g2: pk.delta_g2,
        ic:       pk.k_public_over_gamma.clone(),
    };

    // Toxic waste (tau, alpha, beta, gamma, delta) goes out of scope here
    // — it never leaves setup(). In production this is a multi-party ceremony.
    (pk, vk)
}

pub fn setup_demo() {
    let (pk, vk) = setup();
    println!("Using pairing-friendly curve: {}", core::any::type_name::<Bls12_381>());
    println!("Trusted setup complete for y = x^3 + x^2.");
    println!("  selector queries in G1: L={} R={} H={}",
        pk.l_tau_g1.len(), pk.r_tau_g1.len(), pk.h_query_g1.len());
    println!("  selector queries in G2: R={}", pk.r_tau_g2.len());
    println!("  public IC elements: {}", vk.ic.len());
    println!("  private K/delta terms: {}", pk.k_private_over_delta.len());
    println!("  toxic waste sampled, used, and discarded inside setup().");
}`}
        staticOutput={`Using pairing-friendly curve: ark_ec::models::bls12::Bls12<ark_bls12_381::curves::Config>
Trusted setup complete for y = x^3 + x^2.
  selector queries in G1: L=5 R=5 H=2
  selector queries in G2: R=5
  public IC elements: 2
  private K/delta terms: 3
  toxic waste sampled, used, and discarded inside setup().`}
        readOnly
        label="module3 / setup_demo (arkworks, BLS12-381)"
      />

      <blockquote>
        <p>
          <strong>Why the division by <Latex>\gamma</Latex> and{" "}
          <Latex>\delta</Latex>?</strong> These extra blinders <em>lock</em>{" "}
          the prover into combining proving-key terms in exactly the right
          way. Multiplying two encrypted factors in the pairing equation
          reintroduces the scalars, which only cancel if the prover used the
          advertised decomposition — otherwise verification fails.
        </p>
      </blockquote>

      <hr />

      {/* ── 2. Wire Layout & QAP recap ─────────────────────────────────── */}
      <h2>2. Wire Layout and the QAP Recap</h2>

      <p>
        Now that setup has published the encrypted queries, what does the
        prover actually plug into them? Only two things matter: which wires are
        public versus private, and the quotient polynomial{" "}
        <Latex>{"H(x)"}</Latex> witnessing that the QAP identity really holds.
      </p>

      <p>
        Groth16 separates <strong>public</strong> wires (the verifier sees
        them) from <strong>private</strong> wires (the prover keeps them
        secret). For <Latex>{"y = x^3 + x^2"}</Latex> the natural split is:
      </p>

      <table>
        <thead>
          <tr>
            <th>Index</th>
            <th>Wire</th>
            <th>Visibility</th>
            <th>Value at x = 3</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>0</td>
            <td>
              <Latex>1</Latex> (constant)
            </td>
            <td>public</td>
            <td>1</td>
          </tr>
          <tr>
            <td>1</td>
            <td>
              <Latex>y</Latex> (output)
            </td>
            <td>public</td>
            <td>36</td>
          </tr>
          <tr>
            <td>2</td>
            <td>
              <Latex>x</Latex> (secret input)
            </td>
            <td>private</td>
            <td>3</td>
          </tr>
          <tr>
            <td>3</td>
            <td>
              <Latex>{"x^2"}</Latex>
            </td>
            <td>private</td>
            <td>9</td>
          </tr>
          <tr>
            <td>4</td>
            <td>
              <Latex>{"x^3"}</Latex>
            </td>
            <td>private</td>
            <td>27</td>
          </tr>
        </tbody>
      </table>

      <p>
        We encode three gates:{" "}
        <Latex>{"x \\cdot x = x^2"}</Latex>,{" "}
        <Latex>{"x^2 \\cdot x = x^3"}</Latex>, and the consistency constraint{" "}
        <Latex>{"(x^3 + x^2 - y) \\cdot 1 = 0"}</Latex>. The target polynomial
        vanishing on all three gates is{" "}
        <Latex>{"G(x) = (x-1)(x-2)(x-3)"}</Latex>.
      </p>

      <p>
        The QAP identity{" "}
        <Latex>{"W(x) = L(x)R(x) - O(x) = G(x) \\cdot H(x)"}</Latex> must hold
        exactly. Here is how the prover computes <Latex>H(x)</Latex>:
      </p>

      <CodeCell
        code={`use ark_bls12_381::Fr;
use ark_ff::{One, Zero};
use ark_poly::{
    polynomial::univariate::{DenseOrSparsePolynomial, DensePolynomial},
    DenseUVPolynomial, Polynomial,
};
use module1::lagrange_interpolate;

fn scale_poly(poly: &DensePolynomial<Fr>, scalar: Fr) -> DensePolynomial<Fr> {
    DensePolynomial::from_coefficients_vec(poly.coeffs.iter().map(|c| *c * scalar).collect())
}

pub fn qap_demo() {
    // Walkthrough of H(x) for witness x = 3 of y = x^3 + x^2.
    let x  = Fr::from(3u64);
    let x2 = x * x;
    let x3 = x2 * x;
    let y  = x3 + x2;

    let gate_xs: Vec<Fr> = (1u64..=3).map(Fr::from).collect();

    // Selector polynomials (gate 3 encodes the linear (x^3 + x^2 - y)*1 = 0)
    let l_y  = lagrange_interpolate(&gate_xs, &[Fr::zero(), Fr::zero(), -Fr::one()]);
    let l_x  = lagrange_interpolate(&gate_xs, &[Fr::one(),  Fr::zero(), Fr::zero()]);
    let l_x2 = lagrange_interpolate(&gate_xs, &[Fr::zero(), Fr::one(),  Fr::one() ]);
    let l_x3 = lagrange_interpolate(&gate_xs, &[Fr::zero(), Fr::zero(), Fr::one() ]);
    let r_one = lagrange_interpolate(&gate_xs, &[Fr::zero(), Fr::zero(), Fr::one()]);
    let r_x   = lagrange_interpolate(&gate_xs, &[Fr::one(),  Fr::one(),  Fr::zero()]);
    let o_x2  = lagrange_interpolate(&gate_xs, &[Fr::one(),  Fr::zero(), Fr::zero()]);
    let o_x3  = lagrange_interpolate(&gate_xs, &[Fr::zero(), Fr::one(),  Fr::zero()]);

    let l_poly = &(&(&scale_poly(&l_y, y) + &scale_poly(&l_x, x))
                 + &scale_poly(&l_x2, x2))
               + &scale_poly(&l_x3, x3);
    let r_poly = &scale_poly(&r_one, Fr::one()) + &scale_poly(&r_x, x);
    let o_poly = &scale_poly(&o_x2, x2) + &scale_poly(&o_x3, x3);

    // W(x) = L(x)*R(x) - O(x)
    let w_poly = &(&l_poly * &r_poly)
        + &DensePolynomial::from_coefficients_vec(o_poly.coeffs.iter().map(|c| -*c).collect());

    // G(x) = (x-1)(x-2)(x-3)
    let g1 = DensePolynomial::from_coefficients_vec(vec![-Fr::from(1u64), Fr::one()]);
    let g2 = DensePolynomial::from_coefficients_vec(vec![-Fr::from(2u64), Fr::one()]);
    let g3 = DensePolynomial::from_coefficients_vec(vec![-Fr::from(3u64), Fr::one()]);
    let g_poly = &(&g1 * &g2) * &g3;

    // H(x) = W(x) / G(x); remainder must vanish for an honest witness.
    let (h_poly, remainder) = DenseOrSparsePolynomial::from(w_poly.clone())
        .divide_with_q_and_r(&DenseOrSparsePolynomial::from(g_poly.clone()))
        .expect("W(x) should be divisible by G(x)");
    assert!(remainder.coeffs.iter().all(|c| c.is_zero()));

    println!("witness: x={}, x^2={}, x^3={}, y={}", 3, 9, 27, 36);
    println!("deg L = {}, deg R = {}, deg O = {}",
        l_poly.degree(), r_poly.degree(), o_poly.degree());
    println!("deg W = {}, deg G = {}, deg H = {}",
        w_poly.degree(), g_poly.degree(), h_poly.degree());
    println!("remainder is zero");
    println!("H(x) coefficients: {:?}", h_poly.coeffs);
}`}
        staticOutput={`witness: x=3, x^2=9, x^3=27, y=36
deg L = 2, deg R = 2, deg O = 2
deg W = 4, deg G = 3, deg H = 1
remainder is zero
H(x) coefficients: [BigInt([18446744069414584315, 6034159408538082302, 3691218898639771653, 8353516859464449352]), BigInt([9223372034707292168, 12240451741123816959, 1845609449319885826, 4176758429732224676])]`}
        readOnly
        label="module3 / qap_demo (arkworks)"
      />

      <p>
        The <Latex>BigInt</Latex> coefficients look opaque because arkworks
        shows each field element as a 4×64-bit Montgomery representation —
        that&apos;s just how <Latex>Fr</Latex> prints at the 256-bit level.
        What matters is that the division succeeded with zero remainder, so
        the identity <Latex>{"W(x) = G(x) \\cdot H(x)"}</Latex> holds.
      </p>

      <hr />

      {/* ── 3. Proving with zero-knowledge blinding ────────────────────── */}
      <h2>3. Proving: Unblinded Core + Fresh Blinding</h2>

      <p>
        <strong>Goal of this section:</strong> build a proof from the witness
        without revealing the witness. Groth16 does this in two layers: first
        compute a deterministic core from the proving key and the witness, then
        add fresh randomness so the final proof is unlinkable and
        zero-knowledge.
      </p>

      <p>
        A Groth16 proof is just three group elements:
      </p>
      <BlockMath>
        {"\\pi = (A, B, C) \\in G_1 \\times G_2 \\times G_1"}
      </BlockMath>

      <table>
        <thead>
          <tr>
            <th>Element</th>
            <th>Intuition</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <Latex>A</Latex>
            </td>
            <td>
              Packages the prover&apos;s encrypted <strong>left-side</strong>{" "}
              linear combination.
            </td>
          </tr>
          <tr>
            <td>
              <Latex>B</Latex>
            </td>
            <td>
              Packages the encrypted <strong>right-side</strong> linear
              combination.
            </td>
          </tr>
          <tr>
            <td>
              <Latex>C</Latex>
            </td>
            <td>
              Packages the private-witness and quotient contribution, plus the
              correction terms needed so blinding does not break verification.
            </td>
          </tr>
        </tbody>
      </table>

      <p>
        The prover first builds an <strong>unblinded</strong> core that
        captures the witness:
      </p>
      <BlockMath>
        {"A_0 = [\\alpha + L(\\tau)]_1, \\quad B_0 = [\\beta + R(\\tau)]_2, \\quad C_0 = \\big[\\sum_{i \\in \\text{private}} c_i \\cdot K_i(\\tau)/\\delta + H(\\tau) \\cdot G(\\tau)/\\delta\\big]_1"}
      </BlockMath>

      <p>
        Then — and this is the zero-knowledge step — it samples fresh{" "}
        <Latex>{"r, s \\in F_r"}</Latex> for <em>each</em> proof and blinds:
      </p>
      <BlockMath>
        {"A = A_0 + r \\cdot [\\delta]_1, \\quad B = B_0 + s \\cdot [\\delta]_2"}
      </BlockMath>
      <BlockMath>
        {"C = C_0 + s \\cdot A + r \\cdot B_{g_1} - r s \\cdot [\\delta]_1"}
      </BlockMath>

      <p>
        The <Latex>{"-rs \\cdot [\\delta]_1"}</Latex> term is the clever piece:
        when the verifier computes{" "}
        <Latex>{"e(A, B)"}</Latex>, expanding the definitions produces an{" "}
        <Latex>{"rs \\cdot \\delta^2"}</Latex> cross-term that must be
        canceled by <Latex>C</Latex>. This makes the proof{" "}
        <strong>perfectly re-randomizable</strong>: two honest proofs of the
        same witness look statistically independent, yet both verify.
      </p>

      <CodeCell
        code={`use ark_bls12_381::{Fr, G1Projective as G1, G2Projective as G2};
use ark_ec::Group;
use ark_ff::Zero;
use ark_std::{test_rng, UniformRand};

pub fn unblinded_proof(
    pk: &ProvingKey,
    public_inputs: &[Fr],
    private_wires: &[Fr],
) -> UnblindedProof {
    let h_poly = build_h(public_inputs, private_wires);
    let witness = vec![
        public_inputs[0], public_inputs[1],
        private_wires[0], private_wires[1], private_wires[2],
    ];

    let mut a0 = pk.alpha_g1;
    let mut b0_g1 = pk.beta_g1;
    let mut b0_g2 = pk.beta_g2;
    for (v, q) in witness.iter().zip(pk.l_tau_g1.iter()) { a0    += *q * *v; }
    for (v, q) in witness.iter().zip(pk.r_tau_g1.iter()) { b0_g1 += *q * *v; }
    for (v, q) in witness.iter().zip(pk.r_tau_g2.iter()) { b0_g2 += *q * *v; }

    // C0 collects the private K_i/δ terms plus H(τ)·G(τ)/δ encoded via h_query.
    let mut c0 = G1::zero();
    for (v, q) in private_wires.iter().zip(pk.k_private_over_delta.iter()) { c0 += *q * *v; }
    for (c, q) in h_poly.coeffs.iter().zip(pk.h_query_g1.iter())            { c0 += *q * *c; }

    UnblindedProof { a0, b0_g1, b0_g2, c0, h_coeffs: h_poly.coeffs }
}

pub fn blind_proof(pk: &ProvingKey, unblinded: &UnblindedProof, r: Fr, s: Fr) -> Proof {
    let a    = unblinded.a0   + pk.delta_g1 * r;
    let b_g1 = unblinded.b0_g1 + pk.delta_g1 * s;
    let b    = unblinded.b0_g2 + pk.delta_g2 * s;
    // Cancels the r·s·δ^2 cross-term that appears in e(A, B).
    let c = unblinded.c0 + a * s + b_g1 * r - pk.delta_g1 * (r * s);
    Proof { a, b, c }
}

pub fn proving_demo() {
    let x = Fr::from(3u64); let x2 = x * x; let x3 = x2 * x;
    let y = x3 + x2;
    let public_inputs = vec![Fr::from(1u64), y];
    let private_wires = vec![x, x2, x3];

    let (pk, _vk) = setup();
    let unblinded = unblinded_proof(&pk, &public_inputs, &private_wires);
    let mut rng = test_rng();
    let (r1, s1) = (Fr::rand(&mut rng), Fr::rand(&mut rng));
    let (r2, s2) = (Fr::rand(&mut rng), Fr::rand(&mut rng));

    let proof1 = blind_proof(&pk, &unblinded, r1, s1);
    let proof2 = blind_proof(&pk, &unblinded, r2, s2);

    assert!(proof1.a != proof2.a && proof1.b != proof2.b && proof1.c != proof2.c);
    println!("witness: x={}, x^2={}, x^3={}, y={}", 3, 9, 27, 36);
    println!("proof 1 ≠ proof 2 despite same witness: ✓");
    println!("fresh r,s randomize every proof instance for the same witness.");
}`}
        staticOutput={`witness: x=3, x^2=9, x^3=27, y=36
proof 1 ≠ proof 2 despite same witness: ✓
fresh r,s randomize every proof instance for the same witness.`}
        readOnly
        label="module3 / proving_demo"
      />

      <hr />

      {/* ── 4. Verification ────────────────────────────────────────────── */}
      <h2>4. Verification: One Pairing Equation</h2>

      <p>
        <strong>Goal of this section:</strong> show that the verifier only has
        to rebuild the <em>public</em> part of the computation. Everything else
        is carried by the proof elements <Latex>{"A, B, C"}</Latex>.
      </p>

      <p>
        The verifier never sees the witness. She only receives{" "}
        <Latex>\pi = (A, B, C)</Latex> and the public output{" "}
        <Latex>y</Latex>, assembles the public-wire term{" "}
        <Latex>{"vk_x = [\\text{IC}_0 + y \\cdot \\text{IC}_1]_1"}</Latex>, and
        checks a single pairing equation:
      </p>

      <BlockMath>
        {"e(A, B) \\stackrel{?}{=} e([\\alpha]_1, [\\beta]_2) \\cdot e(vk_x, [\\gamma]_2) \\cdot e(C, [\\delta]_2)"}
      </BlockMath>

      <table>
        <thead>
          <tr>
            <th>Term</th>
            <th>Meaning</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <Latex>{"e(A, B)"}</Latex>
            </td>
            <td>
              The prover&apos;s encrypted version of the left-hand product. This is
              where the hidden <Latex>{"L(\\tau)R(\\tau)"}</Latex> term shows up.
            </td>
          </tr>
          <tr>
            <td>
              <Latex>{"e([\\alpha]_1, [\\beta]_2) \\cdot e(vk_x, [\\gamma]_2)"}</Latex>
            </td>
            <td>
              The setup/public-input side that the verifier can reconstruct by
              herself.
            </td>
          </tr>
          <tr>
            <td>
              <Latex>{"e(C, [\\delta]_2)"}</Latex>
            </td>
            <td>
              The private-witness and quotient contribution that completes the
              hidden QAP identity.
            </td>
          </tr>
        </tbody>
      </table>

      <p>
        That one equation simultaneously enforces three properties:
      </p>
      <ul>
        <li>
          <strong>Correctness</strong> of the QAP identity{" "}
          <Latex>{"L(\\tau)R(\\tau) - O(\\tau) = G(\\tau) H(\\tau)"}</Latex>.
        </li>
        <li>
          <strong>Knowledge soundness</strong>: the prover had to use the
          advertised <Latex>{"\\alpha, \\beta"}</Latex> terms — without them,
          no linear combination of SRS elements can produce a valid{" "}
          <Latex>{"(A, B, C)"}</Latex> (this is the Knowledge-of-Exponent
          argument from Module 2).
        </li>
        <li>
          <strong>Public-input binding</strong>: wires in{" "}
          <Latex>{"vk_x"}</Latex> are divided by <Latex>\gamma</Latex>, wires
          in <Latex>C</Latex> by <Latex>\delta</Latex>, so the prover cannot
          swap one pool for the other.
        </li>
      </ul>

      <CodeCell
        code={`use ark_bls12_381::{Bls12_381, Fr};
use ark_ec::{pairing::Pairing, CurveGroup};

pub fn verify(vk: &VerificationKey, public_output: Fr, proof: &Proof) -> bool {
    // vk_x encodes the *public* wires — here (1, y) — so the verifier
    // reconstructs exactly her share of L, R, O at τ.
    let vk_x = vk.ic[0] + vk.ic[1] * public_output;

    let lhs = Bls12_381::pairing(proof.a.into_affine(), proof.b.into_affine());
    let rhs = Bls12_381::multi_pairing(
        [
            vk.alpha_g1.into_affine(),
            vk_x.into_affine(),
            proof.c.into_affine(),
        ],
        [
            vk.beta_g2.into_affine(),
            vk.gamma_g2.into_affine(),
            vk.delta_g2.into_affine(),
        ],
    );
    lhs == rhs
}

pub fn verification_demo() {
    let x = Fr::from(3u64); let x2 = x * x; let x3 = x2 * x;
    let y = x3 + x2;
    let public_inputs = vec![Fr::from(1u64), y];
    let private_wires = vec![x, x2, x3];

    let (pk, vk) = setup();
    let unblinded = unblinded_proof(&pk, &public_inputs, &private_wires);
    let mut rng = test_rng();
    let proof = blind_proof(&pk, &unblinded, Fr::rand(&mut rng), Fr::rand(&mut rng));
    let ok = verify(&vk, y, &proof);

    println!("public output y = {:?}", y);
    println!("proof accepted? {}", ok);
    assert!(ok);
    println!("✓ proof accepted");
}`}
        staticOutput={`public output y = BigInt([36, 0, 0, 0])
proof accepted? true
✓ proof accepted`}
        readOnly
        label="module3 / verification_demo"
      />

      <hr />

      {/* ── 5. Tampering ──────────────────────────────────────────────── */}
      <h2>5. Tampering: What Breaks and Why</h2>

      <p>
        To make the security guarantees tangible, let&apos;s try two kinds of
        cheating. First, <strong>lie about the public output</strong>: submit
        an honest proof for <Latex>y = 36</Latex> but claim it proves{" "}
        <Latex>y + 1 = 37</Latex>. Second, <strong>tamper with{" "}
        <Latex>C</Latex></strong>: replace it with{" "}
        <Latex>{"[1]_1"}</Latex>. Both should fail:
      </p>

      <CodeCell
        code={`use ark_bls12_381::G1Projective as G1;
use ark_ec::Group;

pub fn tampering_demo() {
    let x = Fr::from(3u64); let x2 = x * x; let x3 = x2 * x;
    let y = x3 + x2;
    let public_inputs = vec![Fr::from(1u64), y];
    let private_wires = vec![x, x2, x3];

    let (pk, vk) = setup();
    let unblinded = unblinded_proof(&pk, &public_inputs, &private_wires);
    let mut rng = test_rng();
    let honest_proof = blind_proof(
        &pk, &unblinded,
        Fr::rand(&mut rng), Fr::rand(&mut rng),
    );

    let honest_ok       = verify(&vk, y,           &honest_proof);
    let wrong_output_ok = verify(&vk, y + Fr::one(), &honest_proof);

    // Replace C with [1]_1 — destroys the pairing equation.
    let tampered_proof = Proof {
        a: honest_proof.a,
        b: honest_proof.b,
        c: G1::generator(),
    };
    let tampered_ok = verify(&vk, y, &tampered_proof);

    assert!(honest_ok);
    assert!(!wrong_output_ok);
    assert!(!tampered_ok);
    println!(
        "honest: {} | wrong output: {} | tampered C: {}",
        if honest_ok       { "✓" } else { "✗" },
        if wrong_output_ok { "✓" } else { "✗" },
        if tampered_ok     { "✓" } else { "✗" },
    );
}`}
        staticOutput={`honest: ✓ | wrong output: ✗ | tampered C: ✗`}
        readOnly
        label="module3 / tampering_demo"
      />

      <p>
        The first failure is due to <Latex>vk_x</Latex>: changing{" "}
        <Latex>y</Latex> changes the <Latex>\gamma</Latex>-side of the
        equation but not the <Latex>\delta</Latex>-side, so the balance
        breaks. The second failure is due to{" "}
        <strong>knowledge-soundness</strong>: a random point{" "}
        <Latex>{"[1]_1"}</Latex> can&apos;t be re-derived from the advertised
        proving-key terms, so the pairing equation refuses it.
      </p>

      <hr />

      {/* ── 6. KZG opening ───────────────────────────────────────────── */}
      <h2>6. Bonus: KZG-Style Polynomial Commitments</h2>

      <p>
        Groth16 uses a <em>one-shot</em> QAP evaluation in the exponent. The
        more general technique — used by Plonk, Halo2, and many modern
        SNARKs — is a <strong>polynomial commitment scheme</strong>. KZG is
        the canonical example. Given an SRS{" "}
        <Latex>{"\\{[\\tau^k]_1\\}"}</Latex>, committing to a polynomial{" "}
        <Latex>f</Latex> is a single group element:
      </p>
      <BlockMath>
        {"[f(\\tau)]_1 = \\sum_k f_k \\cdot [\\tau^k]_1"}
      </BlockMath>
      <p>
        To prove <Latex>{"f(z) = y"}</Latex>, the prover sends the{" "}
        <strong>quotient commitment</strong>{" "}
        <Latex>{"\\pi = [q(\\tau)]_1"}</Latex> where{" "}
        <Latex>{"q(x) = (f(x) - y) / (x - z)"}</Latex>. The verifier checks:
      </p>
      <BlockMath>
        {"e\\big([f(\\tau)]_1 - [y]_1,\\ [1]_2\\big) \\stackrel{?}{=} e\\big(\\pi,\\ [\\tau - z]_2\\big)"}
      </BlockMath>
      <p>
        By bilinearity this reduces to{" "}
        <Latex>{"f(\\tau) - y = q(\\tau) \\cdot (\\tau - z)"}</Latex>, which
        is exactly the Euclidean division identity. A false claim{" "}
        <Latex>{"y' \\neq f(z)"}</Latex> has no quotient by{" "}
        <Latex>{"(x - z)"}</Latex>, so it cannot pass.
      </p>

      <CodeCell
        code={`use ark_bls12_381::{Bls12_381, Fr, G1Projective as G1, G2Projective as G2};
use ark_ec::{pairing::Pairing, CurveGroup, Group};
use ark_ff::{One, Zero};
use ark_poly::{
    polynomial::univariate::{DenseOrSparsePolynomial, DensePolynomial},
    DenseUVPolynomial, Polynomial,
};

pub fn kzg_demo() {
    fn commit(poly: &DensePolynomial<Fr>, tau_powers_g1: &[G1]) -> G1 {
        poly.coeffs.iter().zip(tau_powers_g1.iter())
            .fold(G1::zero(), |acc, (coeff, power)| acc + (*power * *coeff))
    }

    // Small SRS: powers of τ up to degree 2 in G1 and τ in G2.
    let tau = Fr::from(7u64);
    let tau_powers_g1: Vec<G1> = (0..=2usize)
        .scan(Fr::one(), |state, _| {
            let current = *state;
            *state *= tau;
            Some(G1::generator() * current)
        })
        .collect();
    let tau_g2 = G2::generator() * tau;

    // Commit to f(x) = (x - 2)^2 = x^2 - 4x + 4.
    let f = DensePolynomial::from_coefficients_vec(
        vec![Fr::from(4u64), -Fr::from(4u64), Fr::one()],
    );
    let commitment = commit(&f, &tau_powers_g1);

    // Open f at z = 4: f(4) = (4-2)^2 = 4.
    let z = Fr::from(4u64);
    let y = f.evaluate(&z);
    let numerator = &f + &DensePolynomial::from_coefficients_vec(vec![-y]);
    let divisor   = DensePolynomial::from_coefficients_vec(vec![-z, Fr::one()]);
    let (quotient, remainder) = DenseOrSparsePolynomial::from(numerator)
        .divide_with_q_and_r(&DenseOrSparsePolynomial::from(divisor))
        .expect("quotient should exist");
    assert!(remainder.coeffs.iter().all(|c| c.is_zero()));

    // Proof π = [q(τ)]_1.
    let pi = commit(&quotient, &tau_powers_g1);

    // Verification: e([f(τ)]_1 − [y]_1, [1]_2) == e(π, [τ − z]_2).
    let valid_opening = Bls12_381::pairing(
        (commitment - G1::generator() * y).into_affine(),
        G2::generator().into_affine(),
    ) == Bls12_381::pairing(
        pi.into_affine(),
        (tau_g2 - G2::generator() * z).into_affine(),
    );

    // A false claim y' = y + 1 cannot pass.
    let false_y = y + Fr::one();
    let false_claim_ok = Bls12_381::pairing(
        (commitment - G1::generator() * false_y).into_affine(),
        G2::generator().into_affine(),
    ) == Bls12_381::pairing(
        pi.into_affine(),
        (tau_g2 - G2::generator() * z).into_affine(),
    );

    assert!(valid_opening);
    assert!(!false_claim_ok);
    println!("valid opening: {} | false claim: {}", valid_opening, false_claim_ok);
}`}
        staticOutput={`valid opening: true | false claim: false`}
        readOnly
        label="module3 / kzg_demo"
      />

      <hr />

      {/* ── Summary ───────────────────────────────────────────────────── */}
      <h2>Summary</h2>

      <table>
        <thead>
          <tr>
            <th>Ingredient</th>
            <th>Role</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Trusted setup</td>
            <td>
              Publishes encrypted evaluations of QAP polynomials; destroys{" "}
              <Latex>{"\\tau, \\alpha, \\beta, \\gamma, \\delta"}</Latex>.
            </td>
          </tr>
          <tr>
            <td>Unblinded proof</td>
            <td>
              Encodes the witness as{" "}
              <Latex>{"(A_0, B_0, C_0)"}</Latex> using SRS elements.
            </td>
          </tr>
          <tr>
            <td>Blinding <Latex>r, s</Latex></td>
            <td>
              Two fresh scalars per proof make it indistinguishable from a
              simulation — zero knowledge.
            </td>
          </tr>
          <tr>
            <td>Pairing check</td>
            <td>
              A single equation enforces QAP correctness, knowledge-soundness,
              and public-input binding.
            </td>
          </tr>
          <tr>
            <td>KZG commitment</td>
            <td>
              A more general building block that generalizes the idea to any
              polynomial opening — the foundation of modern universal SNARKs.
            </td>
          </tr>
        </tbody>
      </table>

      <p>
        You now have a complete zkSNARK — a succinct, non-interactive, and{" "}
        <em>zero-knowledge</em> argument of knowledge — built from the
        ground up on BLS12-381. The companion repository contains every file
        you need to experiment further:
      </p>
      <ul>
        <li>
          swap the circuit <Latex>{"y = x^3 + x^2"}</Latex> for your own
          (e.g. a Merkle membership proof);
        </li>
        <li>
          replace the <Latex>test_rng()</Latex> with a real CSPRNG;
        </li>
        <li>
          compare performance against{" "}
          <code>ark-groth16</code>&apos;s production implementation.
        </li>
      </ul>
    </LessonLayout>
  );
}
