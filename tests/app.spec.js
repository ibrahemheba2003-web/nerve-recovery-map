import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { KEY } from '../src/schema.js';
import { SCHEMATIC } from '../src/atlas.js';

const url = 'https://nrm.test/';
const saved = (page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), KEY);
const list = (page) => page.click('nav [data-go=list]');
async function start(page, hand = 'R', mode = 'quick') {
  await page.click('[data-go=setup]');
  await page.fill('#date', '2026-12-15');
  await page.selectOption('#hand', hand);
  if (mode === 'swm') {
    await page.selectOption('#mode', 'swm');
    await page.fill('#mark', '4.31');
    await page.fill('#grams', '2');
  }
  await page.click('#setup .primary');
}
async function add(page, id, response) {
  await page.selectOption('#manual', id);
  await expect(page.locator('[data-focus]')).toHaveAttribute('data-focus', id);
  await page.click('[data-response=' + response + ']');
}
async function upload(page, text) {
  const chooser = page.waitForEvent('filechooser');
  await page.click('#import');
  await (
    await chooser
  ).setFiles({ name: 'synthetic.json', mimeType: 'application/json', buffer: Buffer.from(text) });
}
test.beforeEach(async ({ page }) => {
  page.on('dialog', (dialog) => dialog.accept());
  await page.route('https://**', (r) => r.abort());
  await page.route(url, (r) => r.fulfill({ path: 'index.html', contentType: 'text/html' }));
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'mediaDevices', {
      value: {
        getUserMedia: async () => {
          throw Error('denied');
        },
      },
    });
  });
  await page.goto(url);
});
test.afterEach(async ({ page }) =>
  expect((await page.pageErrors()).map((e) => e.message)).toEqual([]),
);

test('synthetic file validation, collisions, search, persistence and confirmed delete', async ({
  page,
}) => {
  await list(page);
  await page.click('[data-go=new]');
  await page.fill('#code', 'DEMO-001');
  await page.click('#newFile .primary');
  await expect(page.locator('.toast')).toContainText('مستخدم');
  await page.fill('#code', 'DEMO-003');
  await page.click('#newFile .primary');
  await page.reload();
  await list(page);
  await page.fill('#q', 'demo-003');
  await expect(page.locator('.file')).toHaveCount(1);
  await page.click('[data-delete]');
  expect((await saved(page)).patients).toHaveLength(2);
});
test('camera denial, empty finish, keyboard confirmation, flags, revision and cancellation', async ({
  page,
}) => {
  await start(page);
  await page.click('#cam');
  await expect(page.locator('#cst')).toContainText('رُفض');
  await page.click('#finish');
  await expect(page.locator('.toast')).toContainText('واحد');
  await expect(page.locator('[data-cell]')).toHaveCount(23);
  await page.locator('[data-cell=thenar]').press('Enter');
  await expect(page.locator('#points .tag')).toHaveText('0');
  await expect(page.locator('[data-focus]')).toHaveAttribute('data-focus', 'thenar');
  await expect(page.locator('#points .point')).toHaveCount(0);
  await page.locator('input[value=pain]').press('Space');
  await page.click('[data-response=absent]');
  await expect(page.locator('#points .tag')).toHaveText('1');
  await page.click('[data-edit=thenar]');
  await page.click('[data-response=reduced]');
  await page.click('#finish');
  const before = await saved(page);
  expect(before.patients[0].reviews.at(-1).cells.thenar).toMatchObject({
    method: 'manual',
    response: 'reduced',
    flags: ['pain'],
  });
  await start(page);
  await add(page, 'hypo', 'untested');
  await page.click('#cancel');
  expect(await saved(page)).toEqual(before);
});
test('same-hand history, selectable baseline and excluded sites', async ({ page }) => {
  await expect(page.locator('.results .tag')).toContainText('6 من 8');
  await start(page, 'L');
  await add(page, 'thenar', 'reduced');
  await page.click('#finish');
  await expect(page.locator('#prior')).toHaveCount(0);
  await start(page);
  await add(page, 'thenar', 'reduced');
  await page.click('#finish');
  await expect(page.locator('#prior option')).toHaveCount(2);
  await page.selectOption('#prior', { index: 1 });
  await expect(page.locator('.results .tag')).toContainText('1 من 7');
  await expect(page.locator('.results .different')).toHaveCount(1);
});
test('warn before local export, round trip backup, reject conflicts and invalid syntax', async ({
  page,
}) => {
  const messages = [];
  page.on('dialog', (d) => messages.push(d.message()));
  await list(page);
  const promise = page.waitForEvent('download');
  await page.click('#exp');
  const text = await readFile(await (await promise).path(), 'utf8');
  const data = JSON.parse(text);
  expect(data.schema).toBe(3);
  expect(data.synthetic).toBe(true);
  await page.locator('[data-delete]').first().click();
  await upload(page, text);
  await expect(page.locator('.file')).toHaveCount(2);
  const before = await saved(page);
  await upload(page, '{');
  await expect(page.locator('.toast')).toContainText('غير صالحة');
  data.patients[0].reviews = [];
  await upload(page, JSON.stringify(data));
  await expect(page.locator('.toast')).toContainText('تعارض');
  expect(await saved(page)).toEqual(before);
  expect(messages.filter((m) => m.includes('مشفّرة'))).toHaveLength(4);
});

