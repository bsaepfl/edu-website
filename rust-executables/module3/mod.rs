use ark_bls12_381::{Bls12_381, Fr, G1Projective as G1, G2Projective as G2};
use ark_ec::{pairing::Pairing, CurveGroup, Group};
use ark_ff::{Field, One, Zero};
use ark_poly::{
    polynomial::univariate::{DenseOrSparsePolynomial, DensePolynomial},
    DenseUVPolynomial, Polynomial,
};
use ark_std::{test_rng, UniformRand};

use module1::lagrange_interpolate;

#[derive(Clone, Debug)]
pub struct ProvingKey {
    alpha_g1: G1,
    beta_g1: G1,
    beta_g2: G2,
    gamma_g2: G2,
    delta_g1: G1,
    delta_g2: G2,
    l_tau_g1: Vec<G1>,
    r_tau_g1: Vec<G1>,
    r_tau_g2: Vec<G2>,
    k_private_over_delta: Vec<G1>,
    h_query_g1: Vec<G1>,
    k_public_over_gamma: Vec<G1>,
}

#[derive(Clone, Debug)]
pub struct VerificationKey {
    alpha_g1: G1,
    beta_g2: G2,
    gamma_g2: G2,
    delta_g2: G2,
    ic: Vec<G1>,
}

#[derive(Clone, Debug)]
pub struct UnblindedProof {
    pub a0: G1,
    pub b0_g1: G1,
    pub b0_g2: G2,
    pub c0: G1,
    pub h_coeffs: Vec<Fr>,
}

#[derive(Clone, Debug)]
pub struct Proof {
    pub a: G1,
    pub b: G2,
    pub c: G1,
}

fn sample_nonzero<R: ark_std::rand::Rng + ?Sized>(rng: &mut R) -> Fr {
    loop {
        let value = Fr::rand(rng);
        if !value.is_zero() {
            return value;
        }
    }
}

fn scale_poly(poly: &DensePolynomial<Fr>, scalar: Fr) -> DensePolynomial<Fr> {
    DensePolynomial::from_coefficients_vec(poly.coeffs.iter().map(|c| *c * scalar).collect())
}

fn selector_polys() -> (
    Vec<DensePolynomial<Fr>>,
    Vec<DensePolynomial<Fr>>,
    Vec<DensePolynomial<Fr>>,
    DensePolynomial<Fr>,
) {
    let zero_poly = DensePolynomial::from_coefficients_vec(vec![Fr::zero()]);
    let gate_xs: Vec<Fr> = (1u64..=3).map(Fr::from).collect();

    // Gate 3 encodes the linear relation (x^3 + x^2 - y) * 1 = 0.
    let l_y = lagrange_interpolate(&gate_xs, &[Fr::zero(), Fr::zero(), -Fr::one()]);
    let l_x = lagrange_interpolate(&gate_xs, &[Fr::one(), Fr::zero(), Fr::zero()]);
    let l_x2 = lagrange_interpolate(&gate_xs, &[Fr::zero(), Fr::one(), Fr::one()]);
    let l_x3 = lagrange_interpolate(&gate_xs, &[Fr::zero(), Fr::zero(), Fr::one()]);
    let r_one = lagrange_interpolate(&gate_xs, &[Fr::zero(), Fr::zero(), Fr::one()]);
    let r_x = lagrange_interpolate(&gate_xs, &[Fr::one(), Fr::one(), Fr::zero()]);
    let o_x2 = lagrange_interpolate(&gate_xs, &[Fr::one(), Fr::zero(), Fr::zero()]);
    let o_x3 = lagrange_interpolate(&gate_xs, &[Fr::zero(), Fr::one(), Fr::zero()]);

    // Wire order: [1, y, x, x^2, x^3].
    let mut l = vec![zero_poly.clone(); 5];
    let mut r = vec![zero_poly.clone(); 5];
    let mut o = vec![zero_poly; 5];

    l[1] = l_y;
    l[2] = l_x;
    l[3] = l_x2;
    l[4] = l_x3;
    r[0] = r_one;
    r[2] = r_x;
    o[3] = o_x2;
    o[4] = o_x3;

    let t1 = DensePolynomial::from_coefficients_vec(vec![-Fr::from(1u64), Fr::one()]);
    let t2 = DensePolynomial::from_coefficients_vec(vec![-Fr::from(2u64), Fr::one()]);
    let t3 = DensePolynomial::from_coefficients_vec(vec![-Fr::from(3u64), Fr::one()]);
    let target = &(&t1 * &t2) * &t3;

    (l, r, o, target)
}

