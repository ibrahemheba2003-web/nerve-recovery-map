import { cameraPoints, describe, track, MAX_GAP } from './tracking.js';
import { $ } from './ui.js';

async function model() {
  const vision = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0');
  const files = await vision.FilesetResolver.forVisionTasks(
    'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm',
  );
  return vision.HandLandmarker.createFromOptions(files, {
    baseOptions: {
      modelAssetPath:
        'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
    },
    runningMode: 'VIDEO',
    numHands: 2,
    minHandDetectionConfidence: 0.7,
    minTrackingConfidence: 0.7,
    minHandPresenceConfidence: 0.7,
  });
}
function status(text, warning = false) {
  const el = $('#cst');
  if (!el) return;
  if (el.textContent !== text) el.textContent = text;
  el.toggleAttribute('data-warning', warning);
}
function lockMessage(hands) {
  if (!hands.length) return 'لم تظهر اليد. أظهر باطن الكف وحده أو استخدم الخريطة.';
  if (hands.length !== 1) return 'ظهرت أكثر من يد. أظهر الكف المختارة وحدها لإعادة التثبيت.';
  if (!hands[0].description)
    return 'الثقة غير كافية. توقّف التتبّع. افتح الكف وقلّل ميلها أو استخدم الخريطة.';
  return 'اتجاه الكف لا يطابق اليد المختارة. راجع الجانب وانعكاس البث قبل التثبيت.';
}
function release(stream) {
  stream?.getTracks().forEach((t) => t.stop());
}

