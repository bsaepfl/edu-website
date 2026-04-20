# Course source material

Raw artifacts each course was built from. Not rendered by the Next.js app —
these are the sources from which the polished lessons (under
`src/app/modules/<slug>/`) are derived.

## Layout

```
content/
└── zksnarks-101/
    ├── module-1/        Foundations — notebook drafts
    ├── module-2/        From computation to polynomials — notebook drafts
    ├── module-3/        From SARK to zk-SNARK — notebook drafts
    ├── artifacts/       SVG diagrams (Excalidraw exports)
    ├── assets/          Raw images & visual assets
    └── snarks.pdf       Reference text
```

When adding a new course, create a new folder here named after its slug
(matching the `slug` field in `src/data/modules.ts`).
