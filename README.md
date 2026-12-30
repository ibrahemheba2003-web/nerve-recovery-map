# Nerve Recovery Map | خريطة تعافي الأعصاب

نموذج تجريبي لتوثيق مواضع فحص الإحساس في راحة اليد ومقارنة المشاهدات عبر الزيارات. يدعم العربية والمصطلحات الطبية الإنجليزية ومناطق العصب المتوسط والزندي.

**بيانات مصطنعة فقط.** لا تستخدم أسماء أو أرقام مرضى أو صورًا حقيقية. لا يشخّص النموذج إصابة ولا يقيس تجدد الأعصاب ولا يتنبأ بالنتائج ولا يوصي بالعلاج. لم يُتحقق من دقته سريريًا.

- [العرض التجريبي المباشر عبر HTTPS](https://ibrahemheba2003-web.github.io/nerve-recovery-map/)
- [دليل الاستخدام بالعربية](docs/USER_GUIDE.md)
- [Clinical review and engineering limitations](docs/CLINICAL_REVIEW.md)
- [مقارنة مسارات الفحص](docs/WORKFLOW_COMPARISON.md)
- [Verification report](docs/TEST_REPORT.md)
- [YouthX submission checklist](docs/YOUTHX.md)

## Demo

Open the generated `index.html` in a modern browser for the manual demo. For a local server run `python3 -m http.server 8000 --bind 127.0.0.1` in the project folder and open `http://localhost:8000/`. The optional camera requires HTTPS or localhost and network access for MediaPipe. No runtime server receives the observations. The camera downloads external code and a model. Local storage and exported files are unencrypted. Use a separate browser profile with no sensitive data.

The first example has two simulated visits. Start a new visit, choose the side and protocol, then follow the 11 median or 7 ulnar suggestions from the original guided prototype. Select any of 23 locations, review the region, check any flags and choose a response to confirm the displayed site and advance. Suggestions and skips stay out of the record. An explicit “not tested” entry is excluded from comparisons. Camera proposals require separate confirmation of contact and location. Quick observations describe a subjective comparison. SWM records a stated detection response to one nominal filament per visit. Colors only help read the table. The report uses the browser's Print to PDF feature. The prototype does not attempt to identify an instrument tip or use voice input.

## Development

The development repository is [ibrahemheba2003-web/nerve-recovery-map](https://github.com/ibrahemheba2003-web/nerve-recovery-map). Use Node 22 or later, npm and Chromium.

```sh
npm ci
npx playwright install chromium
npm run build
npm run check
npm run test:baseline
node scripts/compare-workflows.js
```

With system Chromium, skip the download and set `CHROMIUM_PATH` to its executable for all browser commands. `npm run check` verifies the generated file before running Node and Playwright tests. The baseline script requires Git, tar and the full history including `1ef66af`. It extracts that exact source and test suite into a temporary directory and does not change the working branch. The offline comparison also needs history for the [original HTML](https://github.com/ibrahemheba2003-web/nerve-recovery-map/blob/71d28eeda1911c89d345683e774a18906aa8834b/index.html) at `71d28ee` and the previous release at `e2e1ec7`. Keep archived prototypes isolated from any sensitive storage.

Edit `src/` and regenerate root `index.html` with `npm run build`. The browser app bundles without a framework. Records, schema, examination state, comparison, registration, tracking, camera lifecycle and views are separate modules.

## Backup policy

The demo uses `nrm_synthetic_v3`. It never reads or modifies older keys such as `nrm_site_v2` or `nrm_reviews`. Old arrays and unsupported versions are rejected. Earlier files may include identifiers and cannot supply a verified protocol or coordinates, so no automatic migration infers these fields. Keep old archives separate and use built-in synthetic examples. Schema 3 accepts a synthetic marker, restricted codes, exact nested keys and validated observations. This cannot authenticate the source of a file. Never import untrusted or real data.

Imports are local and insert-only. Exact duplicates are ignored and conflicting IDs or codes reject the complete import. File size is limited to 1,500,000 bytes, 150 files and 150 visits per file. Avoid simultaneous edits across tabs. Local data can be lost or blocked. A temporary session does not write over unreadable storage.

## Publishing the synthetic build

After checking the source and running the tests, commit the generated `index.html`. With GitHub CLI authenticated to the fork, run `node scripts/pages.js`. It verifies the local build, publishes only `index.html` and `.nojekyll` to `gh-pages` in the fork, and does not force-push. It does not change either main branch or enable hosting.

In [the fork’s Pages settings](https://github.com/ibrahemheba2003-web/nerve-recovery-map/settings/pages), select **Deploy from a branch**, **gh-pages**, **/ (root)** and **Save**. Wait for the Pages build and check the HTTPS response and demo before sharing. An existing release branch does not prove that hosting is enabled.

## Attribution

Project team as credited in the original repository: Juwairiah Sabry, Heba Abdulrahman and Omar Mohammed, Sulaiman Al Rajhi University. The [historical README](https://github.com/ibrahemheba2003-web/nerve-recovery-map/blob/71d28eeda1911c89d345683e774a18906aa8834b/README.md) and previous source remain in Git history. Historical usage instructions describe an earlier prototype.