async function video(page, model = true) {
  await page.evaluate((hand) => {
    window.stops = 0;
    window.starts = 0;
    window.closedModels = 0;
    window.hands = [hand.map(({ x, y }) => ({ x: x / 300, y: y / 350 }))];
    navigator.mediaDevices.getUserMedia = async () => {
      window.starts++;
      return { getTracks: () => [{ stop: () => window.stops++ }] };
    };
    const v = document.querySelector('video');
    Object.defineProperties(v, {
      srcObject: { writable: true },
      videoWidth: { value: 300 },
      videoHeight: { value: 350 },
      readyState: { value: 4 },
      currentTime: { get: () => performance.now() / 1000 },
    });
    v.play = async () => {};
  }, SCHEMATIC);
  if (model)
    await page.route('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0', (r) =>
      r.fulfill({
        contentType: 'text/javascript',
        headers: { 'Access-Control-Allow-Origin': '*' },
        body: `
 export const FilesetResolver={forVisionTasks:async()=>({})};
 export const HandLandmarker={createFromOptions:async()=>({
 close:()=>window.closedModels++,
 detectForVideo:()=>({landmarks:window.hands,handedness:window.hands.map(()=>[{categoryName:'Right',score:window.quality??.99}])})})};
 `,
      }),
    );
  await page.click('#cam');
}
test('model failure releases stream, shows fallback and allows manual completion', async ({
  page,
}) => {
  await start(page);
  await video(page, false);
  await expect(page.locator('#cst')).toContainText('تعذّر');
  expect(await page.evaluate(() => window.stops)).toBe(1);
  await expect(page.locator('#diagram')).toBeVisible();
  await add(page, 'index_mid', 'similar');
  await page.click('#finish');
});
test('locked patient, stable examiner fingertip, explicit proposal confirmation and no duplicate', async ({
  page,
}) => {
  await start(page, 'L');
  await video(page);
  await page.click('#lock');
  await expect(page.locator('#points .tag')).toHaveText('0');
  await page.evaluate(() => {
    const finger = Array.from({ length: 21 }, () => ({ x: 0.6, y: 0.8 }));
    finger[8] = { x: 105.5 / 300, y: 142 / 350 };
    window.hands.unshift(finger);
  });
  await page.waitForTimeout(900);
  await expect(page.locator('#confirm')).toHaveCount(0);
  await expect(page.locator('#confirm')).toBeVisible({ timeout: 6000 });
  await expect(page.locator('#points .tag')).toHaveText('0');
  await expect(page.locator('#correct')).toHaveValue('index_mid');
  await page.click('#confirm');
  await expect(page.locator('#points .tag')).toHaveText('0');
  await page.click('[data-response=similar]');
  await expect(page.locator('#points .tag')).toHaveText('1');
  await expect(page.locator('#cst')).toContainText('مسجّل');
  await page.click('#finish');
  expect(await page.evaluate(() => [window.stops, window.closedModels])).toEqual([1, 1]);
  const cells = (await saved(page)).patients[0].reviews.at(-1).cells;
  expect(Object.keys(cells)).toEqual(['index_mid']);
  expect(cells.index_mid.method).toBe('finger');
});
test('blocked storage warns and keeps a temporary local session', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw Error('blocked');
      },
    }),
  );
  await page.reload();
  await expect(page.locator('.warning')).toContainText('مؤقتة');
  await start(page);
  await add(page, 'thenar', 'untested');
  await page.click('#finish');
  await expect(page.locator('.toast')).toContainText('الذاكرة');
});
test('invalid storage is never overwritten and legacy records stay isolated', async ({ page }) => {
  await page.evaluate((key) => {
    localStorage.setItem(key, '{');
    localStorage.setItem('nrm_site_v2', '[{"code":"LEGACY"}]');
  }, KEY);
  await page.reload();
  await list(page);
  await expect(page.locator('main')).not.toContainText('LEGACY');
  await page.locator('[data-delete]').first().click();
  expect(await page.evaluate((key) => localStorage.getItem(key), KEY)).toBe('{');
});
test('print requests consent and Safety explains limitations', async ({ page }) => {
  await page.evaluate(() => {
    window.print = () => (window.requested = true);
  });
  await page.click('#print');
  expect(await page.evaluate(() => window.requested)).toBe(true);
  await page.click('[data-go=safety]');
  await expect(page.locator('main')).toContainText('لا يشخّص');
});
test('Safety navigation stops an active camera and closes the model', async ({ page }) => {
  await start(page, 'L');
  await video(page);
  await expect(page.locator('#lock')).toBeEnabled();
  await page.click('[data-go=safety]');
  expect(await page.evaluate(() => [window.stops, window.closedModels])).toEqual([1, 1]);
});
test('duplicate start is disabled and late permission cannot leak a stream', async ({ page }) => {
  await start(page);
  await page.evaluate(() => {
    window.calls = window.stops = 0;
    navigator.mediaDevices.getUserMedia = () =>
      new Promise((resolve) => {
        window.calls++;
        window.grant = () => resolve({ getTracks: () => [{ stop: () => window.stops++ }] });
      });
  });
  await page.click('#cam');
  await expect(page.locator('#cam')).toBeDisabled();
  await page.evaluate(() =>
    document.querySelector('#cam').dispatchEvent(new MouseEvent('click', { bubbles: true })),
  );
  await page.click('#cancel');
  await page.evaluate(() => window.grant());
  expect(await page.evaluate(() => [window.calls, window.stops])).toEqual([1, 1]);
});
test('low confidence pauses, demands relock and pagehide stops video', async ({ page }) => {
  await start(page, 'L');
  await video(page);
  await page.click('#lock');
  await page.evaluate(() => (window.quality = 0.2));
  await expect(page.locator('#lock')).toBeDisabled();
  await page.evaluate(() => (window.quality = 0.98));
  await expect(page.locator('#cst')).toContainText('اضغط');
  await page.click('#lock');
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  expect(await page.evaluate(() => window.stops)).toBe(1);
});
test('SWM records nominal parameters separately and never compares with quick mode', async ({
  page,
}) => {
  await start(page, 'R', 'swm');
  await add(page, 'thenar', 'detected');
  await page.click('#finish');
  const v = (await saved(page)).patients[0].reviews.at(-1);
  expect(v.protocol).toMatchObject({ mode: 'swm', mark: '4.31', grams: 2 });
  expect(v.cells.thenar.response).toBe('detected');
  await expect(page.locator('.results .warning')).toBeVisible();
  await expect(page.locator('.results .tag')).toContainText('0 من');
});
test('unsafe nested data is rejected and never injected into the DOM', async ({ page }) => {
  await list(page);
  const data = await import('../src/demo.js');
  const patients = data.demo();
  patients[1].reviews[0].hand = '<img id="injected">';
  await upload(page, JSON.stringify({ patients, schema: 3, synthetic: true }));
  await expect(page.locator('.toast')).toContainText('غير صالحة');
  await expect(page.locator('#injected')).toHaveCount(0);
  expect(await saved(page)).toBeNull();
});
test('mobile RTL layout keeps the map and manual controls within the viewport', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  const width = () => page.evaluate(() => document.documentElement.scrollWidth);
  expect(await width()).toBe(375);
  await start(page);
  await add(page, 'index_pad_r', 'absent');
  expect(await width()).toBe(375);
});

