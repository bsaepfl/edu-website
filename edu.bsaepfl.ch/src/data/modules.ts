export interface ModuleLesson {
  title: string;
  description: string;
  duration: string;
  available?: boolean;
}

export interface CourseModule {
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  totalDuration: string;
  lessonsCount: number;
  tags: string[];
  status: "available" | "coming-soon";
  lessons: ModuleLesson[];
  prerequisites: string[];
  authors: string[];
}

export const modules: CourseModule[] = [
  {
    slug: "zksnarks-101",
    title: "zkSNARKs 101",
    subtitle: "From zero to zero-knowledge",
    description:
      "A hands-on, from-first-principles introduction to zero-knowledge Succinct Non-interactive Arguments of Knowledge. You will build up the full machinery — finite fields, polynomials, elliptic curves, arithmetic circuits, R1CS, QAP, and Groth16 — with Rust and Arkworks exercises along the way.",
    difficulty: "Intermediate",
    totalDuration: "12 hours",
    lessonsCount: 3,
    tags: ["Cryptography", "Zero-Knowledge Proofs", "Rust", "Arkworks"],
    status: "available",
    prerequisites: [
      "Basic linear algebra",
      "Comfort with at least one programming language",
    ],
    authors: ["Antoine Heurtier", "BSA Research Division"],
    lessons: [
      {
        title: "Module 1 — Foundations",
        description:
          "Hash functions, finite fields & modular arithmetic, polynomials over finite fields, pseudo-random number generators, and elliptic curves.",
        duration: "4 hours",
        available: true,
      },
      {
        title: "Module 2 — From Computation to Polynomials",
        description:
          "Arithmetic circuits, R1CS, Schwartz–Zippel lemma, Quadratic Arithmetic Programs (QAP), knowledge-of-exponent, and encrypted arithmetic with pairings.",
        duration: "4 hours",
        available: true,
      },
      {
        title: "Module 3 — From SARK to zk-SNARK",
        description:
          "Trusted setup & SRS, zero-knowledge via randomization, the Groth16 pairing equation end-to-end in Rust, plus a bonus KZG polynomial commitment.",
        duration: "4 hours",
        available: true,
      },
    ],
  },
  {
    slug: "defi-fundamentals",
    title: "DeFi Fundamentals",
    subtitle: "Understanding decentralized finance",
    description:
      "Explore the building blocks of decentralized finance — from AMMs and lending protocols to yield strategies and risk management. Includes Solidity exercises on Ethereum testnets.",
    difficulty: "Beginner",
    totalDuration: "8 hours",
    lessonsCount: 4,
    tags: ["DeFi", "Solidity", "Ethereum", "Smart Contracts"],
    status: "coming-soon",
    prerequisites: ["Basic understanding of blockchain"],
    authors: ["BSA Research Division"],
    lessons: [
      {
        title: "Module 1 — What is DeFi?",
        description:
          "From traditional finance to programmable money. The composability thesis.",
        duration: "2 hours",
      },
      {
        title: "Module 2 — Automated Market Makers",
        description:
          "Constant product formula, liquidity provision, impermanent loss.",
        duration: "2 hours",
      },
      {
        title: "Module 3 — Lending & Borrowing",
        description:
          "Overcollateralization, liquidation mechanics, interest rate models.",
        duration: "2 hours",
      },
      {
        title: "Module 4 — Risks & Security",
        description:
          "Oracle manipulation, flash loan attacks, smart contract auditing basics.",
        duration: "2 hours",
      },
    ],
  },
  {
    slug: "solidity-101",
    title: "Solidity 101",
    subtitle: "Your first smart contract",
    description:
      "Write, test, and deploy smart contracts on Ethereum. From Solidity syntax to advanced patterns like proxies and gas optimization.",
    difficulty: "Beginner",
    totalDuration: "10 hours",
    lessonsCount: 5,
    tags: ["Solidity", "Ethereum", "Smart Contracts", "Foundry"],
    status: "coming-soon",
    prerequisites: ["Programming experience in any language"],
    authors: ["BSA Research Division"],
    lessons: [
      {
        title: "Module 1 — Blockchain Basics",
        description: "Transactions, blocks, EVM, gas.",
        duration: "2 hours",
      },
      {
        title: "Module 2 — Solidity Syntax",
        description: "Types, functions, visibility, storage vs memory.",
        duration: "2 hours",
      },
      {
        title: "Module 3 — Testing with Foundry",
        description: "Unit tests, fuzz testing, fork testing.",
        duration: "2 hours",
      },
      {
        title: "Module 4 — Common Patterns",
        description: "ERC-20, ERC-721, access control, upgradeable contracts.",
        duration: "2 hours",
      },
      {
        title: "Module 5 — Gas Optimization",
        description:
          "Storage packing, calldata vs memory, assembly basics.",
        duration: "2 hours",
      },
    ],
  },
  {
    slug: "mev-101",
    title: "MEV 101",
    subtitle: "The invisible hand of blockchain",
    description:
      "Understand Maximal Extractable Value — how it works, its impact on users, and the cutting-edge research trying to solve it. From sandwich attacks to PBS and SUAVE.",
    difficulty: "Advanced",
    totalDuration: "6 hours",
    lessonsCount: 3,
    tags: ["MEV", "Ethereum", "Research", "PBS"],
    status: "coming-soon",
    prerequisites: [
      "Understanding of Ethereum transactions",
      "Basic DeFi knowledge",
    ],
    authors: ["BSA Research Division"],
    lessons: [
      {
        title: "Module 1 — What is MEV?",
        description:
          "Transaction ordering, frontrunning, backrunning, sandwich attacks.",
        duration: "2 hours",
      },
      {
        title: "Module 2 — The MEV Supply Chain",
        description: "Searchers, builders, relays, proposers. Flashbots and MEV-Boost.",
        duration: "2 hours",
      },
      {
        title: "Module 3 — The Future of MEV",
        description:
          "Proposer-Builder Separation, encrypted mempools, SUAVE, order flow auctions.",
        duration: "2 hours",
      },
    ],
  },
];