pub fn build_h(public_inputs: &[Fr], private_wires: &[Fr]) -> DensePolynomial<Fr> {
    let (l_i, r_i, o_i, target_poly) = selector_polys();
    let witness = vec![
        public_inputs[0],
        public_inputs[1],
        private_wires[0],
        private_wires[1],
        private_wires[2],
    ];

    let mut l_poly = DensePolynomial::from_coefficients_vec(vec![Fr::zero()]);
    let mut r_poly = DensePolynomial::from_coefficients_vec(vec![Fr::zero()]);
    let mut o_poly = DensePolynomial::from_coefficients_vec(vec![Fr::zero()]);

    for (wire, poly) in witness.iter().zip(l_i.iter()) {
        l_poly = &l_poly + &scale_poly(poly, *wire);
    }
    for (wire, poly) in witness.iter().zip(r_i.iter()) {
        r_poly = &r_poly + &scale_poly(poly, *wire);
    }
    for (wire, poly) in witness.iter().zip(o_i.iter()) {
        o_poly = &o_poly + &scale_poly(poly, *wire);
    }

    let w_poly = &(&l_poly * &r_poly)
        + &DensePolynomial::from_coefficients_vec(o_poly.coeffs.iter().map(|c| -*c).collect());

    let (h_poly, remainder) = DenseOrSparsePolynomial::from(w_poly)
        .divide_with_q_and_r(&DenseOrSparsePolynomial::from(target_poly))
        .expect("QAP division should succeed");
    assert!(remainder.coeffs.iter().all(|c| c.is_zero()));
    h_poly
}

pub fn setup() -> (ProvingKey, VerificationKey) {
    let mut rng = test_rng();
    let tau = sample_nonzero(&mut rng);
    let alpha = sample_nonzero(&mut rng);
    let beta = sample_nonzero(&mut rng);
    let gamma = sample_nonzero(&mut rng);
    let delta = sample_nonzero(&mut rng);

    let (l_i, r_i, o_i, target_poly) = selector_polys();
    let tau_powers: Vec<Fr> = (0..=1usize)
        .scan(Fr::one(), |state, _| {
            let current = *state;
            *state *= tau;
            Some(current)
        })
        .collect();

    let l_tau: Vec<Fr> = l_i.iter().map(|poly| poly.evaluate(&tau)).collect();
    let r_tau: Vec<Fr> = r_i.iter().map(|poly| poly.evaluate(&tau)).collect();
    let o_tau: Vec<Fr> = o_i.iter().map(|poly| poly.evaluate(&tau)).collect();
    let gamma_inv = gamma.inverse().unwrap();
    let delta_inv = delta.inverse().unwrap();
    let t_tau = target_poly.evaluate(&tau);

    let k_tau: Vec<Fr> = l_tau
        .iter()
        .zip(r_tau.iter())
        .zip(o_tau.iter())
        .map(|((l_val, r_val), o_val)| beta * *l_val + alpha * *r_val + *o_val)
        .collect();

    let pk = ProvingKey {
        alpha_g1: G1::generator() * alpha,
        beta_g1: G1::generator() * beta,
        beta_g2: G2::generator() * beta,
        gamma_g2: G2::generator() * gamma,
        delta_g1: G1::generator() * delta,
        delta_g2: G2::generator() * delta,
        l_tau_g1: l_tau.iter().map(|value| G1::generator() * *value).collect(),
        r_tau_g1: r_tau.iter().map(|value| G1::generator() * *value).collect(),
        r_tau_g2: r_tau.iter().map(|value| G2::generator() * *value).collect(),
        k_private_over_delta: k_tau[2..]
            .iter()
            .map(|value| G1::generator() * (*value * delta_inv))
            .collect(),
        h_query_g1: tau_powers
            .iter()
            .map(|power| G1::generator() * (*power * t_tau * delta_inv))
            .collect(),
        k_public_over_gamma: k_tau[..2]
            .iter()
            .map(|value| G1::generator() * (*value * gamma_inv))
            .collect(),
    };

    let vk = VerificationKey {
        alpha_g1: pk.alpha_g1,
        beta_g2: pk.beta_g2,
        gamma_g2: pk.gamma_g2,
        delta_g2: pk.delta_g2,
        ic: pk.k_public_over_gamma.clone(),
    };

    // Toxic waste (tau, alpha, beta, gamma, delta) goes out of scope here — never leaves setup().
    (pk, vk)
}

