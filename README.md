# BSA Education

Monorepo for [edu.bsaepfl.ch](https://edu.bsaepfl.ch), the education platform of the
Blockchain Student Association at EPFL.

## Repository layout

```
.
├── edu.bsaepfl.ch/          Next.js app served at edu.bsaepfl.ch
│   ├── src/                 App routes, components, data
│   └── content/             Raw course material (notebooks, PDFs, images)
│       └── zksnarks-101/    zkSNARKs 101 source material
├── rust-code/               Submodule: companion Rust exercises
│                            https://github.com/Antoinehrtr/zksnarks101-code
└── venv/                    Local Python venv (gitignored, for notebooks)
```

## Website (edu.bsaepfl.ch)

See [`edu.bsaepfl.ch/README.md`](./edu.bsaepfl.ch/README.md).

```bash
cd edu.bsaepfl.ch
pnpm install
pnpm dev
```

## Course source material

The `edu.bsaepfl.ch/content/` folder holds the raw material each course was built
from: Jupyter notebooks, PDFs, diagrams. These are the source artifacts — the
polished lessons live in the Next.js app's route files under
`edu.bsaepfl.ch/src/app/modules/<slug>/`.

## Companion code

The `rust-code/` submodule holds the Rust exercises referenced throughout the
zkSNARKs 101 lessons. Fetch it with:

```bash
git submodule update --init --recursive
```
