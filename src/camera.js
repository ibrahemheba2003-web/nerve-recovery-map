import { $, toast } from './ui.js';
import { CELLS, CELL_BY_ID } from './atlas.js';
import { LEVEL_COLORS } from './views/hand.js';
import { DWELL_MS, locateHand, nearestCell, updateHold } from './tracking.js';

export function createCamera(getExam, refreshSide) {
  const cam = { on: false, tracker: null, hold: null, t0: 0, fired: null };
  function setStatus(m) {
    const status = $('#cst');
    if (status) status.textContent = m;
  }
  async function start() {
    try {
      const video = $('#vid');
      cam.stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      video.srcObject = cam.stream;
      await video.play();
      cam.on = true;
      $('#cv').style.display = 'block';
      $('#dg').style.display = 'none';
      setStatus('Camera on. Loading hand tracking...');
      loadTracker();
      requestAnimationFrame(frame);
    } catch {
      setStatus('Camera unavailable on this page. Use diagram mode and tap cells.');
    }
  }
  function stop() {
    cam.on = false;
    if (cam.stream) cam.stream.getTracks().forEach((t) => t.stop());
    cam.stream = null;
    cam.hold = null;
  }
  async function loadTracker() {
    if (cam.tracker) return setStatus('Tracking ready. Keep the open palm under the device.');
    try {
      const m = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0'),
        fs = await m.FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm',
        );
      cam.tracker = await m.HandLandmarker.createFromOptions(fs, {
        baseOptions: {
          modelAssetPath:
            'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
        },
        runningMode: 'VIDEO',
        numHands: 2,
      });
      setStatus('Tracking ready. Keep the open palm under the device.');
    } catch {
      setStatus('Tracking could not load (internet needed). Use the cell list.');
    }
  }
  function drawOverlay(ctx, canvas, exam, map) {
    CELLS.forEach((cell) => {
      const p = map[cell.id],
        previous = exam.prev && exam.prev.cells[cell.id],
        current = exam.cells[cell.id];
      ctx.beginPath();
      ctx.arc(p.x, p.y, map.fw * 0.3, 0, 7);
      ctx.fillStyle = current ? LEVEL_COLORS[current.l] + 'cc' : 'rgba(255,255,255,.25)';
      ctx.fill();
      ctx.lineWidth = cell.id == exam.cur ? 5 : previous ? 3 : 1.2;
      ctx.strokeStyle =
        cell.id == exam.cur ? '#e6f0fa' : previous ? LEVEL_COLORS[previous.l] : '#ffffff';
      ctx.stroke();
    });
    if (exam.cur && map[exam.cur]) {
      const q = map[exam.cur];
      ctx.font = 'bold ' + Math.round(canvas.width * 0.04) + 'px sans-serif';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#050a16';
      ctx.strokeText(CELL_BY_ID[exam.cur].label, q.x + map.fw * 0.4, q.y - map.fw * 0.4);
      ctx.fillStyle = '#ffb347';
      ctx.fillText(CELL_BY_ID[exam.cur].label, q.x + map.fw * 0.4, q.y - map.fw * 0.4);
    }
  }
  function trackFrame(video, canvas, ctx, exam) {
    const result = cam.tracker.detectForVideo(video, performance.now());
    const hands = result.landmarks || [];
    if (!hands.length) return;
    const { map, tip } = locateHand(hands, canvas.width, canvas.height);
    drawOverlay(ctx, canvas, exam, map);
    const cell = nearestCell(map, tip),
      now = performance.now();
    if (updateHold(cam, cell, now)) {
      exam.cur = cell;
      refreshSide();
      try {
        navigator.vibrate && navigator.vibrate(60);
      } catch (er) {}
      toast('Point placed: ' + CELL_BY_ID[cell].label + '. Now choose the review colour.');
    }
    const progress = $('#pg');
    if (progress)
      progress.style.width =
        (cell && cam.hold === cell ? Math.min(1, (now - cam.t0) / DWELL_MS) * 100 : 0) + '%';
  }
  function frame() {
    if (!cam.on) return;
    const video = $('#vid'),
      canvas = $('#cv');
    if (!canvas || !getExam()) return;
    if (video.videoWidth) {
      if (canvas.width != video.videoWidth) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
      }
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0);
      const exam = getExam();
      if (cam.tracker) {
        try {
          trackFrame(video, canvas, ctx, exam);
        } catch {
          // As before, a failed detection skips this frame only.
        }
      }
    }
    requestAnimationFrame(frame);
  }
  return { start, stop };
}
