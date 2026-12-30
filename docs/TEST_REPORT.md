# Synthetic demo verification

Tested 30 December 2026 on Linux with Node 24.22.3 and Chromium 156.0.8078.79. The tested application commit is [d0f7916](https://github.com/ibrahemheba2003-web/nerve-recovery-map/commit/d0f7916ee4e692c63d7768684354418a1200e628). Fixtures, hand landmarks and video were synthetic. No person was examined.

| Check | Result | Scope |
|---|---|---|
| Original PR #1 baseline | 13/13 unit and 10/10 browser passed | Replayed unchanged at `1ef66af` using `npm run test:baseline` |
| Current unit suite | 24/24 passed | Guided sequences, skipping, untouched storage, camera confirmation, rotation on both sides, mirrored input, low-confidence rejection, hand matching, timing, orientation, coordinate transforms, ambiguous regions, empty exams, flags, backup schema, chronology and comparison |
| Current Chromium suite | 23/23 passed | Numbered median and ulnar paths, partial exams, mobile rotation, mirror re-lock, revoking ambiguous proposals, creation, search, deletion, import/export, keyboard, manual exam, revisions, print request, SWM, mobile layout, stale tabs, camera lifecycle, simulated proposals |
| Build and dependencies | Passed | `npm ci`, `npm run build`, generated file consistency, `git diff --check` and `npm audit` with zero reported vulnerabilities |
| Visual smoke check | Passed | Inspected Arabic desktop and mobile views, manual entry and a generated two-page synthetic report |
| Direct CDN camera initialization | Failed in managed Chromium | The browser reported `ERR_CERT_AUTHORITY_INVALID` for the pinned jsDelivr module. Manual fallback remained available. |
| Real model with synthetic blank video | Initialized in a separate smoke run | The same public JS, WebAssembly and model assets were fetched with a TLS-verifying client and supplied to Chromium through test routes. This does not verify a physical camera, a hand detection or the production CDN path. |
| Workflow comparison | 18/18 synthetic visits verified | Six rounds per build with the same 11 sites, responses and one pain flag. [Results and negative probes](WORKFLOW_COMPARISON.md) |

## Regression policy

The old suite intentionally expected behavior now prohibited, including continuing a stream on Safety navigation, preserving a broken dwell through a gap, accepting duplicate codes and reporting improvement. Guided selection is explicitly restored for suggestions only. The active suite checks that neither selecting a manual site nor confirming a camera proposal creates a result. The historical suite stays pinned, and the corresponding active tests assert the new contract. An intermediate overlap test initially used identical simulated palms for two roles. The final tests distinguish the dwell scenario from an ambiguous overlap that must pause.

Physical testing remains outstanding for the browser camera permission UI, iOS/Safari, Firefox, camera alignment, occlusions, skin tones, gloves, lighting, stylus visibility, physical contact, pressure, response reliability or clinical outcomes. No clinical or regulatory inference follows from the automated results. See [the review notes](CLINICAL_REVIEW.md).
