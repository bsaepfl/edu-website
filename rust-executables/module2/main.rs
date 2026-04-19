use module2::{circuit_demo, exercise, pairing_demo, qap_demo, r1cs_demo, schwartz_zippel_demo};

fn main() {
    // 1. Arithmetic circuit for y = x^3 + x^2
    circuit_demo();
    println!();

    // 2. R1CS witness verification
    r1cs_demo();
    println!();

    // 3. Schwartz-Zippel lemma over a small field
    schwartz_zippel_demo();
    println!();

    // 4. QAP: sub-polynomials, L/R/O, W = L·R − O divisible by G
    qap_demo();
    println!();

    // 5. Pairing bilinearity on BLS12-381
    pairing_demo();
    println!();

    // 6. Exercise: QAP for z = a · b
    exercise();
}
