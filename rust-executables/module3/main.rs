use module3::{
    kzg_demo, proving_demo, qap_demo, setup_demo, tampering_demo, verification_demo,
};

fn main() {
    // 1. Trusted setup — produce the proving and verification keys
    setup_demo();
    println!();

    // 2. QAP: Lagrange interpolation, L·R − O divisible by T(x)
    qap_demo();
    println!();

    // 3. Proving: unblinded + blinded proofs with fresh randomness
    proving_demo();
    println!();

    // 4. Verification: full honest proof accepted via pairing equation
    verification_demo();
    println!();

    // 5. Tampering: wrong output and modified C are rejected
    tampering_demo();
    println!();

    // 6. KZG-style commitment and pairing-based opening check
    kzg_demo();
}
