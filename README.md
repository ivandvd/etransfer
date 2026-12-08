# E-Transfer

Monorepo for E-Transfer, a planned layer for exchanging medical data between care providers in Poland, imaging first. A study is encrypted at the source, split into fragments spread over storage nodes, and a private permissioned ledger holds only digests, signatures and access grants.

## Apps

- `apps/landing` – the public page. Polish at `/`, English at `/en/`. Vite, React, TypeScript, Tailwind; both pages prerendered to static HTML. See `docs/I18N.md`.

Later apps (gateway, control plane, storage node, ledger contract, portals) join this repository and share the landing page's design tokens.

## Run

```sh
npm install
npm run dev          # http://127.0.0.1:5240/  and  /en/
npm run build        # apps/landing/dist, both languages, prerendered
npm run typecheck
```

## Rules for the page

- Planned tense throughout. The system is being designed; the page never claims a live service. "Designed for", never "compliant".
- No statistics without a verified source. No partner or institution logos. No backers named without written confirmation.
- The figure is the mechanism itself, run for real in the browser: WebCrypto AES-256-GCM per image, SHA-256 digests, a Merkle root, a manifest digest, the study key sealed with RSA-OAEP for the recipient. The ledger is a simulated hash chain and the page says so. Nothing in the figure is a faked animation.
- Copy is written in Polish first, in the vocabulary of the client's product description, and translated to English after.
- One easing curve, calm motion, no glow, nothing cut off at a section edge, hairline grid.

## Images

- `apps/landing/public/band-photo.jpg` is an Unsplash photo (clinicians reviewing scans), used under the Unsplash License, which allows commercial use without attribution. Replace it with the client's own photo when one exists.
- `apps/landing/public/holo-strip.webp` and `holo-bars.webp` are drawn by `apps/landing/scripts/holo.py`: our own holographic textures, not copied from anywhere.

## Where things are

- `apps/landing/src/copy` – both language decks; `types.ts` is the contract, so a missing string fails the type-check.
- `apps/landing/src/engine` – the crypto run (`study.ts`), the placement and repair rules (`placement.ts`), the hash chain (`ledger.ts`), the controller (`useRun.ts`).
- `apps/landing/src/figure` – the drawn mechanism, a pure function of the run state.
- `apps/landing/scripts/prerender.mjs` – renders both pages after the build.
