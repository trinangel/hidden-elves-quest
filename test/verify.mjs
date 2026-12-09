import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  STATIONS,
  STATION_ORDER,
  TEACHER_PIN,
  TEAM_LIST,
  applyStationContentOverrides,
  canTeamAccessStation,
  cleanMediaUrl,
  formatHashtag,
  getDefaultStationContent,
  getNextStationForTeam,
  isQuestionAnswerCorrect,
  sanitizeStationContent
} from '../public/js/data.js';
import { encodeQrMatrix, renderQrSvg } from '../public/js/qr.js';
import { NarratorController } from '../public/js/audio.js';
import { isMobileCameraDevice } from '../public/js/image.js';
import { createQuestServer } from '../server.mjs';

async function run() {
  console.log('1. Verifying station content, vocabulary, and quiz definitions...');
  assert.equal(TEACHER_PIN, '1225');
  assert.deepEqual(STATION_ORDER, ['mexico', 'japan', 'australia', 'norway', 'ethiopia']);
  assert.equal(TEAM_LIST.length, 4);

  const expectedVocab = {
    demo: ['lights', 'cake', 'wish'],
    mexico: ['piñata', 'fall out', 'good luck'],
    japan: ['decorate', 'share', 'order'],
    australia: ['barbecue', 'surfing', 'swimsuit'],
    norway: ['hide', 'broom', 'witch'],
    ethiopia: ['celebrate', 'drum', 'hockey']
  };

  for (const [stationId, words] of Object.entries(expectedVocab)) {
    const station = STATIONS[stationId];
    assert.ok(station, `Missing station ${stationId}`);
    const expectedSentenceCount = stationId === 'demo' ? 3 : 4;
    assert.equal(
      station.sentences.length,
      expectedSentenceCount,
      `${stationId} must have ${expectedSentenceCount} sentences`
    );
    for (const s of station.sentences) {
      const wc = s.trim().split(/\s+/).filter(Boolean).length;
      assert.ok(wc >= 6 && wc <= 12, `${stationId} sentence must be 6-12 words (got ${wc}): ${s}`);
    }
    for (const v of station.vocab) {
      const defWc = v.definition.trim().split(/\s+/).filter(Boolean).length;
      assert.ok(defWc >= 3 && defWc <= 8, `${stationId} vocab "${v.word}" def must be 3-8 words (got ${defWc})`);
      assert.ok(v.ko && v.ko.length > 0, `${stationId} vocab "${v.word}" missing Korean translation`);
    }
    assert.deepEqual(
      station.vocab.map((v) => v.word),
      words,
      `${stationId} vocab mismatch`
    );
    assert.equal(station.questions.length, 2, `${stationId} must have 2 quiz questions`);
    for (const q of station.questions) {
      if (q.type === 'multi') {
        assert.ok(
          Array.isArray(q.correctIndices) && q.correctIndices.length > 0,
          `${q.id} multi-select must define correctIndices`
        );
        for (const idx of q.correctIndices) {
          assert.ok(idx >= 0 && idx < q.options.length, `${q.id} invalid multi index ${idx}`);
        }
      } else {
        const idx = q.answerIndex ?? q.correctIndex;
        assert.ok(idx >= 0 && idx < q.options.length, `${q.id} invalid answerIndex`);
      }
    }
  }

  // Verify multi-select grading & exact Mexico/Japan/Australia/Norway answers
  const mexicoQ1 = STATIONS.mexico.questions[0];
  assert.equal(isQuestionAnswerCorrect(mexicoQ1, [1, 3]), true);
  assert.equal(isQuestionAnswerCorrect(mexicoQ1, [3, 1]), true);
  assert.equal(isQuestionAnswerCorrect(mexicoQ1, [1]), false);
  assert.equal(isQuestionAnswerCorrect(mexicoQ1, [1, 2, 3]), false);
  assert.equal(isQuestionAnswerCorrect(STATIONS.mexico.questions[1], 3), true);
  assert.equal(isQuestionAnswerCorrect(STATIONS.japan.questions[0], 2), true);
  assert.equal(isQuestionAnswerCorrect(STATIONS.japan.questions[1], 0), true);
  assert.equal(isQuestionAnswerCorrect(STATIONS.australia.questions[0], 2), true);
  assert.equal(isQuestionAnswerCorrect(STATIONS.australia.questions[1], 1), true);
  assert.equal(isQuestionAnswerCorrect(STATIONS.norway.questions[0], 0), true);
  assert.equal(isQuestionAnswerCorrect(STATIONS.norway.questions[1], 1), true);
  assert.equal(isQuestionAnswerCorrect(STATIONS.ethiopia.questions[0], 0), true);
  assert.equal(isQuestionAnswerCorrect(STATIONS.ethiopia.questions[1], 3), true);

  console.log('2. Verifying collision-free staggered routes across all 4 teams and 5 stations...');
  for (let step = 0; step < 5; step += 1) {
    const stationsAtStep = TEAM_LIST.map((t) => t.route[step]);
    assert.equal(
      new Set(stationsAtStep).size,
      4,
      `Collision detected at step ${step + 1}: ${stationsAtStep.join(', ')}`
    );
  }

  for (const team of TEAM_LIST) {
    assert.equal(new Set(team.route).size, 5, `${team.id} route must cover all 5 stations`);
    const nextFromFirst = getNextStationForTeam(team.id, team.route[0], {});
    assert.equal(nextFromFirst.isComplete, false);
    assert.equal(nextFromFirst.station.id, team.route[1]);
    assert.equal(nextFromFirst.totalSteps, 5);

    const allDoneProgress = Object.fromEntries(
      team.route.map((sid) => [sid, { status: 'completed' }])
    );
    const doneResult = getNextStationForTeam(team.id, team.route[4], allDoneProgress);
    assert.equal(doneResult.isComplete, true);
  }

  console.log('3. Starting test HTTP server and verifying assets + API persistence...');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hidden-elves-test-'));
  const dataFile = path.join(tmpDir, 'quest-state.json');
  const server = createQuestServer({ dataFile, uploadDir: path.join(tmpDir, 'uploads') });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const assetPaths = [
      '/',
      '/css/styles.css',
      '/js/app.js',
      '/js/data.js',
      '/js/audio.js',
      '/js/image.js',
      '/js/illustrations.js',
      '/js/qr.js',
      '/js/store.js',
      '/js/views/landing.js',
      '/js/views/quest-hub.js',
      '/js/views/station.js',
      '/js/views/teacher.js'
    ];

    for (const assetPath of assetPaths) {
      const res = await fetch(`${baseUrl}${assetPath}`);
      assert.equal(res.status, 200, `Expected 200 for ${assetPath}, got ${res.status}`);
    }

    // Verify HTTP Range (206 Partial Content) support for static MP4 seeking
    const videoUrl = `${baseUrl}${encodeURI(STATIONS.australia.videoUrl)}`;
    const headRangeRes = await fetch(videoUrl, {
      headers: { Range: 'bytes=0-1023' }
    });
    assert.equal(headRangeRes.status, 206, 'Expected 206 Partial Content for MP4 Range request');
    assert.equal(headRangeRes.headers.get('accept-ranges'), 'bytes');
    assert.equal(headRangeRes.headers.get('content-type'), 'video/mp4');
    assert.match(headRangeRes.headers.get('cache-control') || '', /public,\s*max-age=3600/);
    assert.match(headRangeRes.headers.get('content-range') || '', /^bytes 0-1023\/\d+$/);
    assert.equal(Number(headRangeRes.headers.get('content-length')), 1024);
    const firstChunk = await headRangeRes.arrayBuffer();
    assert.equal(firstChunk.byteLength, 1024);

    const totalSize = Number((headRangeRes.headers.get('content-range') || '').split('/')[1]);
    assert.ok(totalSize > 100000, 'Expected Australia MP4 total byte size > 100 KB');

    const midSeekRes = await fetch(videoUrl, {
      headers: { Range: 'bytes=65536-69631' }
    });
    assert.equal(midSeekRes.status, 206, 'Expected 206 Partial Content for mid-file MP4 seek');
    assert.equal(midSeekRes.headers.get('content-range'), `bytes 65536-69631/${totalSize}`);
    const midChunk = await midSeekRes.arrayBuffer();
    assert.equal(midChunk.byteLength, 4096);

    const tailStart = Math.max(0, totalSize - 8192);
    const tailSeekRes = await fetch(videoUrl, {
      headers: { Range: `bytes=${tailStart}-` }
    });
    assert.equal(tailSeekRes.status, 206, 'Expected 206 Partial Content for open-ended MP4 tail seek');
    assert.equal(
      tailSeekRes.headers.get('content-range'),
      `bytes ${tailStart}-${totalSize - 1}/${totalSize}`
    );
    const tailChunk = await tailSeekRes.arrayBuffer();
    assert.equal(tailChunk.byteLength, totalSize - tailStart);

    const initialRes = await fetch(`${baseUrl}/api/state`);
    assert.equal(initialRes.status, 200);
    const initialState = await initialRes.json();
    assert.equal(initialState.postcards.length, 0);
    assert.equal(initialState.progress.red.mexico.status, 'not_started');

    // Simulate media completion gate unlock
    const mediaRes = await fetch(`${baseUrl}/api/progress`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        teamId: 'red',
        stationId: 'mexico',
        update: {
          status: 'in_progress',
          mediaCompleted: true
        }
      })
    });
    assert.equal(mediaRes.status, 200);
    const afterMedia = await mediaRes.json();
    assert.equal(afterMedia.progress.red.mexico.mediaCompleted, true);
    assert.equal(afterMedia.progress.red.mexico.status, 'in_progress');

    // Simulate failed quiz attempt
    const failRes = await fetch(`${baseUrl}/api/progress`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        teamId: 'red',
        stationId: 'mexico',
        update: {
          status: 'in_progress',
          attempts: 1,
          quizPassed: false,
          cooldownUntil: Date.now() + 15000
        }
      })
    });
    assert.equal(failRes.status, 200);
    const afterFail = await failRes.json();
    assert.equal(afterFail.progress.red.mexico.attempts, 1);
    assert.equal(afterFail.progress.red.mexico.status, 'in_progress');

    // Simulate postcard publish
    const postRes = await fetch(`${baseUrl}/api/postcards`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        teamId: 'red',
        stationId: 'mexico',
        caption: 'In Mexico, families carry candles and break a star piñata!',
        hashtag: '#LasPosadas',
        photoDataUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRg=='
      })
    });
    assert.equal(postRes.status, 200);
    const afterPost = await postRes.json();
    assert.equal(afterPost.postcards.length, 1);
    assert.equal(afterPost.progress.red.mexico.status, 'completed');

    // Verify JSON persisted on disk
    const persisted = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
    assert.equal(persisted.postcards.length, 1);
    assert.equal(persisted.progress.red.mexico.status, 'completed');

    // Simulate peer reaction stamp on published postcard
    const postcardId = afterPost.postcards[0].id;
    const reactRes = await fetch(`${baseUrl}/api/postcards/react`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ postcardId, reactionKey: 'greatEnglish' })
    });
    assert.equal(reactRes.status, 200);
    const afterReact = await reactRes.json();
    assert.equal(afterReact.postcards[0].reactions.greatEnglish, 1);

    // Simulate Teacher saving custom hallway clues
    const clueRes = await fetch(`${baseUrl}/api/clues`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customClues: { mexico: '2F East: Check by Piano!' }
      })
    });
    assert.equal(clueRes.status, 200);
    const afterClue = await clueRes.json();
    assert.equal(afterClue.customClues.mexico, '2F East: Check by Piano!');

    // Simulate Teacher unlocking and re-locking Period 4 Student Gallery
    const galleryInitialRes = await fetch(`${baseUrl}/api/state`);
    const galleryInitialState = await galleryInitialRes.json();
    assert.equal(galleryInitialState.isGalleryUnlocked, false);

    const unlockRes = await fetch(`${baseUrl}/api/gallery-lock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ unlocked: true })
    });
    assert.equal(unlockRes.status, 200);
    const afterUnlock = await unlockRes.json();
    assert.equal(afterUnlock.isGalleryUnlocked, true);

    const persistedUnlocked = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
    assert.equal(persistedUnlocked.isGalleryUnlocked, true);

    const relockRes = await fetch(`${baseUrl}/api/gallery-lock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ unlocked: false })
    });
    assert.equal(relockRes.status, 200);
    const afterRelock = await relockRes.json();
    assert.equal(afterRelock.isGalleryUnlocked, false);

    // Station Content Editor: save, sanitize, and reset teacher edits via shared sync state
    const jsonHeaders = { 'Content-Type': 'application/json' };
    const editedJapan = getDefaultStationContent('japan');
    editedJapan.sentences[0] = 'In Japan, families decorate bright Christmas trees.';
    editedJapan.questions[0].answerIndex = 1;
    editedJapan.videoUrl = '/uploads/test-clip.mp4';
    const contentRes = await fetch(`${baseUrl}/api/station-content`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify({ stationId: 'japan', content: editedJapan })
    });
    assert.equal(contentRes.status, 200);
    const afterContent = await contentRes.json();
    assert.equal(afterContent.stationContent.japan.sentences[0], editedJapan.sentences[0]);
    assert.equal(afterContent.stationContent.japan.questions[0].answerIndex, 1);
    assert.equal(afterContent.stationContent.japan.videoUrl, '/uploads/test-clip.mp4');
    assert.equal(afterContent.stationContent.japan.vocab.length, 3);
    assert.equal(
      JSON.parse(fs.readFileSync(dataFile, 'utf8')).stationContent.japan.sentences[0],
      editedJapan.sentences[0]
    );

    const junkRes = await fetch(`${baseUrl}/api/station-content`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify({
        stationId: 'japan',
        content: { ...editedJapan, videoUrl: 'javascript:alert(1)' }
      })
    });
    assert.equal((await junkRes.json()).stationContent.japan.videoUrl, null);

    const multiRes = await fetch(`${baseUrl}/api/station-content`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify({
        stationId: 'mexico',
        content: (() => {
          const c = getDefaultStationContent('mexico');
          c.questions[0].correctIndices = [0, 2];
          return c;
        })()
      })
    });
    assert.deepEqual(
      (await multiRes.json()).stationContent.mexico.questions[0].correctIndices,
      [0, 2]
    );

    const badStationRes = await fetch(`${baseUrl}/api/station-content`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify({ stationId: 'narnia', content: editedJapan })
    });
    assert.equal(badStationRes.status, 400);

    const resetContentRes = await fetch(`${baseUrl}/api/station-content`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify({ stationId: 'japan', content: null })
    });
    const afterContentReset = await resetContentRes.json();
    assert.equal(afterContentReset.stationContent.japan, undefined);
    assert.ok(afterContentReset.stationContent.mexico);

    // Media upload (LAN-hosted) + Range requests for smooth video playback
    const mp4Bytes = Buffer.from('FAKE-MP4-DATA-0123456789');
    const upRes = await fetch(`${baseUrl}/api/upload?name=${encodeURIComponent('My Clip!.mp4')}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/octet-stream' },
      body: mp4Bytes
    });
    assert.equal(upRes.status, 200);
    const uploaded = await upRes.json();
    assert.match(uploaded.url, /^\/uploads\/My-Clip-\d+\.mp4$/);
    const servedRes = await fetch(`${baseUrl}${uploaded.url}`);
    assert.equal(servedRes.status, 200);
    assert.equal(servedRes.headers.get('content-type'), 'video/mp4');
    assert.equal(Buffer.from(await servedRes.arrayBuffer()).toString(), mp4Bytes.toString());
    const rangeRes = await fetch(`${baseUrl}${uploaded.url}`, { headers: { Range: 'bytes=5-9' } });
    assert.equal(rangeRes.status, 206);
    assert.equal(rangeRes.headers.get('content-range'), `bytes 5-9/${mp4Bytes.length}`);
    assert.equal(await rangeRes.text(), 'MP4-D');

    const badExtRes = await fetch(`${baseUrl}/api/upload?name=evil.exe`, {
      method: 'POST',
      body: mp4Bytes
    });
    assert.equal(badExtRes.status, 400);
    const traversalRes = await fetch(`${baseUrl}/uploads/..%2f..%2fserver.mjs`);
    assert.equal(traversalRes.status, 404);

    // Simulate reset via /api/state/replace
    const resetRes = await fetch(`${baseUrl}/api/state/replace`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ progress: {}, postcards: [] })
    });
    assert.equal(resetRes.status, 200);
    const afterReset = await resetRes.json();
    assert.equal(afterReset.postcards.length, 0);
    assert.equal(afterReset.progress.red.mexico.status, 'not_started');
  } finally {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  console.log('4. Verifying hidden modal CSS & teacher-exit URL cleanup...');
  const cssText = fs.readFileSync(
    path.join(process.cwd(), 'public', 'css', 'styles.css'),
    'utf8'
  );
  assert.match(cssText, /\[hidden\]\s*\{[^}]*display:\s*none\s*!important;/);
  assert.match(cssText, /\.modal-backdrop\[hidden\]\s*\{[^}]*display:\s*none;/);

  const appJsText = fs.readFileSync(
    path.join(process.cwd(), 'public', 'js', 'app.js'),
    'utf8'
  );
  assert.match(appJsText, /window\.history\.replaceState/);
  assert.match(appJsText, /url\.searchParams\.delete\(['"]mode['"]\)/);
  assert.match(appJsText, /url\.searchParams\.delete\(['"]view['"]\)/);
  assert.match(appJsText, /onExitTeacher:\s*exitTeacherToStudentHome/);

  console.log('5. Verifying Elf characters, QR matrix encoding, media gate & route locking...');
  assert.equal(STATIONS.mexico.elfName, 'Mateo');
  assert.equal(STATIONS.japan.elfName, 'Yuki');
  assert.equal(STATIONS.australia.elfName, 'Leo');
  assert.equal(STATIONS.norway.elfName, 'Freja');
  assert.equal(STATIONS.ethiopia.elfName, 'Zuri');

  for (const sid of ['demo', ...STATION_ORDER]) {
    const url = `http://192.168.0.105:3000/?station=${sid}`;
    const qr = encodeQrMatrix(url);
    assert.equal(qr.size, 21 + (qr.version - 1) * 4);
    assert.equal(qr.matrix.length, qr.size);
    // Verify top-left, top-right, bottom-left 7x7 finder outer borders & centers
    for (const [r0, c0] of [
      [0, 0],
      [0, qr.size - 7],
      [qr.size - 7, 0]
    ]) {
      assert.equal(qr.matrix[r0][c0], true);
      assert.equal(qr.matrix[r0 + 3][c0 + 3], true);
      assert.equal(qr.matrix[r0 + 1][c0 + 1], false);
    }
    // Verify dark module at (4*version + 9, 8)
    assert.equal(qr.matrix[4 * qr.version + 9][8], true);

    const svg = renderQrSvg(url, { size: 160 });
    assert.match(svg, /^<svg[^>]*class="qr-svg"/);
    assert.match(svg, /<path d="M/);
  }

  const stationJsText = fs.readFileSync(
    path.join(process.cwd(), 'public', 'js', 'views', 'station.js'),
    'utf8'
  );
  assert.match(stationJsText, /Watch &amp; listen to the full story clip above to unlock the quiz!/);
  assert.match(stationJsText, /is-locked/);
  assert.match(stationJsText, /videoEl\.addEventListener\(['"]seeking['"]/);
  assert.match(stationJsText, /videoEl\.addEventListener\(['"]ended['"]/);

  console.log('6. Verifying mystery route bar & country-free clues...');
  const forbiddenNames = [
    'mexico',
    'japan',
    'australia',
    'norway',
    'ethiopia',
    'korea',
    'mateo',
    'yuki',
    'leo',
    'freja',
    'zuri',
    'koko'
  ];
  for (const sid of STATION_ORDER) {
    const clueWords = STATIONS[sid].clueText.trim().split(/\s+/).filter(Boolean).length;
    assert.ok(clueWords >= 4 && clueWords <= 7, `Clue for ${sid} should be 4-7 words (got ${clueWords})`);
    const clueLower = STATIONS[sid].clueText.toLowerCase();
    for (const word of forbiddenNames) {
      assert.ok(
        !clueLower.includes(word),
        `Clue for ${sid} must not leak "${word}": ${STATIONS[sid].clueText}`
      );
    }
  }

  assert.match(stationJsText, /Elf #\$\{idx \+ 1\}/);
  assert.match(stationJsText, /Find Hidden Elf #\$\{nextInfo\.stepNumber\}!/);
  assert.match(stationJsText, /Check all that apply/);
  assert.match(stationJsText, /isQuestionAnswerCorrect/);
  assert.match(stationJsText, /vocab-ko-pill/);
  assert.match(stationJsText, /speakText\(btn\.dataset\.speakWord, 0\.8\)/);
  const audioJsText = fs.readFileSync(
    path.join(process.cwd(), 'public', 'js', 'audio.js'),
    'utf8'
  );
  assert.match(audioJsText, /new Audio\(`\/audio\/\$\{encodeURIComponent\(word\)\}\.mp3`\)/);
  assert.match(audioJsText, /speakViaSpeechSynthesis/);
  assert.match(stationJsText, /custom-hashtag-input/);
  assert.match(stationJsText, /I'm Captain #\$\{nextCaptainNum\}/);
  assert.match(stationJsText, /syncWordBankContext/);
  assert.match(stationJsText, /btn-expand-wordbank/);
  assert.match(stationJsText, /Word Bank \(\$\{station\.vocab\.length\} words\) • Tap to open/);
  assert.match(cssText, /\.vocab-pinned-wrap\.is-sticky\s*\{[^}]*position:\s*sticky;/);
  assert.match(cssText, /\.vocab-pinned-wrap\.is-collapsed\s+\.vocab-collapsed-pill\s*\{/);

  assert.equal(formatHashtag('HappyElves'), '#HappyElves');
  assert.equal(formatHashtag('#WinterFun '), '#WinterFun');
  assert.equal(formatHashtag('   '), '');

  const teacherJsText = fs.readFileSync(
    path.join(process.cwd(), 'public', 'js', 'views', 'teacher.js'),
    'utf8'
  );
  assert.match(teacherJsText, /Listen First/);
  assert.match(teacherJsText, /Great English!/);
  assert.match(teacherJsText, /Fun Photo!/);
  assert.match(teacherJsText, /Cool Fact!/);
  assert.match(teacherJsText, /Edit Hiding-Spot Clues/);
  assert.doesNotMatch(teacherJsText, /btn-open-korea-demo/);
  assert.doesNotMatch(teacherJsText, /Korea Tutorial/);
  assert.match(teacherJsText, /Student Gallery: Locked \(Period 3\)/);
  assert.match(teacherJsText, /Student Gallery: Unlocked \(Period 4\)/);
  assert.match(teacherJsText, /Unlock for Period 4/);
  assert.match(teacherJsText, /Lock Gallery/);
  assert.match(teacherJsText, /btn-toggle-gallery-header/);
  assert.doesNotMatch(teacherJsText, /btn-toggle-gallery-mixer/);
  assert.match(teacherJsText, /teacher-utility-group/);
  assert.match(teacherJsText, /kpi-icon-badge/);
  assert.match(teacherJsText, /strugglingCells >= 1 \? 'is-alert' : ''/);
  assert.match(teacherJsText, /matrix-warning-pill/);
  assert.match(teacherJsText, /kpi-accent-blue/);
  assert.match(teacherJsText, /kpi-accent-green/);
  assert.match(teacherJsText, /kpi-accent-gold/);
  assert.match(teacherJsText, /kpi-accent-coral/);
  assert.match(teacherJsText, /kpi-progress-track/);
  assert.match(teacherJsText, /cell-stop-line/);
  assert.match(teacherJsText, /cell-status-label/);
  assert.match(teacherJsText, /cell-tries-line/);
  assert.match(cssText, /\.mode-tab\.is-active\s*\{[^}]*background:\s*#FFFFFF;/);
  assert.match(cssText, /\.kpi-card\.is-alert\s*\{/);
  assert.match(cssText, /\.ticker-thumb\s*\{[^}]*width:\s*72px;[^}]*height:\s*56px;/);

  const studentGalleryJsText = fs.readFileSync(
    path.join(process.cwd(), 'public', 'js', 'views', 'student-gallery.js'),
    'utf8'
  );
  assert.match(studentGalleryJsText, /← Back to Elf Teams/);
  assert.match(studentGalleryJsText, /Class Postcard Gallery • Around the World/);
  assert.doesNotMatch(studentGalleryJsText, /TV Large Cards/);
  assert.doesNotMatch(studentGalleryJsText, /Tap to present on TV/);

  const hubJsText = fs.readFileSync(
    path.join(process.cwd(), 'public', 'js', 'views', 'quest-hub.js'),
    'utf8'
  );
  assert.match(hubJsText, /Mystery Elf/);
  assert.match(hubJsText, /Team Mission Passport/);
  assert.match(hubJsText, /Next Elf Clue:/);
  assert.doesNotMatch(hubJsText, /captain-swap-banner/);
  assert.match(hubJsText, /#\$\{slotNum\} • UP NEXT/);
  assert.match(hubJsText, /👑 Captain #\$\{currentCaptainNum\}/);
  assert.match(hubJsText, /btn-scan-block/);
  assert.match(hubJsText, /Open Camera \/ Scan QR/);
  assert.match(hubJsText, /Teacher Fallback: Manual Unlock/);
  assert.doesNotMatch(hubJsText, /btn-hub-demo/);
  assert.doesNotMatch(hubJsText, /btn-open-demo/);
  assert.doesNotMatch(hubJsText, /ELF #/);
  assert.doesNotMatch(stationJsText, /btn-open-demo/);
  assert.match(stationJsText, /btn-back-teacher/);

  const landingJsText = fs.readFileSync(
    path.join(process.cwd(), 'public', 'js', 'views', 'landing.js'),
    'utf8'
  );
  assert.doesNotMatch(landingJsText, /team\.route\.map/);
  assert.doesNotMatch(landingJsText, /btn-start-demo/);
  assert.doesNotMatch(landingJsText, /Practice Demo/);
  assert.match(landingJsText, /<a[^>]*id="btn-how-to-play"[^>]*class="how-to-play-corner-link"/);
  assert.match(landingJsText, /<span>How to Play<\/span>/);
  assert.match(landingJsText, /<a[^>]*id="btn-open-teacher"[^>]*class="teacher-corner-link"/);
  assert.ok(
    landingJsText.indexOf('id="btn-how-to-play"') <
      landingJsText.indexOf('id="btn-open-teacher"'),
    'How to Play button should sit directly to the left of Teacher View'
  );
  assert.match(landingJsText, /renderTeamCharacterSvg\(team\.id\)/);
  assert.match(landingJsText, /renderTeamStampIconSvg\(team\.id,\s*earned\)/);
  assert.match(landingJsText, /renderQrMiniIconSvg\(\)/);
  assert.match(landingJsText, /renderHeroAtmosphereSvg\(\)/);
  assert.match(landingJsText, /renderLockMiniIconSvg\(\)/);
  assert.match(landingJsText, /is-quest-active/);
  assert.match(landingJsText, /team-info-box/);
  assert.match(landingJsText, /Stamps Earned/);
  assert.ok(
    landingJsText.indexOf('<header class="hero-banner">') <
      landingJsText.indexOf('<div class="container'),
    'Hero banner should sit outside .container so it spans edge to edge'
  );
  assert.match(cssText, /\.hero-banner\s*\{[^}]*width:\s*100%;[^}]*border-radius:\s*0;/);
  assert.match(cssText, /\.hero-atmosphere-svg\s*\{[^}]*opacity:\s*0\.068;/);
  assert.match(cssText, /\.how-to-play-corner-link\s*\{[^}]*border-radius:\s*999px;/);
  assert.match(cssText, /\.teacher-corner-link\s*\{[^}]*border-radius:\s*999px;/);
  assert.match(cssText, /\.team-card\.is-quest-active\s*\{/);
  assert.match(cssText, /\.team-card-cta\s*\{[^}]*border-bottom:\s*4px solid/);
  assert.match(cssText, /\.team-card:active\s+\.team-card-cta\s*\{[^}]*border-bottom-width:\s*0;/);
  assert.match(cssText, /--font-heading:\s*"Quicksand"/);
  assert.match(cssText, /--font-sans:\s*"Lexend"/);
  assert.match(cssText, /\.hero-title\s*\{[^}]*font-family:\s*var\(--font-heading\);[^}]*font-weight:\s*700;/);
  assert.match(cssText, /\.team-card-title\s*\{[^}]*font-family:\s*var\(--font-heading\);[^}]*font-weight:\s*700;/);

  const indexHtmlText = fs.readFileSync(
    path.join(process.cwd(), 'public', 'index.html'),
    'utf8'
  );
  assert.match(indexHtmlText, /family=Lexend:wght@400;500;600;700/);
  assert.match(indexHtmlText, /family=Quicksand:wght@600;700/);

  assert.match(landingJsText, /Period 4 Class Postcard Gallery/);
  assert.match(landingJsText, /Period 4 Postcard Gallery is Open!/);
  assert.match(appJsText, /view === 'student-gallery'/);
  assert.match(appJsText, /Your teacher will unlock the Postcard Gallery in Period 4!/);

  console.log('7. Verifying strict QR-scan route access gating & public How to Play tutorial...');
  assert.deepEqual(canTeamAccessStation('red', 'demo', {}), {
    allowed: true,
    reason: 'tutorial',
    stepNumber: 0
  });
  assert.doesNotMatch(appJsText, /if\s*\(station === 'demo'\)\s*\{\s*if\s*\(!isTeacherUnlocked\(\)\)/);
  assert.deepEqual(canTeamAccessStation('red', 'mexico', {}), {
    allowed: true,
    reason: 'current',
    stepNumber: 1
  });
  assert.deepEqual(canTeamAccessStation('red', 'japan', {}), {
    allowed: false,
    reason: 'out_of_order',
    expectedStationId: 'mexico',
    expectedStepNumber: 1
  });
  assert.deepEqual(
    canTeamAccessStation('red', 'mexico', { mexico: { status: 'completed' } }),
    { allowed: true, reason: 'completed', stepNumber: 1 }
  );
  assert.deepEqual(
    canTeamAccessStation('red', 'japan', { mexico: { status: 'completed' } }),
    { allowed: true, reason: 'current', stepNumber: 2 }
  );
  assert.deepEqual(
    canTeamAccessStation('red', 'norway', { mexico: { status: 'completed' } }),
    {
      allowed: false,
      reason: 'out_of_order',
      expectedStationId: 'japan',
      expectedStepNumber: 2
    }
  );
  assert.match(appJsText, /canTeamAccessStation\(/);

  console.log('8. Verifying NarratorController pause & resume preserves position...');
  const narrator = new NarratorController();
  const sampleSentences = [
    'In Mexico, families have a fun Christmas party.',
    'Children hit a colorful star piñata.'
  ];
  narrator.playSentences(sampleSentences, 1);
  assert.equal(narrator.isPlaying, true);
  assert.equal(narrator.activeIndex, 1);
  narrator.pause();
  assert.equal(narrator.isPlaying, false);
  assert.equal(narrator.isPaused, true);
  assert.equal(narrator.activeIndex, 1);
  narrator.resume();
  assert.equal(narrator.isPlaying, true);
  assert.equal(narrator.isPaused, false);
  assert.equal(narrator.activeIndex, 1);
  narrator.stop();

  console.log('9. Verifying Station Content Editor, live content sync & Preview mode...');
  const originalJapan = getDefaultStationContent('japan');
  const cleaned = sanitizeStationContent('japan', {
    ...originalJapan,
    sentences: ['  Hello there from Japan today  ', '', 5, null]
  });
  assert.equal(cleaned.sentences[0], 'Hello there from Japan today');
  assert.deepEqual(cleaned.sentences.slice(1), originalJapan.sentences.slice(1));
  assert.equal(cleaned.audioUrl, '');
  assert.equal(cleaned.questions.length, 2);
  assert.equal(sanitizeStationContent('demo', originalJapan), null);

  applyStationContentOverrides({
    japan: { ...originalJapan, sentences: ['Japan lights glow all over the city.', ...originalJapan.sentences.slice(1)], audioUrl: '/uploads/japan.mp3' }
  });
  assert.equal(STATIONS.japan.sentences[0], 'Japan lights glow all over the city.');
  assert.equal(STATIONS.japan.audioUrl, '/uploads/japan.mp3');
  applyStationContentOverrides({});
  assert.equal(STATIONS.japan.sentences[0], originalJapan.sentences[0]);
  assert.equal(STATIONS.japan.audioUrl, '');
  assert.equal(STATIONS.japan.videoUrl, null);
  assert.equal(STATIONS.australia.videoUrl, '/videos/Hidden Elves Australia.mp4');
  assert.deepEqual(STATIONS.australia.sentenceTimings, [0, 3.9, 7.1, 10.3]);
  assert.equal(
    cleanMediaUrl('/videos/Hidden Elves Australia.mp4'),
    '/videos/Hidden Elves Australia.mp4'
  );
  assert.equal(cleanMediaUrl('http://localhost:3000/uploads/old.mp4'), null);

  assert.match(teacherJsText, /Station Content Editor/);
  assert.match(teacherJsText, /data-subview="editor"/);
  assert.match(teacherJsText, /Preview as Student/);
  assert.match(teacherJsText, /Save Station Changes/);
  assert.match(teacherJsText, /Saved & Synced to Students/);
  assert.match(teacherJsText, /Reset Country to Default/);
  assert.match(teacherJsText, /btn-editor-reset-confirm/);
  assert.match(teacherJsText, /\/api\/upload\?name=/);
  assert.match(stationJsText, /Teacher Preview/);
  assert.doesNotMatch(stationJsText, /preview-banner/);
  assert.match(stationJsText, /Back to Station Editor/);
  assert.match(stationJsText, /🎉 Demo Finished! Are You Ready\?/);
  assert.match(stationJsText, /🧭 How to Play:/);
  assert.match(stationJsText, /This is a team activity\./);
  assert.match(stationJsText, /<li>With your team, read the hint!<\/li>/);
  assert.match(stationJsText, /<li>Use the hint to find the hidden elf!<\/li>/);
  assert.match(stationJsText, /<li>Scan the elf's QR code\.<\/li>/);
  assert.match(
    stationJsText,
    /<li>Like this practice round, watch the video, answer the quiz, and send a postcard!<\/li>/
  );
  assert.match(stationJsText, /<li>Change the leader each round\.<\/li>/);
  assert.match(stationJsText, /station-narration/);
  assert.match(stationJsText, /getVideoSentenceBounds/);
  assert.match(stationJsText, /getSentenceTargetTime/);
  assert.match(stationJsText, /reuseMediaStage/);
  assert.match(stationJsText, /seekToSegment/);
  assert.match(stationJsText, /videoEl\.readyState >= 1/);
  assert.match(stationJsText, /videoEl\.currentTime = targetTime/);
  assert.match(stationJsText, /📷 Take a Picture/);
  assert.doesNotMatch(stationJsText, /Take \/ Upload Photo/);
  assert.match(
    stationJsText,
    /<input\s+id="camera-file-input"[\s\S]*?accept="image\/\*"[\s\S]*?capture="environment"\s*>/
  );
  assert.match(
    stationJsText,
    /<input\s+id="gallery-file-input"\s+class="hidden-file-input"\s+type="file"\s+accept="image\/\*"\s*>/
  );
  assert.match(stationJsText, /id="webcam-capture-modal"/);
  assert.match(stationJsText, /id="webcam-preview-video"/);
  assert.match(stationJsText, /id="btn-snap-webcam"/);
  assert.match(stationJsText, /📸 Snap Photo/);
  assert.match(stationJsText, /navigator\.mediaDevices\.getUserMedia/);
  assert.match(stationJsText, /captureVideoFrameDataUrl\(webcamVideoEl\)/);

  assert.equal(
    isMobileCameraDevice({
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148',
      maxTouchPoints: 5
    }),
    true
  );
  assert.equal(
    isMobileCameraDevice({
      userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-X210) AppleWebKit/537.36 Chrome/126.0.0.0',
      maxTouchPoints: 5
    }),
    true
  );
  assert.equal(
    isMobileCameraDevice({
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/17.4 Safari/605.1.15',
      maxTouchPoints: 5
    }),
    true,
    'iPadOS desktop-mode Safari should use native mobile camera input'
  );
  assert.equal(
    isMobileCameraDevice({
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/157.0.0.0 Safari/537.36',
      maxTouchPoints: 0
    }),
    false
  );
  assert.equal(
    isMobileCameraDevice({
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/157.0.0.0 Safari/537.36',
      maxTouchPoints: 10
    }),
    false,
    'Touchscreen Windows laptops should open the in-app webcam modal rather than Windows file dialog'
  );
  assert.equal(
    isMobileCameraDevice({
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/157.0.0.0 Safari/537.36',
      maxTouchPoints: 0
    }),
    false
  );
  const illustrationsJsText = fs.readFileSync(
    path.join(process.cwd(), 'public', 'js', 'illustrations.js'),
    'utf8'
  );
  assert.match(illustrationsJsText, /const W = 640;\s*const H = 480;/);
  assert.match(illustrationsJsText, /const padX = 50;/);
  assert.match(illustrationsJsText, /ELF POST ★ 25/);
  assert.match(cssText, /\.station-video\s*\{[^}]*width:\s*100%;[^}]*height:\s*100%;[^}]*object-fit:\s*cover;/);
  assert.match(appJsText, /preview: 'teacher'/);
  assert.match(appJsText, /setStationPreview\(null\)/);
  assert.match(cssText, /\.preview-banner\s*\{/);

  console.log('✅ All verification checks passed!');
}

run().catch((err) => {
  console.error('❌ Verification failed:', err);
  process.exit(1);
});
