import { LessonLayout } from "@/components/lesson-layout";
import { Latex, BlockMath } from "@/components/latex";
import { CodeCell } from "@/components/code-cell";

export default function Module1() {
  return (
    <LessonLayout
      moduleTitle="zkSNARKs 101"
      lessonTitle="Foundations"
      lessonIndex={1}
      totalLessons={3}
      duration="4 hours"
      prevHref="/modules/zksnarks-101/setup"
      prevLabel="Setup: Rust & exercises repo"
      nextHref="/modules/zksnarks-101/2"
      nextLabel="Module 2: From Computation to Polynomials"
    >
      <p>
        Zero-Knowledge Succinct Non-Interactive Arguments of Knowledge (
        <strong>zkSNARKs</strong>) may sound intimidating at first, but
        they&apos;re built from just a handful of elegant mathematical and
        cryptographic tools. In this first module, we&apos;ll explore{" "}
        <strong>five key concepts</strong> that form the foundation of
        zkSNARKs.
      </p>
      <p>
        By the end, we won&apos;t yet know how to build a zkSNARK, but we will
        understand the <strong>language and foundations</strong> on which they
        are constructed.
      </p>

      <hr />

      {/* ── 1. Hash Functions ─────────────────────────────────────────── */}
      <h2>1. Hash Functions</h2>

      <p>
        Before we build advanced cryptographic protocols, we need a way to deal
        with information securely. Imagine you want to prove that you know a
        secret — without actually revealing it. How can you share something
        about your secret, while keeping it safe? This is where hash functions
        come in.
      </p>

      <p>
        A hash function is a mathematical function that takes any input and
        produces a fixed-size output, called a <strong>digest</strong>.
        Formally:
      </p>

      <BlockMath>{"h: \\{0,1\\}^* \\longrightarrow \\{0,1\\}^n"}</BlockMath>

      <p>
        This means: it takes inputs of any length and returns a string of
        fixed length <Latex>n</Latex>.
      </p>

      <h3>Key Properties</h3>
      <p>To be useful in cryptography, a hash function must satisfy:</p>
      <ol>
        <li>
          <strong>Deterministic</strong> — the same input always gives the same
          output.
        </li>
        <li>
          <strong>One-way</strong> — given the output, it should be infeasible
          to recover the input.
        </li>
        <li>
          <strong>Collision-resistant</strong> — it should be hard to find two
          different inputs that produce the same output.
        </li>
      </ol>

      <p>Here is an example of hashing a message using SHA-256:</p>

      <CodeCell
        code={`use sha2::{Sha256, Digest};

let mut hasher = Sha256::new();
let message = "This is a secret text";
hasher.update(message);
let result = hasher.finalize();

println!("Message = {:?}", message);
println!("SHA-256 = {:x}", result);`}
        label="Rust"
      />

      <p>
        Internally, hash functions break input into blocks, mix bits with
        nonlinear operations (XOR, shifts, modular addition), and repeat rounds
        of transformations. The exact math depends on the algorithm (MD5,
        SHA-1, SHA-2, SHA-3), but the core idea is to scramble the input so
        thoroughly that reversing the process is practically impossible.
      </p>

      <p>
        Since the digest is 256 bits long, there are{" "}
        <Latex>{"2^{256}"}</Latex> different possible digests — approximately
        the number of atoms in the universe. The probability of a collision is
        negligible.
      </p>

      <h3>Everyday Uses</h3>
      <ul>
        <li>
          <strong>Passwords:</strong> websites store the digest of your
          password, not the password itself.
        </li>
        <li>
          <strong>File integrity:</strong> a hash check after download verifies
          the file was not corrupted.
        </li>
        <li>
          <strong>Digital Signatures</strong> (covered later in this module).
        </li>
      </ul>

      <hr />

      {/* ── 2. Finite Fields ─────────────────────────────────────────── */}
      <h2>2. Finite Fields &amp; Modular Arithmetic</h2>

      <p>
        Cryptography relies on arithmetic where every operation behaves{" "}
        <strong>predictably</strong>. Two foundational tools are{" "}
        <strong>modular arithmetic</strong> and <strong>finite fields</strong>.
      </p>

      <h3>Modular Arithmetic: Numbers That Wrap Around</h3>

      <p>
        Modular arithmetic is a type of arithmetic where numbers{" "}
        <strong>wrap around</strong> after reaching a certain value called the{" "}
        <strong>modulus</strong>. Think of it like a clock: after 12 comes 1.
      </p>

      <p>
        <strong>Example (modulus 7):</strong>
      </p>
      <ul>
        <li>
          <Latex>{"5 + 4 = 9 \\equiv 2 \\pmod{7}"}</Latex>
        </li>
        <li>
          <Latex>{"3 \\times 5 = 15 \\equiv 1 \\pmod{7}"}</Latex>
        </li>
      </ul>

      <p>
        All results are &ldquo;folded back&rdquo; into the range from 0 up to{" "}
        <Latex>{"n-1"}</Latex>. This gives rise to powerful properties:
      </p>

      <ul>
        <li>
          <strong>Commutativity:</strong>{" "}
          <Latex>{"a+b \\equiv b+a"}</Latex> and{" "}
          <Latex>{"a \\cdot b \\equiv b \\cdot a \\pmod{n}"}</Latex>
        </li>
        <li>
          <strong>Associativity:</strong>{" "}
          <Latex>{"(a+b)+c \\equiv a+(b+c) \\pmod{n}"}</Latex>
        </li>
        <li>
          <strong>Distributivity:</strong>{" "}
          <Latex>
            {"a \\cdot (b+c) \\equiv a \\cdot b + a \\cdot c \\pmod{n}"}
          </Latex>
        </li>
        <li>
          <strong>Modular exponentiation:</strong>{" "}
          <Latex>{"(a \\bmod n)^m \\equiv a^m \\bmod n"}</Latex>
        </li>
      </ul>

      <blockquote>
        <p>
          Modular exponentiation is particularly important in cryptography
          because it lets us <strong>compute large powers efficiently</strong>,
          reducing numbers modulo <Latex>n</Latex> at each step.
        </p>
      </blockquote>

      <h3>Finite Fields: A Safe Playground for Arithmetic</h3>

      <p>
        A <strong>field</strong> is a set of numbers where we can perform
        addition, subtraction, multiplication, and division (except by zero),
        and every operation behaves predictably. A <strong>finite field</strong>{" "}
        has a finite number of elements:
      </p>

      <BlockMath>
        {"\\mathbb{F}_p = \\{0, 1, 2, \\dots, p-1\\}"}
      </BlockMath>

      <p>
        Here, <Latex>p</Latex> is a <strong>prime number</strong>, and all
        arithmetic is done <strong>modulo</strong> <Latex>p</Latex>.
      </p>

      <p>
        <strong>Key properties:</strong>
      </p>
      <ol>
        <li>
          <strong>Additive inverses:</strong> For any{" "}
          <Latex>{"a \\in \\mathbb{F}_p"}</Latex>, there exists{" "}
          <Latex>{"-a"}</Latex> such that <Latex>{"a + (-a) = 0"}</Latex>
        </li>
        <li>
          <strong>Multiplicative inverses:</strong> For any nonzero{" "}
          <Latex>{"a \\in \\mathbb{F}_p"}</Latex>, there exists{" "}
          <Latex>{"a^{-1}"}</Latex> such that{" "}
          <Latex>{"a \\cdot a^{-1} = 1"}</Latex>
        </li>
      </ol>

      <p>
        <strong>
          Example in <Latex>{"\\mathbb{F}_7"}</Latex>:
        </strong>
      </p>
      <ul>
        <li>
          <Latex>{"3 + 6 = 2"}</Latex>
        </li>
        <li>
          <Latex>{"2 \\cdot 4 = 1"}</Latex>
        </li>
        <li>
          Multiplicative inverse: <Latex>{"3^{-1} = 5"}</Latex> because{" "}
          <Latex>{"3 \\cdot 5 \\equiv 1 \\pmod{7}"}</Latex>
        </li>
      </ul>

      <h3>Computing Inverses: Extended Euclidean Algorithm</h3>

      <p>
        For small fields, we could try each number. But for large fields
        (hundreds of bits), we need the{" "}
        <strong>Extended Euclidean Algorithm (EEA)</strong>, which finds
        coefficients <Latex>x</Latex> and <Latex>y</Latex> satisfying:
      </p>

      <BlockMath>{"ax + py = \\gcd(a, p)"}</BlockMath>

      <p>
        When <Latex>{"\\gcd(a, p) = 1"}</Latex> (always true in a prime
        field), the coefficient <Latex>x</Latex> is exactly the modular
        inverse of <Latex>a</Latex>.
      </p>

      <h3>Generators &amp; the Discrete Logarithm Problem</h3>

      <p>
        A <strong>generator</strong> <Latex>{"g \\in \\mathbb{F}_p^\\times"}</Latex>{" "}
        is a special element such that every nonzero element can be expressed as
        a power of <Latex>g</Latex>. Once we have a generator, we can define
        the <strong>Discrete Logarithm Problem (DLP)</strong>:
      </p>

      <blockquote>
        <p>
          Given <Latex>p</Latex>, <Latex>g</Latex>, and{" "}
          <Latex>{"y \\in \\mathbb{F}_p^\\times"}</Latex>, find{" "}
          <Latex>x</Latex> such that{" "}
          <Latex>{"g^x \\equiv y \\pmod{p}"}</Latex>.
        </p>
      </blockquote>

      <p>
        Computing <Latex>{"y = g^x \\bmod p"}</Latex> is easy. Determining{" "}
        <Latex>x</Latex> from <Latex>y</Latex> is{" "}
        <strong>computationally hard</strong>. This asymmetry is the foundation
        of cryptographic primitives like key exchange and digital signatures.
      </p>

      <hr />

      {/* ── 3. Polynomials ───────────────────────────────────────────── */}
      <h2>3. Polynomials over Finite Fields</h2>

      <p>
        Polynomials over finite fields are a backbone of modern cryptography.
        They let us encode data robustly, split and reconstruct secrets, and
        reason about algebraic structures used in protocols.
      </p>

      <p>
        A polynomial over a field <Latex>{"\\mathbb{F}"}</Latex> has the form:
      </p>

      <BlockMath>
        {"P(x) = a_0 + a_1 x + \\cdots + a_n x^n, \\quad a_i \\in \\mathbb{F}"}
      </BlockMath>

      <p>
        We can perform operations on these polynomials (addition
        coefficient-wise, multiplication). The coefficients &ldquo;wrap
        around&rdquo; — they are reduced mod <Latex>p</Latex>.
      </p>

      <h3>Lagrange Interpolation</h3>

      <p>
        A polynomial of degree <Latex>{"n-1"}</Latex> is uniquely identified by{" "}
        <Latex>n</Latex> evaluation points. <strong>Lagrange Interpolation</strong>{" "}
        is the way to recover the polynomial from those points.
      </p>

      <p>
        Given points{" "}
        <Latex>{"(x_1, y_1), (x_2, y_2), \\ldots, (x_n, y_n)"}</Latex>:
      </p>

      <ol>
        <li>
          Build <strong>basis polynomials</strong>{" "}
          <Latex>{"L_i(x)"}</Latex> that equal 1 at <Latex>{"x_i"}</Latex>{" "}
          and 0 at all other points:
          <BlockMath>
            {
              "L_i(x) = \\frac{\\prod_{m \\neq i} (x - x_m)}{\\prod_{m \\neq i} (x_i - x_m)}"
            }
          </BlockMath>
        </li>
        <li>
          Scale each by its value and sum:
          <BlockMath>
            {"P(x) = \\sum_{i=1}^n y_i \\cdot L_i(x)"}
          </BlockMath>
        </li>
      </ol>

      <h3>Secret Sharing (Shamir)</h3>

      <p>
        Hide a secret <Latex>s</Latex> as the constant term of a polynomial:
      </p>

      <BlockMath>
        {"P(x) = s + a_1 x + \\cdots + a_{t-1} x^{t-1}"}
      </BlockMath>

      <p>
        Give <Latex>n</Latex> people their &ldquo;share&rdquo;{" "}
        <Latex>{"(i, P(i))"}</Latex>. At least <Latex>t</Latex> of them must
        collaborate to recover the secret via Lagrange interpolation. Fewer
        than <Latex>t</Latex> shares reveal nothing.
      </p>

      <h3>Error Correcting Codes (Reed-Solomon)</h3>

      <p>
        Encode a message of <Latex>k</Latex> symbols as a polynomial, then
        send <Latex>n</Latex> evaluation points. Even if some symbols are lost,
        Lagrange interpolation can recover the original. This is how CDs and
        DVDs protect against scratches.
      </p>

      <hr />

      {/* ── 4. PRNGs ─────────────────────────────────────────────────── */}
      <h2>4. Pseudo-Random Number Generators</h2>

      <p>
        Cryptography thrives on <strong>randomness</strong> — from generating
        secret keys to creating nonces. But computers are deterministic
        machines. <strong>PRNGs</strong> stretch a small seed into a long
        sequence that looks random.
      </p>

      <h3>True vs Pseudo vs Cryptographically Secure</h3>
      <ul>
        <li>
          <strong>TRNGs:</strong> Based on physical phenomena (thermal noise,
          radioactive decay). Truly unpredictable but slow.
        </li>
        <li>
          <strong>PRNGs:</strong> Algorithms that expand a seed. Same seed →
          same sequence.
        </li>
        <li>
          <strong>CSPRNGs:</strong> PRNGs where no efficient attacker can
          predict the next bit, recover the seed, or rewind the sequence.
        </li>
      </ul>

      <h3>Classic PRNGs</h3>

      <p>
        <strong>Linear Congruential Generator:</strong>
      </p>
      <BlockMath>{"X_{n+1} = (aX_n + c) \\bmod m"}</BlockMath>
      <p>
        Simple, fast — but predictable. Good for games, not for crypto.
      </p>

      <p>
        <strong>AES in Counter Mode (AES-CTR):</strong> Encrypt an
        incrementing counter with a secret key. Each output block is a
        pseudorandom number:
      </p>
      <BlockMath>
        {"R_i = \\text{AES}_K(i) \\quad \\text{for } i=0,1,2,\\dots"}
      </BlockMath>

      <p>
        <strong>Hash-based (DRBGs):</strong> Same idea, using a hash function:
      </p>
      <BlockMath>{"R_i = \\text{SHA256}(K \\| i)"}</BlockMath>

      <h3>Exercise: LCG</h3>

      <p>
        Generate the first 10 values of an LCG with{" "}
        <Latex>{"m=16, a=5, c=3, X_0=7"}</Latex>:
      </p>

      <CodeCell
        code={`let m = 16u64;
let a = 5u64;
let c = 3u64;
let mut x = 7u64;

for i in 0..10 {
    x = (a * x + c) % m;
    println!("X_{} = {}", i + 1, x);
}`}
        label="Rust"
      />

      <hr />

      {/* ── 5. Elliptic Curves ───────────────────────────────────────── */}
      <h2>5. Elliptic Curves</h2>

      <p>
        Elliptic curves are one of the most elegant tools in modern
        cryptography. For crypto, an elliptic curve is defined by:
      </p>

      <BlockMath>{"y^2 = x^3 + ax + b \\pmod{p}"}</BlockMath>

      <p>
        where <Latex>p</Latex> is a large prime, and <Latex>a</Latex>,{" "}
        <Latex>b</Latex> are parameters. The solutions{" "}
        <Latex>{"(x, y)"}</Latex> plus a special &ldquo;point at
        infinity&rdquo; form a <strong>group</strong>.
      </p>

      <h3>Adding Points (The Group Law)</h3>
      <ol>
        <li>
          Draw the line through <Latex>P</Latex> and <Latex>Q</Latex>.
        </li>
        <li>
          Find the third intersection point <Latex>R</Latex> with the curve.
        </li>
        <li>
          Reflect <Latex>R</Latex> across the x-axis: this is{" "}
          <Latex>{"P+Q"}</Latex>.
        </li>
      </ol>

      <h3>Scalar Multiplication &amp; ECDLP</h3>

      <BlockMath>
        {"Q = k \\cdot P = \\underbrace{P + P + \\dots + P}_{k\\ \\text{times}}"}
      </BlockMath>

      <ul>
        <li>
          <strong>Easy:</strong> Given <Latex>P</Latex> and <Latex>k</Latex>,
          computing <Latex>{"Q = kP"}</Latex> is efficient.
        </li>
        <li>
          <strong>Hard:</strong> Given <Latex>P</Latex> and <Latex>Q</Latex>,
          finding <Latex>k</Latex> is believed to be hard. This is the{" "}
          <strong>Elliptic Curve Discrete Logarithm Problem (ECDLP)</strong>.
        </li>
      </ul>

      <h3>Diffie–Hellman on Curves</h3>

      <ul>
        <li>
          Alice picks <Latex>a</Latex>, computes <Latex>{"A = aP"}</Latex>.
        </li>
        <li>
          Bob picks <Latex>b</Latex>, computes <Latex>{"B = bP"}</Latex>.
        </li>
        <li>
          Shared secret:{" "}
          <Latex>{"S = aB = abP = bA"}</Latex>.
        </li>
      </ul>

      <h3>Pairings: The Bridge to zkSNARKs</h3>

      <p>
        For zkSNARKs, we need a <strong>bilinear map</strong> (pairing):
      </p>

      <BlockMath>{"e: G_1 \\times G_2 \\to G_T"}</BlockMath>

      <p>
        with the property:
      </p>

      <BlockMath>{"e(aP, bQ) = e(P,Q)^{ab}"}</BlockMath>

      <p>
        This allows us to <strong>multiply values in the exponent</strong> —
        performing multiplication on encrypted data. It allows us to encode
        polynomial relationships and verify them efficiently. That&apos;s why{" "}
        <strong>pairing-friendly elliptic curves</strong> (like BLS12-381) are
        used in zkSNARKs.
      </p>

      <h3>Exercise: Point Check</h3>

      <p>
        Verify if <Latex>{"(2, 4)"}</Latex> lies on the curve{" "}
        <Latex>{"y^2 = x^3 + 2x + 2 \\pmod{17}"}</Latex>:
      </p>

      <CodeCell
        code={`let x: u64 = 2;
let y: u64 = 4;
let p: u64 = 17;

let lhs = (y * y) % p;
let rhs = (x * x * x + 2 * x + 2) % p;

println!("LHS (y^2 mod p) = {}", lhs);
println!("RHS (x^3 + 2x + 2 mod p) = {}", rhs);

if lhs == rhs {
    println!("({}, {}) IS on the curve!", x, y);
} else {
    println!("({}, {}) is NOT on the curve.", x, y);
}`}
        label="Rust"
      />

      <hr />

      <h2>Summary</h2>

      <table>
        <thead>
          <tr>
            <th>Concept</th>
            <th>What it gives us</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Hash functions</td>
            <td>Data integrity, one-way commitment</td>
          </tr>
          <tr>
            <td>Finite fields</td>
            <td>Predictable, bounded arithmetic for cryptography</td>
          </tr>
          <tr>
            <td>Polynomials</td>
            <td>Encoding data, secret sharing, error correction</td>
          </tr>
          <tr>
            <td>PRNGs</td>
            <td>On-demand secure randomness</td>
          </tr>
          <tr>
            <td>Elliptic curves &amp; pairings</td>
            <td>Compact keys, encrypted multiplication, zkSNARKs</td>
          </tr>
        </tbody>
      </table>

      <p>
        We now have the <strong>mathematical bedrock</strong> for the
        sophisticated cryptographic structures we will assemble in the next
        modules.
      </p>
    </LessonLayout>
  );
}
