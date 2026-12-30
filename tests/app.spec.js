import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const url = 'https://nrm.test/';
const key = 'nrm_site_v2';
const records = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
const click = (page, name) => page.getByRole('button', { name, exact: true }).click();

test.beforeEach(async ({ page }) => {
  // Isolated contexts with no patient files, physical camera or remote assets.
  await page.route('https://**', (route) => route.abort());
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'mediaDevices', {
      value: {
        getUserMedia: async () => {
          throw new Error('Permission denied');
        },
      },
    });
  });
  await page.route(url, (route) => route.fulfill({ path: 'index.html', contentType: 'text/html' }));
  await page.goto(url);
  await click(page, 'Clinic');
});

test.afterEach(async ({ page }) => {
  expect((await page.pageErrors()).map((error) => error.message)).toEqual([]);
});

async function create(page, code = 'TEST-001', nerve = 'median') {
  await click(page, 'New patient');
  await page.fill('#c', ' ' + code + ' ');
  await page.fill('#fn', ' Sample ');
  await page.fill('#ln', 'Fixture <A>');
  await page.selectOption('#n', nerve);
  await click(page, 'Save file');
}

async function start(page, date = '2025-02-01', hand = 'R') {
  await page.fill('#rd', date);
  await page.selectOption('#rh', hand);
  await click(page, 'Start guided exam');
}

test('required fields, name and ID search, reload and two-step deletion', async ({ page }) => {
  await click(page, 'New patient');
  await click(page, 'Save file');
  await expect(page.locator('.toast')).toHaveText('Enter the patient ID and family name.');
  await click(page, 'Cancel');
  await create(page);
  await create(page, 'TEST-002', 'ulnar');
  await page.reload();
  await click(page, 'Clinic');
  await page.fill('#q', 'missing');
  await expect(page.locator('#rows')).toHaveText('No match.');
  await page.fill('#q', ' fixture <a>');
  await expect(page.locator('[data-open]')).toHaveCount(2);
  await page.fill('#q', 'test-002');
  await click(page, 'Open');
  await expect(page.locator('h2')).toHaveText('Sample Fixture <A>');
  await click(page, 'Delete file');
  expect(await records(page)).toHaveLength(2);
  await click(page, 'Press again to delete');
  expect((await records(page)).map((p) => p.code)).toEqual(['TEST-001']);
});

test('manual exam after camera denial, empty finish, flags, revision and cancel', async ({
  page,
}) => {
  await create(page, 'TEST-003', 'ulnar');
  await click(page, 'Open');
  await start(page);
  await click(page, 'Start camera');
  await expect(page.locator('#cst')).toContainText('Camera unavailable');
  await expect(page.locator('#dg [data-cell]')).toHaveCount(23);
  await click(page, 'Finish review');
  await expect(page.locator('.toast')).toHaveText('Record at least one cell first.');
  await expect(page.locator('#side')).toContainText('Progress: 0 of 7');
  await page.click('[data-cell="index_mid"]');
  await page.locator('[data-fl="d"]').press('Enter');
  await page.locator('[data-fl="u"]').press('Space');
  await click(page, 'Not felt');
  await expect(page.locator('#side h3')).toHaveText('Little pad, radial half');
  await click(page, 'Felt normal');
  await page.click('[data-sel="little_pad_r"]');
  await click(page, 'Not felt');
  await expect(page.locator('#side')).toContainText('Progress: 1 of 7');
  await click(page, 'Finish review');
  const [patient] = await records(page);
  expect(patient.reviews[0].cells).toEqual({
    index_mid: { l: 0, f: { d: true, u: true } },
    little_pad_r: { l: 0, f: {} },
  });
  await start(page);
  await click(page, 'Felt normal');
  await click(page, 'Cancel');
  expect(await records(page)).toEqual([patient]);
});

test('interleaved visits compare against the previous same hand and baseline', async ({ page }) => {
  await create(page);
  await click(page, 'Open');
  for (const [date, hand, level] of [
    ['2025-02-01', 'R', 1],
    ['2025-01-01', 'R', 0],
    ['2025-03-01', 'L', 2],
  ]) {
    await start(page, date, hand);
    await page.click('[data-lv="' + level + '"]');
    await click(page, 'Finish review');
  }
  await expect(page.locator('main')).not.toContainText('Cell by cell');
  await page.selectOption('#rs', 'Cotton wisp');
  await page.selectOption('#rf', 'Unaffected area (forearm)');
  await start(page, '2025-04-01');
  await expect(page.locator('#side')).toContainText('last time: Felt, reduced');
  await click(page, 'Felt normal');
  await click(page, 'Not felt');
  await click(page, 'Finish review');
  await page.reload();
  await click(page, 'Clinic');
  await click(page, 'Open');
  const report = page.locator('main');
  await expect(report).toContainText('Cell by cell: 2025-02-01 to 2025-04-01');
  await expect(report).toContainText('Since baseline (2025-01-01): not-felt share -50 pts.');
  await expect(report).toContainText(
    'Comparison warning: different instrument, different reference site.',
  );
  await expect(report.locator('.pill')).toHaveText(['Improved', 'Not comparable']);
  await expect(report.locator('[data-cell="thumb_pad_r"]')).toHaveAttribute('stroke', '#3ddc97');
  await expect(report).toContainText('2025-01-01 / 2025-02-01 / 2025-04-01');
  expect((await records(page))[0].reviews.map((r) => r.date)).toEqual([
    '2025-01-01',
    '2025-02-01',
    '2025-03-01',
    '2025-04-01',
  ]);
});

async function upload(page, text) {
  await page.setInputFiles('#imp', {
    name: 'fictional.json',
    mimeType: 'application/json',
    buffer: Buffer.from(text),
  });
}

