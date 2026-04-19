use ark_bls12_381::{Bls12_381, Fr, G1Projective as G1, G2Projective as G2};
use ark_ec::{pairing::Pairing, Group};
use ark_ff::{One, Zero};
use ark_poly::{
    polynomial::univariate::DensePolynomial, univariate::DenseOrSparsePolynomial, DenseUVPolynomial,
    Polynomial,
};
use ark_std::{test_rng, UniformRand};

use module1::lagrange_interpolate;

#[derive(Debug, Clone, Copy)]
enum GateOp {
    Mul,
    Add,
}

#[derive(Debug)]
struct Gate {
    op: GateOp,
    left: usize,
    right: usize,
    output: usize,
}

const P: i64 = 101;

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
    println!("\nCorrect! {}^3 + {}^2 = {}", x, x, wires[4]);
}

fn dot(row: &[i64], c: &[i64]) -> i64 {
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

    // L, R, O matrices (each row is one multiplication gate)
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

    println!();
    if all_satisfied {
        println!("All constraints satisfied! The witness is valid.");
    } else {
        println!("Some constraints failed — the witness is invalid.");
    }
}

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

    println!("\n=== Checking f == h (they are NOT equal) ===");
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
}

fn scale_poly(p: &DensePolynomial<Fr>, s: Fr) -> DensePolynomial<Fr> {
    DensePolynomial::from_coefficients_vec(p.coeffs.iter().map(|c| *c * s).collect())
}

fn add_polys(a: &DensePolynomial<Fr>, b: &DensePolynomial<Fr>) -> DensePolynomial<Fr> {
    a + b
}

pub fn qap_demo() {
    // Gate indices as field elements: gates numbered 1, 2, 3
    let gate_xs: Vec<Fr> = (1u64..=3).map(Fr::from).collect();

    // ── Sub-polynomials for each wire ──────────────────────────────────────────
    // Wires: C1=x, C2=x^2, C3=x^3, C4=x^2, C5=x^3+x^2
    // Gates: 1: C1*C1->C2,  2: C2*C1->C3,  3: C1*C1->C4
    //
    // L_i values at [gate1, gate2, gate3]:
    //   L1: [1, 0, 1]  (C1 is left input at gates 1 and 3)
    //   L2: [0, 1, 0]  (C2 is left input at gate 2 only)
    let l1 = lagrange_interpolate(&gate_xs, &[Fr::from(1u64), Fr::from(0u64), Fr::from(1u64)]);
    let l2 = lagrange_interpolate(&gate_xs, &[Fr::from(0u64), Fr::from(1u64), Fr::from(0u64)]);

    // R_i values at [gate1, gate2, gate3]:
    //   R1: [1, 1, 1]  (C1 is right input at all gates)
    let r1 = lagrange_interpolate(&gate_xs, &[Fr::from(1u64), Fr::from(1u64), Fr::from(1u64)]);

    // O_i values at [gate1, gate2, gate3]:
    //   O2: [1, 0, 0]  (C2 is output of gate 1)
    //   O3: [0, 1, 0]  (C3 is output of gate 2)
    //   O4: [0, 0, 1]  (C4 is output of gate 3)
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
    println!(
        "  C5 = {:?} (expected {})",
        c5,
        3i64.pow(3) + 3i64.pow(2)
    );

    // ── Build L(x), R(x), O(x) ─────────────────────────────────────────────────
    let l_poly = add_polys(&scale_poly(&l1, c1), &scale_poly(&l2, c2));
    let r_poly = scale_poly(&r1, c1);
    let o_poly = add_polys(
        &add_polys(&scale_poly(&o2, c2), &scale_poly(&o3, c3)),
        &scale_poly(&o4, c4),
    );

    // ── Verify L, R, O at each gate ────────────────────────────────────────────
    for (k, &gx) in gate_xs.iter().enumerate() {
        let l_at_k = l_poly.evaluate(&gx);
        let r_at_k = r_poly.evaluate(&gx);
        let o_at_k = o_poly.evaluate(&gx);
        let check = l_at_k * r_at_k == o_at_k;
        println!(
            "Gate {}: L={:?} * R={:?} = O={:?} → {}",
            k + 1,
            l_at_k,
            r_at_k,
            o_at_k,
            if check { "✓" } else { "✗" }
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

    let w_dense = DenseOrSparsePolynomial::from(w_poly.clone());
    let g_dense = DenseOrSparsePolynomial::from(g_poly.clone());

    let (h_poly, remainder) = w_dense
        .divide_with_q_and_r(&g_dense)
        .expect("Division failed");

    println!("W(x) degree = {}", w_poly.degree());
    println!("G(x) degree = {}", g_poly.degree());
    println!("H(x) degree = {}", h_poly.degree());
    println!();

    let is_divisible = remainder.coeffs.iter().all(|c| c.is_zero());
    if is_divisible {
        println!("✓ W(x) is exactly divisible by G(x).");
        println!("  This confirms the witness (C1..C5) satisfies all constraints!");
    } else {
        println!("✗ W(x) is NOT divisible by G(x). The witness is invalid.");
    }
}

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
    println!("\nBilinearity confirmed: the pairing multiplies values in the exponent.");
    println!("This is what makes the final divisibility check possible.");
}

/// Exercise: build a QAP for the circuit z = a * b with a=4, b=5, z=20.
/// Witness vector: c = [1, C1=a, C2=b, C3=z]. One multiplication gate: C1 * C2 = C3.
pub fn exercise() {
    // Task 1: witness values
    let _c0 = Fr::one();
    let c1 = Fr::from(4u64);
    let c2 = Fr::from(5u64);
    let c3 = c1 * c2; // z = a * b = 20

    // Task 2: sub-polynomials (one gate at index 1, so each is a constant polynomial)
    let l1 = DensePolynomial::from_coefficients_vec(vec![Fr::one()]);
    let r2 = DensePolynomial::from_coefficients_vec(vec![Fr::one()]);
    let o3 = DensePolynomial::from_coefficients_vec(vec![Fr::one()]);

    // Task 3: L(x) = C1*L1(x), R(x) = C2*R2(x), O(x) = C3*O3(x)
    let l_poly = scale_poly(&l1, c1);
    let r_poly = scale_poly(&r2, c2);
    let o_poly = scale_poly(&o3, c3);

    // Task 4: W(x) = L(x)*R(x) - O(x), G(x) = (x - 1)
    let neg_o: DensePolynomial<Fr> = DensePolynomial::from_coefficients_vec(
        o_poly.coeffs.iter().map(|c| -*c).collect(),
    );
    let w_poly: DensePolynomial<Fr> = &(&l_poly * &r_poly) + &neg_o;

    let g_poly =
        DensePolynomial::from_coefficients_vec(vec![-Fr::one(), Fr::one()]); // (x - 1)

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
    println!("\nAll tasks complete! You have built a QAP from scratch.");
}
