# Synthetic demo verification

Tested 30 December 2026 on Linux with Node 24.22.3 and Chromium 156.0.8078.79. The tested application commit is [51131db](https://github.com/ibrahemheba2003-web/nerve-recovery-map/commit/51131db99550a94d3a9764d9902a031d9aa38dcd). Fixtures, hand landmarks and video were synthetic. No person was examined.

| Check | Result | Scope |
|---|---|---|
| Original PR #1 baseline | 13/13 unit and 10/10 browser passed | Replayed unchanged at `1ef66af` using `npm run test:baseline` |
| Current unit suite | 18/18 passed | Hand matching, timing, orientation, coordinate transforms, ambiguous regions, empty exams, flags, backup schema, chronology and comparison |
| Current Chromium suite | 18/18 passed | Creation, search, deletion, import/export, keyboard, manual exam, revisions, print request, SWM, mobile layout, stale tabs, camera lifecycle, simulated proposals |
| Build and dependencies | Passed | `npm ci`, `npm run build`, generated file consistency, `git diff --check` and `npm audit` with zero reported vulnerabilities |
| Visual smoke check | Passed | Inspected Arabic desktop and mobile views, manual entry and a generated two-page synthetic report |
| Direct CDN camera initialization | Failed in managed Chromium | The browser reported `ERR_CERT_AUTHORITY_INVALID` for the pinned jsDelivr module. Manual fallback remained available. |
| Real model with synthetic blank video | Initialized in a separate smoke run | The same public JS, WebAssembly and model assets were fetched with a TLS-verifying client and supplied to Chromium through test routes. This does not verify a physical camera, a hand detection or the production CDN path. |
| Release contents | Verified | Fetched the [Pages source](https://github.com/ibrahemheba2003-web/nerve-recovery-map/tree/gh-pages). The HTML matched the tested file byte for byte. The only other file is `.nojekyll`. |

## Live release

GitHub Pages reported `built` from `gh-pages` at [2b0058f](https://github.com/ibrahemheba2003-web/nerve-recovery-map/commit/2b0058f80ccea8d9d6adbe52bb4a7226ef66f47b). [The HTTPS demo](https://ibrahemheba2003-web.github.io/nerve-recovery-map/) returned HTTP 200 through a TLS-verifying client. The response and the tested root HTML matched byte for byte. Managed Chromium rejected the network certificate on direct navigation, as it did for the CDN. Routing the verified live response to an isolated 390 × 844 Chromium context passed the manual visit, save and reload smoke check with no page errors. Direct end-user browser connectivity and camera permissions still require a device check.

## Regression policy

The old suite intentionally expected behavior now prohibited, including continuing a stream on Safety navigation, preserving a broken dwell through a gap, accepting duplicate codes, preselecting a guided point, and reporting improvement. The historical suite stays pinned, and the corresponding active tests assert the new contract. An intermediate overlap test initially used identical simulated palms for two roles. The final tests distinguish the dwell scenario from an ambiguous overlap that must pause.

Not exercised on actual devices: browser camera permission UI, iOS/Safari, Firefox, camera alignment, occlusions, skin tones, gloves, lighting, stylus visibility, physical contact, pressure, response reliability or clinical outcomes. No clinical or regulatory inference follows from the automated results. See [the review notes](CLINICAL_REVIEW.md).