pub fn unblinded_proof(
    pk: &ProvingKey,
    public_inputs: &[Fr],
    private_wires: &[Fr],
) -> UnblindedProof {
    let h_poly = build_h(public_inputs, private_wires);
    let witness = vec![
        public_inputs[0],
        public_inputs[1],
        private_wires[0],
        private_wires[1],
        private_wires[2],
    ];

    let mut a0 = pk.alpha_g1;
    let mut b0_g1 = pk.beta_g1;
    let mut b0_g2 = pk.beta_g2;
    for (value, query) in witness.iter().zip(pk.l_tau_g1.iter()) {
        a0 += *query * *value;
    }
    for (value, query) in witness.iter().zip(pk.r_tau_g1.iter()) {
        b0_g1 += *query * *value;
    }
    for (value, query) in witness.iter().zip(pk.r_tau_g2.iter()) {
        b0_g2 += *query * *value;
    }

    let mut c0 = G1::zero();
    for (value, query) in private_wires.iter().zip(pk.k_private_over_delta.iter()) {
        c0 += *query * *value;
    }
    for (coeff, query) in h_poly.coeffs.iter().zip(pk.h_query_g1.iter()) {
        c0 += *query * *coeff;
    }

    UnblindedProof {
        a0,
        b0_g1,
        b0_g2,
        c0,
        h_coeffs: h_poly.coeffs,
    }
}

pub fn blind_proof(pk: &ProvingKey, unblinded: &UnblindedProof, r: Fr, s: Fr) -> Proof {
    let a = unblinded.a0 + pk.delta_g1 * r;
    let b_g1 = unblinded.b0_g1 + pk.delta_g1 * s;
    let b = unblinded.b0_g2 + pk.delta_g2 * s;
    let c = unblinded.c0 + a * s + b_g1 * r - pk.delta_g1 * (r * s);
    Proof { a, b, c }
}

pub fn verify(vk: &VerificationKey, public_output: Fr, proof: &Proof) -> bool {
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

pub fn setup_demo() {
    let (pk, vk) = setup();
    println!(
        "Using pairing-friendly curve: {}",
        core::any::type_name::<Bls12_381>()
    );
    println!("Trusted setup complete for y = x^3 + x^2.");
    println!(
        "  selector queries in G1: L={} R={} H={}",
        pk.l_tau_g1.len(),
        pk.r_tau_g1.len(),
        pk.h_query_g1.len()
    );
    println!("  selector queries in G2: R={}", pk.r_tau_g2.len());
    println!("  public IC elements: {}", vk.ic.len());
    println!(
        "  private K/delta terms: {}",
        pk.k_private_over_delta.len()
    );
    println!("  toxic waste sampled, used, and discarded inside setup().");
}

pub fn qap_demo() {
    // Walkthrough of H(x) construction for witness x=3 of y = x^3 + x^2.
    let x = Fr::from(3u64);
    let x2 = x * x;
    let x3 = x2 * x;
    let y = x3 + x2;

    let gate_xs: Vec<Fr> = (1u64..=3).map(Fr::from).collect();
    let l_y = lagrange_interpolate(&gate_xs, &[Fr::zero(), Fr::zero(), -Fr::one()]);
    let l_x = lagrange_interpolate(&gate_xs, &[Fr::one(), Fr::zero(), Fr::zero()]);
    let l_x2 = lagrange_interpolate(&gate_xs, &[Fr::zero(), Fr::one(), Fr::one()]);
    let l_x3 = lagrange_interpolate(&gate_xs, &[Fr::zero(), Fr::zero(), Fr::one()]);
    let r_one = lagrange_interpolate(&gate_xs, &[Fr::zero(), Fr::zero(), Fr::one()]);
    let r_x = lagrange_interpolate(&gate_xs, &[Fr::one(), Fr::one(), Fr::zero()]);
    let o_x2 = lagrange_interpolate(&gate_xs, &[Fr::one(), Fr::zero(), Fr::zero()]);
    let o_x3 = lagrange_interpolate(&gate_xs, &[Fr::zero(), Fr::one(), Fr::zero()]);

    let l_poly = &(&(&scale_poly(&l_y, y) + &scale_poly(&l_x, x)) + &scale_poly(&l_x2, x2))
        + &scale_poly(&l_x3, x3);
    let r_poly = &scale_poly(&r_one, Fr::one()) + &scale_poly(&r_x, x);
    let o_poly = &scale_poly(&o_x2, x2) + &scale_poly(&o_x3, x3);

    let w_poly = &(&l_poly * &r_poly)
        + &DensePolynomial::from_coefficients_vec(o_poly.coeffs.iter().map(|c| -*c).collect());

    let t1 = DensePolynomial::from_coefficients_vec(vec![-Fr::from(1u64), Fr::one()]);
    let t2 = DensePolynomial::from_coefficients_vec(vec![-Fr::from(2u64), Fr::one()]);
    let t3 = DensePolynomial::from_coefficients_vec(vec![-Fr::from(3u64), Fr::one()]);
    let target_poly = &(&t1 * &t2) * &t3;

    let (h_poly, remainder) = DenseOrSparsePolynomial::from(w_poly.clone())
        .divide_with_q_and_r(&DenseOrSparsePolynomial::from(target_poly.clone()))
        .expect("W(x) should be divisible by T(x)");

    assert!(remainder.coeffs.iter().all(|c| c.is_zero()));
    println!("witness: x={}, x^2={}, x^3={}, y={}", 3, 9, 27, 36);
    println!(
        "deg L = {}, deg R = {}, deg O = {}",
        l_poly.degree(),
        r_poly.degree(),
        o_poly.degree()
    );
    println!(
        "deg W = {}, deg T = {}, deg H = {}",
        w_poly.degree(),
        target_poly.degree(),
        h_poly.degree()
    );
    println!("remainder is zero");
    println!("H(x) coefficients: {:?}", h_poly.coeffs);
}

pub fn proving_demo() {
    let x = Fr::from(3u64);
    let x2 = x * x;
    let x3 = x2 * x;
    let y = x3 + x2;
    let public_inputs = vec![Fr::one(), y];
    let private_wires = vec![x, x2, x3];

    let (pk, _vk) = setup();
    let unblinded = unblinded_proof(&pk, &public_inputs, &private_wires);
    let mut rng = test_rng();
    let r1 = Fr::rand(&mut rng);
    let s1 = Fr::rand(&mut rng);
    let r2 = Fr::rand(&mut rng);
    let s2 = Fr::rand(&mut rng);

    let proof1 = blind_proof(&pk, &unblinded, r1, s1);
    let proof2 = blind_proof(&pk, &unblinded, r2, s2);

    assert!(proof1.a != proof2.a && proof1.b != proof2.b && proof1.c != proof2.c);
    println!("witness: x={}, x^2={}, x^3={}, y={}", 3, 9, 27, 36);
    println!("H(x) coefficients = {:?}", unblinded.h_coeffs);
    println!("proof 1 ≠ proof 2 despite same witness: ✓");
    println!("fresh r,s randomize every proof instance for the same witness.");
}

pub fn verification_demo() {
    let x = Fr::from(3u64);
    let x2 = x * x;
    let x3 = x2 * x;
    let y = x3 + x2;
    let public_inputs = vec![Fr::one(), y];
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
}

pub fn tampering_demo() {
    let x = Fr::from(3u64);
    let x2 = x * x;
    let x3 = x2 * x;
    let y = x3 + x2;
    let public_inputs = vec![Fr::one(), y];
    let private_wires = vec![x, x2, x3];

    let (pk, vk) = setup();
    let unblinded = unblinded_proof(&pk, &public_inputs, &private_wires);
    let mut rng = test_rng();
    let honest_proof = blind_proof(&pk, &unblinded, Fr::rand(&mut rng), Fr::rand(&mut rng));
    let honest_ok = verify(&vk, y, &honest_proof);
    let wrong_output_ok = verify(&vk, y + Fr::one(), &honest_proof);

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
        if honest_ok { "✓" } else { "✗" },
        if wrong_output_ok { "✓" } else { "✗" },
        if tampered_ok { "✓" } else { "✗" },
    );
}