test('late writes from another tab cannot silently overwrite stored visits', async ({ page }) => {
  await start(page);
  await add(page, 'palm_r', 'absent');
  await page.evaluate(
    (k) => localStorage.setItem(k, '{"schema":3,"synthetic":true,"patients":[]}'),
    KEY,
  );
  await page.click('#finish');
  await expect(page.locator('.warning')).toContainText('مؤقتة');
  expect((await saved(page)).patients).toEqual([]);
});
test('failed playback releases granted media and restores the diagram', async ({ page }) => {
  await start(page);
  await page.evaluate(() => {
    window.stops = 0;
    navigator.mediaDevices.getUserMedia = async () => ({
      getTracks: () => [{ stop: () => window.stops++ }],
    });
    const v = document.querySelector('video');
    Object.defineProperty(v, 'srcObject', { writable: true });
    v.play = async () => {
      throw Error('blocked');
    };
  });
  await page.click('#cam');
  await expect(page.locator('#diagram')).toBeVisible();
  expect(await page.evaluate(() => window.stops)).toBe(1);
});
test('cancelled export, camera and import prompts do not initiate actions', async ({ page }) => {
  page.removeAllListeners('dialog');
  page.on('dialog', (d) => d.dismiss());
  await start(page);
  await page.evaluate(() => {
    window.called = false;
    navigator.mediaDevices.getUserMedia = () => {
      window.called = true;
    };
  });
  await page.click('#cam');
  expect(await page.evaluate(() => window.called)).toBe(false);
  await list(page);
  await page.evaluate(() => {
    window.events = [];
    document.addEventListener('click', (e) => {
      if (e.target.id === 'imp' || e.target.tagName === 'A') window.events.push('opened');
    });
    URL.createObjectURL = () => {
      window.events.push('blob');
      return '';
    };
  });
  await page.click('#exp');
  await page.click('#import');
  expect(await page.evaluate(() => window.events)).toEqual([]);
});

