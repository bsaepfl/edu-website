use module1::{polynomial_demo, rs_demo, sha256_demo};

fn main() {
    // 1. SHA-256 hashing
    sha256_demo();
    println!();

    // 2. Polynomial evaluation and differentiation
    polynomial_demo();
    println!();

    // 3. Reed-Solomon encoding and recovery via Lagrange interpolation
    rs_demo();
}
