// Offline browser benchmark. Never open the historical app against real storage.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { chromium } from 'playwright';

const snapshot = (rev) => execFileSync('git', ['show', rev + ':index.html']);
const original = snapshot('71d28eeda1911c89d345683e774a18906aa8834b');
if (process.env.ORIGINAL_HTML) assert.deepEqual(readFileSync(process.env.ORIGINAL_HTML), original);
const builds = {
  original,
  previous: snapshot('e2e1ec7d48a9a8f35e17b6c277efe63298f6ea0d'),
  guided: readFileSync('index.html'),
};
const sha256 = Object.fromEntries(
  Object.entries(builds).map(([name, bytes]) => [
    name,
    createHash('sha256').update(bytes).digest('hex'),
  ]),
);
assert.equal(sha256.original, 'f5c8f4da066997bbe06e3159a580674c6542dd6227f1db592e6299c9a19fd32b');
const sites = [
  'thumb_pad_r',
  'thumb_pad_u',
  'index_pad_r',
  'index_pad_u',
  'middle_pad_r',
  'middle_pad_u',
  'ring_pad_r',
  'index_mid',
  'middle_mid',
  'palm_r',
  'thenar',
];
const levels = [2, 1, 0, 1, 1, 2, 2, 0, 1, 0, 2];
const responses = ['absent', 'reduced', 'similar'];
const painIndex = 3;
const viewport = { width: 1440, height: 960 };
const url = 'https://exam.test/';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
async function open(version, demoCode = false) {
  const page = await browser.newPage({ viewport, timezoneId: 'Asia/Riyadh' });
  page.setDefaultTimeout(5000);
  const legacy = version === 'original';
  const patient = {
    id: 'ptest901',
    code: legacy && !demoCode ? 'TEST-901' : 'DEMO-901',
    nerve: 'median',
    level: 'wrist',
    repair: 'repair',
    next: '',
    reviews: [],
  };
  const key = legacy ? 'nrm_site_v2' : 'nrm_synthetic_v3';
  const data = legacy
    ? [{ ...patient, injury: 'injury' }]
    : { schema: 3, synthetic: true, patients: [patient] };
  await page.addInitScript(
    ({ key, data }) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, JSON.stringify(data));
    },
    { key, data },
  );
  await page.route('**/*', (r) =>
    r.request().url() === url
      ? r.fulfill({ contentType: 'text/html', body: builds[version] })
      : r.abort(),
  );
  await page.goto(url);
  if (legacy || demoCode) {
    await page.click('nav [data-go=list]');
    if (!demoCode) await page.click('[data-open=ptest901]');
  }
  return { page, legacy, key };
}
async function benchmark(version, round) {
  const { page, legacy, key } = await open(version);
  try {
    let actions = 0;
    const act = async (selector, value) => {
      const el = page.locator(selector);
      if (value) await el.selectOption(value);
      else await el.click();
      actions++;
    };
    const start = performance.now();
    if (legacy) {
      await act('#rs', 'Cotton wisp');
      await act('#startx');
    } else {
      await act('[data-go=setup]');
      await act('#setup .primary');
    }
    await page.locator(legacy ? '#side' : '#entry').waitFor();
    const ready = performance.now();
    const setupActions = actions;
    for (const [i, id] of sites.entries()) {
      if (version === 'previous') {
        await act('[data-cell=' + id + ']');
        await act('#confirm');
      }
      if (i === painIndex) await act(legacy ? '[data-fl=p]' : 'input[value=pain]');
      await act(
        legacy ? '[data-lv="' + levels[i] + '"]' : '[data-response=' + responses[levels[i]] + ']',
      );
    }
    await act(legacy ? '#xfin' : '#finish');
    await page.locator(legacy ? '#startx' : '#current').waitFor();
    const end = performance.now();
    const saved = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
    const [p] = legacy ? saved : saved.patients;
    assert.equal(p.reviews.length, 1);
    const [v] = p.reviews;
    assert.equal(v.hand, 'R');
    assert.equal(legacy ? v.stim : v.protocol.stimulus, legacy ? 'Cotton wisp' : 'cotton');
    assert.equal(legacy ? v.ref : v.protocol.ref, legacy ? 'Unaffected hand' : 'opposite');
    assert.deepEqual(Object.keys(v.cells), sites);
    for (const [i, id] of sites.entries()) {
      const r = v.cells[id];
      assert.equal(legacy ? r.l : r.response, legacy ? levels[i] : responses[levels[i]]);
      assert.equal(legacy ? !!r.f.p : r.flags.includes('pain'), i === painIndex);
    }
    assert.equal((await page.pageErrors()).length, 0);
    return {
      round,
      version,
      actions,
      examActions: actions - setupActions,
      totalMs: Math.round(end - start),
      examMs: Math.round(end - ready),
      verified: true,
    };
  } finally {
    await page.close();
  }
}
// Separate non-timed checks for practical blockers. No real records or video.
async function probe(version) {
  const { page: seeded } = await open(version, true);
  const demoCodeVisible = await seeded.locator('[data-open=ptest901]').isVisible();
  await seeded.close();
  const { page, legacy } = await open(version);
  if (legacy) await page.click('#startx');
  else {
    await page.click('[data-go=setup]');
    await page.click('#setup .primary');
  }
  await page.click(legacy ? '#xfin' : '#finish');
  const emptyBlocked =
    (await page.locator('.toast').isVisible()) && (await page.locator('#cam').isVisible());
  const target = page.locator('[data-cell=index_mid]');
  await target.focus();
  const focused = await target.evaluate((el) => el === document.activeElement);
  if (focused) await page.keyboard.press('Enter');
  const keyboardSelect =
    focused &&
    (await page
      .locator(
        version === 'guided'
          ? '[data-focus=index_mid]'
          : version === 'previous'
            ? '#correct'
            : '[data-sel=index_mid].cur',
      )
      .isVisible());
  await page.close();
  return { demoCodeVisible, emptyBlocked, keyboardSelect };
}
const orders = [
  ['original', 'previous', 'guided'],
  ['guided', 'previous', 'original'],
  ['previous', 'guided', 'original'],
  ['original', 'guided', 'previous'],
  ['guided', 'original', 'previous'],
  ['previous', 'original', 'guided'],
];
const median = (a) => {
  const sorted = a.toSorted((x, y) => x - y),
    mid = Math.floor(a.length / 2);
  return (sorted[mid] + sorted[a.length - 1 - mid]) / 2;
};
try {
  const rows = [],
    medians = {},
    probes = {};
  for (const [i, order] of orders.entries()) {
    for (const version of order) {
      const row = await benchmark(version, i + 1);
      rows.push(row);
      console.error(row.round, version, row.totalMs + ' ms', row.actions + ' actions');
    }
  }
  for (const name of Object.keys(builds)) {
    probes[name] = await probe(name);
    const runs = rows.filter((r) => r.version === name);
    medians[name] = Object.fromEntries(
      ['actions', 'examActions', 'totalMs', 'examMs'].map((k) => [
        k,
        median(runs.map((r) => r[k])),
      ]),
    );
  }
  console.log(
    JSON.stringify(
      {
        browser: browser.version(),
        node: process.version,
        viewport,
        sha256,
        sites,
        levels,
        painIndex,
        medians,
        probes,
        rows,
      },
      null,
      2,
    ),
  );
} finally {
  await browser.close();
}