export function createCamera(getExam, refresh) {
  let session = null;
  function stop(message = 'وضع الخريطة اليدوية') {
    const s = session;
    session = null;
    if (s) {
      clearTimeout(s.timeout);
      cancelAnimationFrame(s.raf);
      release(s.stream);
      s.video.srcObject = null;
      try {
        s.detector?.close?.();
      } catch {
        /* The stream is already detached. */
      }
    }
    if ($('#cam')) {
      $('#cam').disabled = false;
      $('#rotate').hidden = false;
      $('#live').hidden = true;
      $('#lock').disabled = true;
      $('#stop').hidden = true;
      $('#diagram').hidden = false;
      status(message);
    }
    const exam = getExam();
    if (exam?.proposal?.method === 'finger') {
      exam.proposal = null;
      refresh();
    }
  }
  function pause(s) {
    s.canvas.getContext('2d').clearRect(0, 0, s.canvas.width, s.canvas.height);
    s.lock = null;
    s.hands = [];
    const exam = getExam();
    if (exam?.proposal?.method === 'finger') {
      exam.proposal = null;
      refresh();
    }
    $('#lock').disabled = true;
    $('#meter').value = 0;
    status('توقّف التتبّع بسبب الغموض أو الفقد. أظهر الكف وحدها ثم أعد التثبيت.', true);
  }
  function mirror() {
    if (!session) return;
    pause(session);
    session.mirrored = $('#mirror').checked;
  }
  function lock() {
    const s = session;
    if (!s) return;
    const first = s.hands[0]?.description;
    if (
      s.hands.length !== 1 ||
      !first ||
      performance.now() - s.last > MAX_GAP ||
      first.axes.side !== getExam().hand
    ) {
      pause(s);
      return;
    }
    pause(s);
    s.lock = { origin: first, previous: first };
    status('تم التثبيت. قرّب سبابة الفاحص من الموضع.');
  }
  function frame(s) {
    if (session !== s) return;
    const { video, canvas, detector } = s;
    const now = performance.now();
    try {
      if (now - s.last > MAX_GAP) {
        if (s.lock) pause(s);
        else $('#lock').disabled = true;
      }
      if (video.videoWidth && video.readyState >= 2 && s.time !== video.currentTime) {
        s.time = video.currentTime;
        s.last = now;
        if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
        }
        const ctx = canvas.getContext('2d');
        ctx.setTransform(s.mirrored ? -1 : 1, 0, 0, 1, s.mirrored ? canvas.width : 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const result = detector.detectForVideo(video, now);
        s.hands = (result.landmarks || []).map((landmarks, i) => {
          const points = cameraPoints(landmarks, canvas.width, canvas.height, s.mirrored);
          const visible = points.every(
            (p) => p.x >= 0 && p.x <= canvas.width && p.y >= 0 && p.y <= canvas.height,
          );
          const category = (result.handedness ?? result.handednesses)?.[i]?.[0];
          return {
            points,
            description: visible ? describe(points, category) : null,
            score: visible ? category?.score : 0,
          };
        });
        const exam = getExam();
        const solo = s.hands.length === 1 && s.hands[0].description?.axes.side === exam.hand;
        $('#lock').disabled = !solo;
        if (!s.lock) {
          status(solo ? 'الكف ظاهرة. اضغط تثبيت اليد.' : lockMessage(s.hands), !solo);
        } else {
          const annotating = !!$('#entry input:checked');
          const state = track(s.lock, s.hands, now, exam.active || exam.proposal || annotating);
          if (!state) {
            pause(s);
          } else {
            const { patient, proposal, progress, tip, candidate } = state;
            const dot = (p, r, color) => {
              ctx.beginPath();
              ctx.arc(p.x, p.y, r, 0, 2 * Math.PI);
              ctx.lineWidth = 4;
              ctx.strokeStyle = color;
              ctx.stroke();
            };
            for (const mark of [0, 5, 9, 13, 17]) dot(patient.points[mark], 6, '#5efcd9');
            if (tip && candidate) dot(tip, 16, '#ffe495');
            const highlighted = exam.active?.id || $('#correct')?.value;
            if (highlighted) dot(patient.map[highlighted], 21, '#fff');
            $('#meter').value = progress;
            if (proposal && !exam.cells[proposal.id]) {
              exam.proposal = proposal;
              refresh();
            }
            const duplicate = candidate && exam.cells[candidate.id];
            const ambiguous = s.hands.length > 1 && !candidate;
            if (ambiguous && !exam.active && !exam.proposal) {
              status('المؤشر غير واضح أو خارج المنطقة. لا اقتراح. استخدم المسار الموجّه.', true);
            } else
              status(
                exam.active
                  ? 'سجّل الاستجابة'
                  : exam.proposal
                    ? 'راجع الموضع المقترح وأكّد التلامس'
                    : annotating
                      ? 'أكمل الاستجابة اليدوية أولًا'
                      : duplicate
                        ? 'الموضع مسجّل بالفعل'
                        : candidate
                          ? 'ثبّت سبابة الفاحص لثانيتين'
                          : 'اليد مثبّتة. ضع سبابة الفاحص عند موضع واضح.',
              );
          }
        }
      }
      if (now - s.last > 4000) return stop('توقّفت إطارات الفيديو. استخدم الخريطة.');
      s.raf = requestAnimationFrame(() => frame(s));
    } catch {
      stop('تعذّر التتبّع. استخدم الخريطة اليدوية.');
    }
  }
  async function start() {
    if (session || !getExam()) return;
    const s = { video: $('#vid'), canvas: $('#cv'), hands: [], mirrored: $('#mirror').checked };
    session = s;
    $('#cam').disabled = true;
    $('#stop').hidden = false;
    status('بانتظار إذن الكاميرا…');
    s.timeout = setTimeout(() => {
      if (session === s) stop('انتهت مهلة الكاميرا. الخريطة متاحة.');
    }, 30000);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      if (session !== s) return release(stream);
      s.stream = stream;
      for (const t of stream.getTracks())
        t.addEventListener?.('ended', () => {
          if (session === s) stop('انتهى بث الكاميرا.');
        });
      s.video.srcObject = stream;
      await s.video.play();
      if (session !== s) return;
      status('جارٍ تحميل نموذج التتبّع…');
      const detector = await model();
      if (session !== s) return detector.close?.();
      s.detector = detector;
      clearTimeout(s.timeout);
      $('#live').hidden = false;
      $('#diagram').hidden = true;
      $('#rotate').hidden = true;
      $('#meter').value = 0;
      s.last = performance.now();
      frame(s);
    } catch {
      if (session === s)
        stop(
          s.stream
            ? 'تعذّر تشغيل الفيديو أو تحميل التتبّع. استخدم الخريطة.'
            : 'الكاميرا غير متاحة أو رُفض الإذن. استخدم الخريطة.',
        );
    }
  }
  return { start, lock, stop, mirror };
}
