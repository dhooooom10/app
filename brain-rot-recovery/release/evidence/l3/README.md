# Phase 3 evidence: performance and stability (2026-12-21)

All runs use the exported web build of this branch in headless Chromium (no device or
emulator is available here). Re-run from the project root after
`npx expo export --platform web --output-dir dist-web`, with Playwright on NODE_PATH.

| File | What | Command |
|---|---|---|
| `soak.json`, `soak.log` | 15-minute loop without reloading: one full game to its result, then the five tabs, garbage collection and a heap, DOM and listener sample after each loop | `MINUTES=15 node release/evidence/l3/scripts/soak.js <out>` |
| `leak.json`, `heapdiff.txt` | Colour Focus 30 times; heap snapshots after game 5 and game 30, compared by object type | `node release/evidence/l3/scripts/leak.js <out>` then `python3 release/evidence/l3/scripts/heapdiff.py snap-5.heapsnapshot snap-30.heapsnapshot 25` |
| `monkey/monkey.json` | 20 minutes of seeded random taps (seed 20261221) across the app, with an error and blank-screen check every 25 actions | `MINUTES=20 SEED=20261221 node release/evidence/l3/scripts/monkey.js <out>` |
| `monkey/blank-*.jpg` | Two of the 34 transient blanks (screen right after a direct jump to a link; text returned within a second) | |
| `motion-tests.txt` | Flash budget and reduce-motion unit tests | `npx jest src/theme/__tests__/flash-budget.test.ts src/theme/__tests__/reduce-motion.test.tsx` |
| `bundle.txt` | Native JavaScript bundle and asset sizes | see the file |
| `tablet/` | 1280×800 and 800×1280 after the content-width fix | `node release/evidence/l3/scripts/tablet.js <out>` |
