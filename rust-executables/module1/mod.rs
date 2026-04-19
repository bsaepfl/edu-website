use ark_bls12_381::{Fq, Fr};
use ark_ff::{Field, Zero};
use ark_poly::{
    polynomial::univariate::{DensePolynomial, SparsePolynomial},
    DenseUVPolynomial, Polynomial,
};
use sha2::{Digest, Sha256};

pub fn sha256_demo() {
    println!("--- SHA-256 Demo ---");

    let mut hasher: Sha256 = Sha256::new();
    let message = "This is a secret text";
    hasher.update(message);
    let result = hasher.finalize();

    println!("Message = {:?}", message);
    println!("SHA-256 = {:x}", result);
}

/// Returns the dense representation of f(x) = 4x^5 + 2x^2 + 3x + 1
pub fn dense_polynomial() -> DensePolynomial<Fq> {
    DensePolynomial::from_coefficients_vec(vec![
        Fq::from(1u64),
        Fq::from(3u64),
        Fq::from(2u64),
        Fq::from(0u64),
        Fq::from(0u64),
        Fq::from(4u64),
    ])
}

/// Returns the sparse representation with only the non-zero terms
pub fn sparse_polynomial() -> SparsePolynomial<Fq> {
    SparsePolynomial::from_coefficients_slice(&[
        (0, Fq::from(1u64)),
        (1, Fq::from(3u64)),
        (2, Fq::from(2u64)),
        (5, Fq::from(4u64)),
    ])
}

/// Evaluates any dense univariate polynomial at x
pub fn evaluate_dense(poly: &DensePolynomial<Fq>, x: Fq) -> Fq {
    poly.evaluate(&x)
}

/// Computes f'(x) explicitly for the dense polynomial
pub fn differentiate_dense(poly: &DensePolynomial<Fq>) -> DensePolynomial<Fq> {
    let coeffs = poly.coeffs();
    if coeffs.len() <= 1 {
        return DensePolynomial::from_coefficients_vec(vec![]);
    }
    let derived: Vec<Fq> = coeffs
        .iter()
        .enumerate()
        .skip(1)
        .map(|(i, coeff)| Fq::from(i as u64) * coeff)
        .collect();
    DensePolynomial::from_coefficients_vec(derived)
}

/// Demonstrates polynomial evaluation and differentiation
pub fn polynomial_demo() {
    let dense = dense_polynomial();
    let sparse = sparse_polynomial();
    let x = Fq::from(3u64);

    assert_eq!(evaluate_dense(&dense, x), sparse.evaluate(&x));
    let expected = Fq::from(4u64) * x.pow([5])
        + Fq::from(2u64) * x.pow([2])
        + Fq::from(3u64) * x
        + Fq::from(1u64);
    assert_eq!(evaluate_dense(&dense, x), expected);

    let derivative = differentiate_dense(&dense);
    let expected_derivative = Fq::from(20u64) * x.pow([4]) + Fq::from(4u64) * x + Fq::from(3u64);
    assert_eq!(evaluate_dense(&derivative, x), expected_derivative);

    println!("Polynomial evaluation and differentiation: all checks passed.");
}

pub fn rs_encode(message: &[Fr], eval_points: &[Fr]) -> Vec<Fr> {
    let poly = DensePolynomial::from_coefficients_slice(message);
    eval_points.iter().map(|x| poly.evaluate(x)).collect()
}

/// Lagrange interpolation over Fr. Given points xs and values ys,
/// returns the unique polynomial of degree < n passing through them.
pub fn lagrange_interpolate(xs: &[Fr], ys: &[Fr]) -> DensePolynomial<Fr> {
    let n = xs.len();
    assert_eq!(n, ys.len());

    let mut result = DensePolynomial::from_coefficients_vec(vec![Fr::zero()]);
    for i in 0..n {
        let mut basis = DensePolynomial::from_coefficients_vec(vec![Fr::from(1u64)]);
        let mut denom = Fr::from(1u64);
        for j in 0..n {
            if j == i {
                continue;
            }
            let factor = DensePolynomial::from_coefficients_vec(vec![-xs[j], Fr::from(1u64)]);
            basis = &basis * &factor;
            denom *= xs[i] - xs[j];
        }
        let scale = ys[i] * denom.inverse().expect("xs must be distinct");
        let scaled = DensePolynomial::from_coefficients_vec(
            basis.coeffs.iter().map(|c| *c * scale).collect(),
        );
        result = &result + &scaled;
    }
    result
}

pub fn rs_demo() {
    // Message: m = [2, 1, 4] => m(x) = 2 + x + 4x^2
    let message = vec![Fr::from(2u64), Fr::from(1u64), Fr::from(4u64)];
    let all_points: Vec<Fr> = (0u64..5).map(Fr::from).collect();

    // Encode: evaluate at alpha_0..alpha_4
    let codeword = rs_encode(&message, &all_points);
    println!("Codeword (5 evaluation points):");
    for (i, sym) in codeword.iter().enumerate() {
        println!("  m({}) = {:?}", i, sym);
    }

    // Simulate erasure: only keep first k=3 symbols (indices 0,1,2)
    let recovery_xs: Vec<Fr> = all_points[..3].to_vec();
    let recovery_ys: Vec<Fr> = codeword[..3].to_vec();

    // Recover polynomial from 3 points
    let recovered = lagrange_interpolate(&recovery_xs, &recovery_ys);

    // Verify: recovered polynomial matches original message coefficients
    let m0 = recovered.evaluate(&Fr::from(0u64));
    let original_at_0 = Fr::from(2u64);
    assert_eq!(m0, original_at_0);
    println!(
        "\nRecovered m(0) = {:?} (expected 2). Matches: {}",
        m0,
        m0 == original_at_0
    );
    println!("RS recovery from k=3 out of n=5 symbols: success.");
}