test('guided median path names each suggested region, rotates and skips without recording', async ({
  page,
}) => {
  await start(page);
  const ids = [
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
  await expect(page.locator('[data-number]')).toHaveCount(11);
  for (const [i, id] of ids.entries()) {
    const dot = page.locator('[data-cell=' + id + ']');
    await expect(dot).toHaveAttribute('data-number', String(i + 1));
    await dot.click();
    await expect(page.locator('[data-focus]')).toHaveAttribute('data-focus', id);
    await expect(page.locator('.territory')).toContainText('Median');
    await expect(page.locator('.instruction')).toContainText('القطن');
    await expect(page.locator('#points .point')).toHaveCount(0);
  }
  await page.click('#skip');
  await expect(page.locator('[data-focus]')).toHaveAttribute('data-focus', ids[0]);
  await page.click('[data-site=index_pad_u]');
  await page.check('[value=pain]');
  await page.click('#rotate');
  await expect(page.locator('[value=pain]')).toBeChecked();
  await expect(page.locator('#points .tag')).toHaveText('0');
  await page.click('[data-response=reduced]');
  await expect(page.locator('[value=pain]')).not.toBeChecked();
  await expect(page.locator('[data-focus]')).toHaveAttribute('data-focus', 'middle_pad_r');
  await page.click('[data-cell=ring_mid]');
  await expect(page.locator('.territory')).toContainText('Mixed');
  await page.click('[data-response=untested]');
  await expect(page.locator('#progress')).toContainText('1 من 11');
  await page.click('#finish');
  const v = (await saved(page)).patients[0].reviews.at(-1);
  expect(Object.keys(v.cells)).toEqual(['index_pad_u', 'ring_mid']);
  expect(v.cells.index_pad_u.flags).toEqual(['pain']);
  expect(v.cells.ring_mid.response).toBe('untested');
});
test('complete the entire left ulnar path without camera, handle deletion, restore and save', async ({
  page,
}) => {
  await list(page);
  await page.click('[data-open=pseed02]');
  await start(page, 'L');
  await expect(page.locator('[data-number]')).toHaveCount(7);
  const ids = [
    'little_pad_r',
    'little_pad_u',
    'ring_pad_u',
    'little_mid',
    'little_prox',
    'palm_u',
    'hypo',
  ];
  for (const id of ids) {
    await expect(page.locator('[data-focus]')).toHaveAttribute('data-focus', id);
    await expect(page.locator('.territory')).toContainText('Ulnar');
    await page.click('[data-response=similar]');
  }
  await expect(page.locator('[data-response]')).toHaveCount(0);
  await page.click('[data-remove=hypo]');
  await expect(page.locator('#progress')).toContainText('6 من 7');
  await page.click('[data-response=absent]');
  await page.click('#saveDone');
  const v = (await saved(page)).patients[1].reviews.at(-1);
  expect(Object.keys(v.cells)).toEqual(ids);
  expect(v.cells.hypo.response).toBe('absent');
  expect(v.hand).toBe('L');
});
test('mobile map rotates through all quadrants without changing the selected anatomy or recorded side', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await start(page, 'L', 'swm');
  for (const angle of [90, 180, 270, 0]) {
    await page.click('#rotate');
    await expect(page.locator('#diagram .orientation')).toHaveText(angle + '°');
    await page.click('[data-cell=ring_pad_u]');
    await expect(page.locator('[data-focus]')).toHaveAttribute('data-focus', 'ring_pad_u');
    await expect(page.locator('.instruction')).toContainText('4.31');
    await expect(page.locator('#points .tag')).toHaveText('0');
    await expect(page.locator('[data-response=detected]')).toBeInViewport();
    await page.click('#backMap');
    await expect(page.locator('#rotate')).toBeInViewport();
  }
  await page.click('[data-response=detected]');
  await page.click('#finish');
  const v = (await saved(page)).patients[0].reviews.at(-1);
  expect(v.hand).toBe('L');
  expect(Object.keys(v.cells)).toEqual(['ring_pad_u']);
});

