export interface ModuleLesson {
  title: string;
  description: string;
  duration: string;
  available?: boolean;
}

export interface CourseModule {
  slug: string;
  externalUrl?: string;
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
    slug: "bsa-resource-hub",
    externalUrl:
      "https://oval-runner-6a9.notion.site/Home-344d6b0153aa807e9646daee1e6a7b4a",
    title: "BSA Education Resource Hub",
    subtitle: "A guided path through Web3 and blockchain",
    description:
      "Start with the essentials, then move through curated learning paths, builder tools, and foundational references from the BSA Education team.",
    difficulty: "Beginner",
    totalDuration: "Self-paced",
    lessonsCount: 4,
    tags: ["Blockchain", "Web3", "Learning paths", "Resources"],
    status: "available",
    prerequisites: [],
    authors: ["BSA Education Team"],
    lessons: [],
  },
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
    authors: ["Antoine Heurtier", "Paul Quesnot", "Alex Havlin", "Antoine Lepin", "Charles Dupouy"],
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
];