test('JSON export round trips visits, ignores existing internal IDs, rejects invalid syntax', async ({
  page,
}) => {
  await create(page);
  await click(page, 'Open');
  await start(page);
  await click(page, 'Not felt');
  await click(page, 'Finish review');
  await click(page, 'Back');
  const download = page.waitForEvent('download');
  await click(page, 'Export backup');
  const file = await download;
  expect(file.suggestedFilename()).toBe('nerve-recovery-map-backup.json');
  const original = await records(page);
  const backup = await readFile(await file.path(), 'utf8');
  expect(JSON.parse(backup)).toEqual(original);
  await click(page, 'Open');
  await click(page, 'Delete file');
  await click(page, 'Press again to delete');
  await upload(page, backup);
  await expect(page.locator('[data-open]')).toHaveCount(1);
  await upload(page, JSON.stringify([{ ...original[0], reviews: [] }, null, {}]));
  await expect(page.locator('.toast').last()).toHaveText('Backup imported.');
  await upload(page, '{');
  await expect(page.locator('.toast').last()).toHaveText('That file is not a valid backup.');
  expect(await records(page)).toEqual(original);
});

// Supply only synthetic video dimensions. No camera, recorded frames or model download.
async function mockVideo(page) {
  await page.evaluate(() => {
    window.stops = 0;
    navigator.mediaDevices.getUserMedia = async () => ({
      getTracks: () => [{ stop: () => window.stops++ }],
    });
    const video = document.querySelector('#vid');
    Object.defineProperties(video, {
      srcObject: { writable: true },
      videoWidth: { value: 300 },
      videoHeight: { value: 350 },
    });
    video.play = async () => {};
    CanvasRenderingContext2D.prototype.drawImage = () => {};
  });
}

test('model unavailable leaves the cell list usable and cancel releases the stream', async ({
  page,
}) => {
  await create(page);
  await click(page, 'Open');
  await start(page);
  await mockVideo(page);
  await click(page, 'Start camera');
  await expect(page.locator('#cst')).toContainText('Tracking could not load');
  await page.click('[data-sel="palm_r"]');
  await click(page, 'Not felt');
  await expect(page.locator('#side')).toContainText('Progress: 1 of 11');
  await click(page, 'Cancel');
  expect(await page.evaluate(() => window.stops)).toBe(1);
});

test('simulated MediaPipe results select a cell after dwell and require a manual grade', async ({
  page,
}) => {
  await create(page);
  await click(page, 'Open');
  await start(page);
  await mockVideo(page);
  await page.route('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: `
      export const FilesetResolver = { forVisionTasks: async () => ({}) };
      export const HandLandmarker = { createFromOptions: async (_, options) => {
        window.trackerOptions = options;
        const hand = Array.from({length:21},()=>({x:0.5,y:0.8}));
        hand[5]={x:0.3,y:0.6};
        hand[17]={x:0.7,y:0.6};
        hand[7]={x:0.32,y:0.35};
        hand[8]={x:0.30,y:0.3};
        return {detectForVideo:()=>({landmarks:[hand]})};
      }};
    `,
    }),
  );
  await click(page, 'Start camera');
  await expect(page.locator('#cst')).toContainText('Tracking ready');
  await expect(page.locator('.toast')).toContainText('Point placed: Index pad, radial half');
  expect(await page.evaluate(() => window.trackerOptions)).toMatchObject({
    runningMode: 'VIDEO',
    numHands: 2,
  });
  await expect(page.locator('#side')).toContainText('Progress: 0 of 11');
  await click(page, 'Felt normal');
  await click(page, 'Finish review');
  expect(await page.evaluate(() => window.stops)).toBe(1);
  expect((await records(page))[0].reviews[0].cells).toEqual({ index_pad_r: { l: 2, f: {} } });
});

test('blocked browser storage warns on save but keeps an in-memory file', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('unavailable');
      },
    });
  });
  await page.reload();
  await click(page, 'Clinic');
  await create(page);
  await expect(page.locator('.toast')).toHaveText('Browser storage unavailable. Export a backup.');
  await expect(page.locator('#rows')).toContainText('TEST-001');
});

test('existing startup filter excludes DEMO-prefixed IDs and handles broken storage', async ({
  page,
}) => {
  await create(page, 'DEMO-001');
  await create(page, 'TEST-004');
  await page.reload();
  await click(page, 'Clinic');
  await expect(page.locator('[data-open]')).toHaveCount(1);
  await expect(page.locator('#rows')).toContainText('TEST-004');
  await page.evaluate((k) => localStorage.setItem(k, '{'), key);
  await page.reload();
  await click(page, 'Clinic');
  await expect(page.locator('#rows')).toContainText('No patients yet.');
});

test('report dispatches print and Safety returns to the non-diagnostic notice', async ({
  page,
}) => {
  await create(page);
  await click(page, 'Open');
  await page.evaluate(() => {
    window.print = () => {
      window.printRequested = true;
    };
  });
  await click(page, 'Print report');
  expect(await page.evaluate(() => window.printRequested)).toBe(true);
  await click(page, 'Safety');
  await expect(page.locator('#safety')).toContainText('does not measure stimulus force, diagnose');
});

test('existing limitation: Safety leaves the active stream running until normal navigation', async ({
  page,
}) => {
  await create(page);
  await click(page, 'Open');
  await start(page);
  await mockVideo(page);
  await click(page, 'Start camera');
  await expect(page.locator('#cst')).toContainText('Tracking could not load');
  await click(page, 'Safety');
  expect(await page.evaluate(() => window.stops)).toBe(0);
  await click(page, 'Clinic');
  expect(await page.evaluate(() => window.stops)).toBe(1);
});