test('mirrored source requires explicit correction, revokes lock on change and returns to guide', async ({
  page,
}) => {
  await start(page, 'R');
  await video(page);
  await expect(page.locator('#cst[data-warning]')).toContainText('انعكاس');
  await expect(page.locator('#lock')).toBeDisabled();
  await page.check('#mirror');
  await page.click('#lock');
  await expect(page.locator('#cst')).toContainText('مثبّتة');
  await page.uncheck('#mirror');
  await expect(page.locator('#lock')).toBeDisabled();
  await expect(page.locator('#cst[data-warning]')).toContainText('انعكاس');
  await page.click('#stop');
  await expect(page.locator('[data-cell]')).toHaveCount(23);
  await expect(page.locator('#points .point')).toHaveCount(0);
  await page.click('[data-response=reduced]');
  await page.click('#finish');
  expect((await saved(page)).patients[0].reviews.at(-1).hand).toBe('R');
});
test('an uncertain view revokes an unconfirmed camera location, never counts it or silently re-locks', async ({
  page,
}) => {
  await start(page, 'L');
  await video(page);
  await page.click('#lock');
  await page.evaluate(() => {
    const finger = Array.from({ length: 21 }, () => ({ x: 0.8, y: 0.9 }));
    finger[8] = { x: 105.5 / 300, y: 142 / 350 };
    window.hands.push(finger);
  });
  await expect(page.locator('#confirm')).toBeVisible({ timeout: 6000 });
  await page.selectOption('#correct', 'ring_pad_u');
  await expect(page.locator('.territory')).toContainText('Ulnar');
  await page.evaluate(() => {
    window.hands.pop();
    window.hands[0] = window.hands[0].map((p) => ({ ...p, x: p.x * 0.5 }));
  });
  await expect(page.locator('#cst[data-warning]')).toContainText('الثقة');
  await expect(page.locator('#confirm')).toHaveCount(0);
  await expect(page.locator('#points .tag')).toHaveText('0');
  await page.evaluate(() => {
    window.hands[0] = window.hands[0].map((p) => ({ ...p, x: p.x * 2 }));
  });
  await expect(page.locator('#cst')).toContainText('اضغط');
  await expect(page.locator('[data-focus]')).toHaveAttribute('data-focus', 'thumb_pad_r');
});