pub fn kzg_demo() {
    fn commit(poly: &DensePolynomial<Fr>, tau_powers_g1: &[G1]) -> G1 {
        poly.coeffs
            .iter()
            .zip(tau_powers_g1.iter())
            .fold(G1::zero(), |acc, (coeff, power)| acc + (*power * *coeff))
    }

    let tau = Fr::from(7u64);
    let tau_powers_g1: Vec<G1> = (0..=2usize)
        .scan(Fr::one(), |state, _| {
            let current = *state;
            *state *= tau;
            Some(G1::generator() * current)
        })
        .collect();
    let tau_g2 = G2::generator() * tau;

    // L_C1(x) = (x - 2)^2 = x^2 - 4x + 4.
    let l_c1 =
        DensePolynomial::from_coefficients_vec(vec![Fr::from(4u64), -Fr::from(4u64), Fr::one()]);
    let commitment = commit(&l_c1, &tau_powers_g1);

    let z = Fr::from(4u64);
    let y = l_c1.evaluate(&z);
    let numerator = &l_c1 + &DensePolynomial::from_coefficients_vec(vec![-y]);
    let divisor = DensePolynomial::from_coefficients_vec(vec![-z, Fr::one()]);
    let (quotient, remainder) = DenseOrSparsePolynomial::from(numerator)
        .divide_with_q_and_r(&DenseOrSparsePolynomial::from(divisor))
        .expect("quotient should exist");
    assert!(remainder.coeffs.iter().all(|c| c.is_zero()));

    let pi = commit(&quotient, &tau_powers_g1);
    let valid_opening = Bls12_381::pairing(
        (commitment - G1::generator() * y).into_affine(),
        G2::generator().into_affine(),
    ) == Bls12_381::pairing(
        pi.into_affine(),
        (tau_g2 - G2::generator() * z).into_affine(),
    );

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
    println!(
        "valid opening: {} | false claim: {}",
        valid_opening, false_claim_ok
    );
}
