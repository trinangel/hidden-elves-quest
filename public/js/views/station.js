import {
  NarratorController,
  estimateStoryDurationMs,
  playGentleOops,
  playStampFanfare,
  playSuccessChime,
  speakText
} from '../audio.js';

function formatMediaTime(seconds) {
  const safeSec = Math.max(0, Math.floor(Number(seconds) || 0));
  const mins = Math.floor(safeSec / 60);
  const secs = safeSec % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}
import {
  STATIONS,
  TEAMS,
  formatHashtag,
  getNextStationForTeam,
  getTeamRoute,
  isQuestionAnswerCorrect
} from '../data.js';
import {
  captureVideoFrameDataUrl,
  compressImageFile,
  isMobileCameraDevice
} from '../image.js';
import {
  createIllustratedSnapshot,
  renderElfSvg,
  renderFlagSvg,
  renderStationElfSvg,
  renderStationSceneSvg
} from '../illustrations.js';
import { store } from '../store.js';

const drafts = new Map();

function getDraft(teamId, stationId, station, existingPostcard) {
  const key = `${teamId}:${stationId}`;
  if (!drafts.has(key)) {
    const existingTag = existingPostcard?.hashtag || '';
    const isPresetTag = station.hashtags.includes(existingTag);
    drafts.set(key, {
      selectedAnswers: {},
      wrongQuestionIds: [],
      quizFeedback: '',
      heardSentences: new Set(),
      showKoreanHint: false,
      demoMissedQuiz: false,
      demoMediaCompleted: false,
      demoPassed: false,
      demoCooldownUntil: 0,
      photoDataUrl: existingPostcard?.photoDataUrl || '',
      caption: existingPostcard?.caption || '',
      hashtag: isPresetTag ? existingTag : station.hashtags[0],
      customHashtag: existingTag && !isPresetTag ? existingTag.replace(/^#+/, '') : '',
      speed: 'normal',
      justPublished: false,
      captainHandoffDone: false
    });
  } else if (existingPostcard && !drafts.get(key).photoDataUrl && !drafts.get(key).caption) {
    const d = drafts.get(key);
    d.photoDataUrl = existingPostcard.photoDataUrl;
    d.caption = existingPostcard.caption;
    const existingTag = existingPostcard.hashtag || '';
    if (station.hashtags.includes(existingTag)) {
      d.hashtag = existingTag;
    } else if (existingTag) {
      d.customHashtag = existingTag.replace(/^#+/, '');
    }
  }
  return drafts.get(key);
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function renderStationView({
  root,
  teamId,
  stationId,
  onNavigateStation,
  onGoToHub,
  onSwitchTeam,
  onBackToTeacher,
  isPreview: previewMode = false,
  onToast
}) {
  const team = TEAMS[teamId] || TEAMS.red;
  const station = STATIONS[stationId] || STATIONS.mexico;
  // Teacher Preview Mode: behaves like the local-only demo (no live data is read or written)
  const isPreview = Boolean(previewMode) && station.id !== 'demo';
  const isDemo = station.id === 'demo' || isPreview;
  const route = getTeamRoute(team.id);

  if (!isDemo) {
    store.markStationStarted(team.id, station.id);
  } else {
    drafts.delete(`${isPreview ? 'preview' : team.id}:${station.id}`);
  }

  const narrator = new NarratorController();
  let cooldownInterval = null;
  let activeSentenceIdx = -1;
  let wordBankManualExpanded = null;
  let scrollHandler = null;
  let scrollRafId = null;
  let lastSyncSig = '';
  let webcamStream = null;
  let webcamModalOpen = false;
  let webcamKeyHandler = null;

  const stopWebcamStream = () => {
    if (webcamStream) {
      webcamStream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // ignore
        }
      });
      webcamStream = null;
    }
    const liveVideo = root.querySelector('#webcam-preview-video');
    if (liveVideo) {
      liveVideo.pause();
      liveVideo.srcObject = null;
    }
    if (webcamKeyHandler) {
      document.removeEventListener('keydown', webcamKeyHandler);
      webcamKeyHandler = null;
    }
    webcamModalOpen = false;
  };

  const computeSyncSig = () => {
    const s = store.getState();
    const ownPostcard =
      s.postcards?.find((p) => p.teamId === team.id && p.stationId === station.id) || null;
    return JSON.stringify([
      s.stationContent?.[station.id] || null,
      s.progress?.[team.id] || null,
      ownPostcard ? [ownPostcard.id, ownPostcard.timestamp, ownPostcard.caption, ownPostcard.hashtag] : null,
      s.customClues || null
    ]);
  };

  const isMediaCompletedNow = () => {
    const stationProg = isDemo ? null : store.getTeamStationProgress(team.id, station.id);
    const existingPostcard = isDemo ? null : store.getPostcard(team.id, station.id);
    const draft = getDraft(isPreview ? 'preview' : team.id, station.id, station, existingPostcard);
    const quizPassedNow = isDemo ? draft.demoPassed : Boolean(stationProg?.quizPassed);
    const isCompletedNow = isDemo
      ? Boolean(existingPostcard || draft.justPublished)
      : stationProg?.status === 'completed' || Boolean(existingPostcard);
    return isDemo
      ? Boolean(draft.demoMediaCompleted || quizPassedNow || isCompletedNow)
      : Boolean(stationProg?.mediaCompleted || quizPassedNow || isCompletedNow);
  };

  const paint = () => {
    lastSyncSig = computeSyncSig();
    const state = store.getState();
    const teamProg = state.progress[team.id] || {};
    const stationProg = isDemo
      ? null
      : store.getTeamStationProgress(team.id, station.id);
    const existingPostcard = isDemo ? null : store.getPostcard(team.id, station.id);
    const draft = getDraft(isPreview ? 'preview' : team.id, station.id, station, existingPostcard);

    const quizPassed = isDemo ? draft.demoPassed : Boolean(stationProg?.quizPassed);
    const cooldownUntil = isDemo
      ? draft.demoCooldownUntil
      : Number(stationProg?.cooldownUntil || 0);
    const attempts = isDemo ? 0 : Number(stationProg?.attempts || 0);
    const isCompleted = isDemo
      ? Boolean(existingPostcard || draft.justPublished)
      : stationProg?.status === 'completed' || Boolean(existingPostcard);
    const mediaCompleted = isDemo
      ? Boolean(draft.demoMediaCompleted || quizPassed || isCompleted)
      : Boolean(stationProg?.mediaCompleted || quizPassed || isCompleted);

    const remainingCooldownSec = Math.max(0, Math.ceil((cooldownUntil - Date.now()) / 1000));
    const completedTotal = route.filter((id) => teamProg[id]?.status === 'completed').length;
    const nextInfo = getNextStationForTeam(team.id, station.id, teamProg);
    const heardCount = mediaCompleted
      ? station.sentences.length
      : draft.heardSentences.size;
    const activeCustomHashtag = formatHashtag(draft.customHashtag);
    const selectedHashtag = activeCustomHashtag || draft.hashtag || station.hashtags[0];
    const nextCaptainNum = nextInfo.stepNumber || 1;

    const currentRate = draft.speed === 'slow' ? 0.8 : 1.0;
    const initialTotalSec = station.videoUrl || station.audioUrl
      ? 0
      : estimateStoryDurationMs(station.sentences, currentRate) / 1000;
    narrator.setRate(currentRate);

    const routeMapHtml = route
      .map((sid, idx) => {
        const st = STATIONS[sid];
        const prog = teamProg[sid];
        const isCurrent = sid === station.id;
        const done = prog?.status === 'completed';
        const visited = prog?.status === 'in_progress' || done;
        const isDiscovered = isCurrent || visited;
        if (!isDiscovered) {
          return `
            <button
              type="button"
              class="route-step-btn is-locked"
              disabled
              aria-disabled="true"
              title="Find and scan this Hidden Elf's hallway QR code to unlock!"
            >
              <span>🔒</span>
              <span class="route-step-label">Elf #${idx + 1}</span>
            </button>
          `;
        }
        return `
          <button
            type="button"
            class="route-step-btn ${isCurrent ? 'is-active' : ''} ${done ? 'is-completed' : ''}"
            data-nav-station="${sid}"
          >
            <span>${done ? '✅' : `${idx + 1}.`}</span>
            ${renderFlagSvg(sid)}
            <span class="route-step-label">${escapeHtml(st.country)}</span>
          </button>
        `;
      })
      .join('');

    const sentencesHtml = station.sentences
      .map(
        (sentence, idx) => `
          <button
            type="button"
            class="sentence-item ${activeSentenceIdx === idx ? 'is-speaking' : ''}"
            data-sentence-idx="${idx}"
          >
            <span class="sentence-num">${idx + 1}</span>
            <span>${escapeHtml(sentence)}</span>
          </button>
        `
      )
      .join('');

    const vocabHtml = station.vocab
      .map(
        (item) => `
          <button
            type="button"
            class="vocab-card"
            data-speak-word="${escapeHtml(item.word)}"
            title="Tap to hear word"
          >
            <span class="vocab-icon">${item.icon}</span>
            <div>
              <div class="vocab-word">${escapeHtml(item.word)} 🔊</div>
              <div class="vocab-def">${escapeHtml(item.definition)}</div>
              ${
                item.ko
                  ? `<span class="vocab-ko-pill">${escapeHtml(item.ko)}</span>`
                  : ''
              }
            </div>
          </button>
        `
      )
      .join('');

    const questionsHtml = station.questions
      .map((q, qIdx) => {
        const isMulti = q.type === 'multi';
        const selectedList = Array.isArray(draft.selectedAnswers[q.id])
          ? draft.selectedAnswers[q.id]
          : [];
        const selectedOpt = draft.selectedAnswers[q.id];
        const needsLook = draft.wrongQuestionIds.includes(q.id);
        const cardClass = quizPassed
          ? 'is-correct'
          : needsLook
            ? 'needs-look'
            : '';
        const letters = ['A', 'B', 'C', 'D', 'E'];
        return `
          <div class="quiz-question ${cardClass}" data-question-id="${q.id}">
            <p class="quiz-prompt">
              Q${qIdx + 1}. ${escapeHtml(q.prompt)}
              ${isMulti ? '<span class="multi-badge">☑️ Check all that apply</span>' : ''}
              ${needsLook ? '<span style="color:var(--cranberry-600); font-size:0.9rem;"> — Check this one again!</span>' : ''}
            </p>
            <div class="quiz-options">
              ${q.options
                .map((opt, optIdx) => {
                  const isSelected = isMulti
                    ? selectedList.includes(optIdx)
                    : selectedOpt === optIdx;
                  return `
                    <button
                      type="button"
                      class="quiz-option ${isSelected ? 'is-selected' : ''}"
                      data-q-id="${q.id}"
                      data-q-type="${isMulti ? 'multi' : 'single'}"
                      data-opt-idx="${optIdx}"
                      ${isMulti ? `role="checkbox" aria-checked="${isSelected ? 'true' : 'false'}"` : ''}
                      ${!mediaCompleted || quizPassed || remainingCooldownSec > 0 ? 'disabled' : ''}
                    >
                      ${
                        isMulti
                          ? `<span class="quiz-checkbox">${isSelected ? '✓' : ''}</span>`
                          : `<span class="quiz-letter">${letters[optIdx] || optIdx + 1}</span>`
                      }
                      <span>${escapeHtml(opt)}</span>
                    </button>
                  `;
                })
                .join('')}
            </div>
          </div>
        `;
      })
      .join('');

    const mediaSig = `${station.videoUrl || ''}|${station.audioUrl || ''}`;
    const prevMediaStage = root.querySelector('.media-stage');
    const reuseMediaStage = Boolean(
      prevMediaStage &&
        (station.videoUrl || station.audioUrl) &&
        prevMediaStage.dataset.mediaSig === mediaSig &&
        prevMediaStage.querySelector('#station-video')
    );
    if (reuseMediaStage) {
      prevMediaStage.remove();
    }
    root.querySelectorAll('audio, video').forEach((m) => m.pause());

    root.innerHTML = `
      <div class="station-theme team-theme-${escapeHtml(team.id)}">
      <header class="station-topbar">
        <div class="station-topbar-inner">
          <div class="topbar-row">
            <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
              ${
                isPreview
                  ? `
                <span class="team-pill" style="background:var(--forest-800);">
                  👁 Teacher Preview
                </span>
                <span style="font-weight:600; font-size:0.9rem; color:var(--forest-800);">
                  ${escapeHtml(station.country)} • ${escapeHtml(station.elfBadge)}
                </span>
              `
                  : isDemo
                  ? `
                <span class="team-pill" style="background:var(--forest-800);">
                  🎮 How to Play
                </span>
                <span style="font-weight:800; font-size:0.9rem; color:var(--forest-800);">
                  Korea Practice Tutorial
                </span>
              `
                  : `
                <span class="team-pill" style="background:${team.color};">
                  ${team.emoji} ${escapeHtml(team.name)}
                </span>
                <span style="font-weight:800; font-size:0.9rem; color:var(--forest-800);">
                  🏅 ${completedTotal} / ${route.length} Stamps
                </span>
              `
              }
            </div>
            <div style="display:flex; gap:8px;">
              ${
                isDemo
                  ? `<button type="button" id="btn-back-teacher" class="btn btn-forest btn-sm">${isPreview ? '← Back to Station Editor' : '← Back to Elf Teams'}</button>`
                  : `<button type="button" id="btn-switch-team" class="btn btn-outline btn-sm">
                      ⇄ Switch Team
                    </button>`
              }
            </div>
          </div>

          ${
            isDemo
              ? ''
              : `
            <nav class="route-map" aria-label="Team 5-Station Route Map">
              ${routeMapHtml}
            </nav>
          `
          }
        </div>
      </header>

      <main class="container">
        <!-- STEP 1: WATCH, LISTEN & WORD BANK -->
        <section class="step-card" id="step-1">
          <div class="step-badge">Step 1 • Watch &amp; Listen</div>
          <div class="station-header">
            <div class="station-title-wrap">
              ${renderFlagSvg(station.id)}
              <div>
                <h1>Christmas in ${escapeHtml(station.country)}</h1>
              </div>
            </div>
            <div class="elf-character-pill">
              ${renderStationElfSvg(station.id, 42)}
              <span>${escapeHtml(station.elfBadge)}</span>
            </div>
          </div>

          <div class="media-stage" data-media-sig="${escapeHtml(mediaSig)}">
            <div class="media-viewport">
              ${
                station.videoUrl
                  ? `
                <video
                  id="station-video"
                  class="station-video"
                  preload="auto"
                  playsinline
                  src="${escapeHtml(station.videoUrl)}"
                ></video>
                ${
                  station.audioUrl
                    ? `<audio id="station-narration" preload="auto" src="${escapeHtml(station.audioUrl)}"></audio>`
                    : ''
                }
              `
                  : `
                <div id="scene-wrapper" class="scene-clickable" title="Tap to play or stop">
                  ${renderStationSceneSvg(station.id, narrator.isPlaying)}
                </div>
                ${
                  station.audioUrl
                    ? `<audio id="station-video" class="station-audio-el" preload="metadata" src="${escapeHtml(station.audioUrl)}"></audio>`
                    : ''
                }
              `
              }
              <button
                type="button"
                id="btn-play-overlay"
                class="media-play-overlay ${narrator.isPlaying ? 'is-hidden' : ''}"
                aria-label="Play story"
              >
                <span class="media-play-triangle" aria-hidden="true">▶</span>
              </button>
            </div>

            <div class="media-player-bar">
              <div class="timeline-track" aria-label="Story progress (locked)">
                <div id="media-progress-fill" class="timeline-fill" style="width:0%;"></div>
                <div id="media-progress-thumb" class="timeline-thumb" style="left:0%;"></div>
              </div>

              <div class="media-controls">
                <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                  <button type="button" id="btn-play-clip" class="media-icon-btn" aria-label="Play or pause">
                    ${narrator.isPlaying ? '⏸' : '▶'}
                  </button>
                  <button type="button" id="btn-replay-clip" class="media-icon-btn" aria-label="Replay" title="Replay">
                    ↺
                  </button>
                  <span id="media-timestamp" class="media-timestamp-pill">
                    0:00 / ${formatMediaTime(initialTotalSec)}
                  </span>
                </div>
                <div class="speed-control-wrap">
                  <span class="speed-label">Speed:</span>
                  <div class="speed-toggle" role="group" aria-label="Playback speed">
                    <button type="button" class="speed-btn ${draft.speed === 'normal' ? 'is-active' : ''}" data-speed="normal">
                      1x
                    </button>
                    <button type="button" class="speed-btn ${draft.speed === 'slow' ? 'is-active' : ''}" data-speed="slow">
                      0.8x
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="sentences-list" id="sentences-list">
            ${sentencesHtml}
          </div>
        </section>

        <!-- PINNED 3-WORD VOCABULARY BANK -->
        <div class="vocab-pinned-wrap ${!quizPassed ? 'is-sticky' : ''}" id="vocab-pinned-wrap" aria-label="Pinned Vocabulary Word Bank">
          <button type="button" class="vocab-collapsed-pill" id="btn-expand-wordbank" aria-expanded="false">
            <span>📖 Word Bank (${station.vocab.length} words) • Tap to open</span>
          </button>
          <div class="vocab-bank" id="vocab-bank-card">
            <div class="vocab-bank-header">
              <span>📌 Word Bank (Tap to hear! 🔊)</span>
              <div style="display:flex; align-items:center; gap:8px;">
                <span style="font-size:0.78rem; color:#DDECE2;">Tap any word!</span>
                ${
                  quizPassed
                    ? `<button type="button" class="vocab-collapse-btn" id="btn-collapse-wordbank">▲ Collapse</button>`
                    : ''
                }
              </div>
            </div>
            <div class="vocab-grid">
              ${vocabHtml}
            </div>
          </div>
        </div>

        <!-- STEP 2: EMBEDDED COMPREHENSION GATE -->
        <section class="step-card" id="step-2">
          <div class="step-badge">Step 2 • Team Quiz</div>
          <h2 style="margin:0 0 4px; color:var(--forest-900);">Answer 2 Questions!</h2>
          <p style="margin:0; color:var(--ink-700); font-size:0.94rem;">
            Check the Word Bank above!
            ${attempts > 0 ? `<strong>(Tries: ${attempts})</strong>` : ''}
          </p>

          ${
            !mediaCompleted
              ? `
            <div class="quiz-lock-banner" role="status">
              <div style="flex:1;">
                <strong>🔒 Watch &amp; listen to the full story clip above to unlock the quiz!</strong>
                <div style="font-size:0.88rem; color:var(--ink-700); margin-top:2px;">
                  Press Play in Step 1 first!
                </div>
              </div>
              <button type="button" id="btn-unlock-play-story" class="btn btn-gold btn-sm">
                ▶ Play Story
              </button>
            </div>
          `
              : ''
          }

          <div class="${!mediaCompleted ? 'quiz-locked' : ''}">
            ${questionsHtml}
          </div>

          <div id="cooldown-area">
            ${
              remainingCooldownSec > 0
                ? `
              <div class="cooldown-banner" role="alert">
                <div class="cooldown-clock" id="cooldown-seconds">${remainingCooldownSec}s</div>
                <div>
                  <strong style="color:var(--cranberry-600); font-size:1.05rem;">
                    Re-watch the clip and check the Word Bank!
                  </strong>
                  <div style="font-size:0.92rem; color:var(--ink-700); margin-top:2px;">
                    Take <span id="cooldown-inline">${remainingCooldownSec}</span> seconds to read the story sentences together before trying again.
                  </div>
                </div>
              </div>
            `
                : ''
            }
          </div>

          ${
            draft.quizFeedback && remainingCooldownSec === 0 && !quizPassed
              ? `<p style="margin:12px 0 0; color:var(--cranberry-600); font-weight:800;">${escapeHtml(draft.quizFeedback)}</p>`
              : ''
          }

          ${
            quizPassed
              ? `
            <div class="pass-banner">
              <span style="font-size:1.4rem;">🎉</span>
              <span>Awesome teamwork! Quiz passed — the Digital Postcard Studio is unlocked below!</span>
            </div>
          `
              : `
            <div style="margin-top:16px; display:flex; align-items:center; gap:12px; flex-wrap:wrap;">
              <button
                type="button"
                id="btn-submit-quiz"
                class="btn btn-primary btn-lg"
                ${!mediaCompleted || remainingCooldownSec > 0 ? 'disabled' : ''}
              >
                ${
                  !mediaCompleted
                    ? '🔒 Listen to Story First'
                    : remainingCooldownSec > 0
                      ? `⏳ Wait ${remainingCooldownSec}s`
                      : attempts > 0
                        ? '🔁 Try Again'
                        : '✅ Check Answers'
                }
              </button>
            </div>
          `
          }
        </section>

        <!-- STEP 3: DIGITAL POSTCARD STUDIO -->
        <section class="step-card" id="step-3">
          <div class="step-badge">Step 3 • Postcard Studio</div>
          <h2 style="margin:0 0 6px; color:var(--forest-900);">Make Your ${escapeHtml(station.country)} Postcard!</h2>

          ${
            !quizPassed
              ? `
            <div class="locked-panel">
              <div style="font-size:2rem; margin-bottom:6px;">🔒</div>
              <strong>Pass Step 2 to unlock camera!</strong>
            </div>
          `
              : `
            <p style="margin:0 0 12px; color:var(--ink-700); font-weight:700;">
              📸 <strong>Pose Idea:</strong> ${escapeHtml(station.propsPrompt)}
            </p>

            <div class="studio-grid">
              <div class="photo-dropzone">
                <div class="photo-preview-frame" id="photo-preview-frame">
                  ${
                    draft.photoDataUrl
                      ? `<img src="${draft.photoDataUrl}" alt="${escapeHtml(team.name)} at ${escapeHtml(station.country)}">`
                      : `<div style="padding:18px; color:var(--ink-500); font-weight:600;">
                          📷 No team photo yet.<br>Tap Take a Picture below!
                        </div>`
                  }
                </div>

                <input
                  id="camera-file-input"
                  class="hidden-file-input"
                  type="file"
                  accept="image/*"
                  capture="environment"
                >
                <input
                  id="gallery-file-input"
                  class="hidden-file-input"
                  type="file"
                  accept="image/*"
                >

                <div style="display:flex; gap:8px; flex-wrap:wrap; justify-content:center;">
                  <button type="button" id="btn-take-photo" class="btn btn-primary">
                    📷 Take a Picture
                  </button>
                  <button type="button" id="btn-choose-gallery" class="btn btn-outline btn-sm">
                    🖼️ Gallery
                  </button>
                  <button type="button" id="btn-sticker-snap" class="btn btn-outline btn-sm">
                    ✨ Sticker Snap
                  </button>
                </div>
                <span style="font-size:0.8rem; color:var(--ink-500);">
                  Photos automatically resize for fast classroom loading.
                </span>
              </div>

              <div>
                <label for="postcard-caption" style="display:block; font-weight:900; color:var(--forest-800); margin-bottom:6px;">
                  ✏️ Write 1 English Sentence:
                </label>

                <div style="font-size:0.82rem; font-weight:800; color:var(--ink-500);">
                  1. Tap a sentence starter:
                </div>
                <div class="chip-group">
                  ${station.sentenceStarters
                    .map(
                      (starter) => `
                        <button type="button" class="chip-btn" data-starter="${escapeHtml(starter)}">
                          + ${escapeHtml(starter)}
                        </button>
                      `
                    )
                    .join('')}
                </div>

                <div style="font-size:0.82rem; font-weight:800; color:var(--ink-500);">
                  2. Tap a Word Bank word:
                </div>
                <div class="chip-group">
                  ${station.vocab
                    .map(
                      (v) => `
                        <button type="button" class="chip-btn" data-vocab-insert="${escapeHtml(v.word)}">
                          ${v.icon} ${escapeHtml(v.word)}
                        </button>
                      `
                    )
                    .join('')}
                </div>

                <textarea
                  id="postcard-caption"
                  class="caption-textarea"
                  maxlength="240"
                  placeholder="Write 1 sentence about ${escapeHtml(station.country)}..."
                >${escapeHtml(draft.caption)}</textarea>

                <div style="font-size:0.82rem; font-weight:800; color:var(--ink-500); margin-top:10px;">
                  3. Pick a hashtag or make one:
                </div>
                <div class="chip-group">
                  ${station.hashtags
                    .map(
                      (tag) => `
                        <button
                          type="button"
                          class="chip-btn ${!activeCustomHashtag && draft.hashtag === tag ? 'is-selected' : ''}"
                          data-hashtag="${escapeHtml(tag)}"
                        >
                          ${escapeHtml(tag)}
                        </button>
                      `
                    )
                    .join('')}
                </div>

                <label for="custom-hashtag-input" style="display:block; font-size:0.82rem; font-weight:800; color:var(--forest-800); margin-top:6px;">
                  ✨ Create Your Own Hashtag:
                </label>
                <div class="custom-hashtag-row">
                  <span class="hashtag-prefix">#</span>
                  <input
                    id="custom-hashtag-input"
                    class="custom-hashtag-input"
                    type="text"
                    maxlength="32"
                    placeholder="MyTeamTag"
                    value="${escapeHtml(draft.customHashtag)}"
                  >
                </div>

                <button type="button" id="btn-publish-postcard" class="btn btn-forest btn-lg" style="width:100%; margin-top:12px;">
                  📮 ${isCompleted ? 'Update Postcard!' : 'Publish Postcard!'}
                </button>
              </div>
            </div>
          `
          }
        </section>

        <!-- STEP 4: NEXT CLUE & NUMBERED CAPTAIN SWAP -->
        ${
          isCompleted
            ? `
          <section class="celebration-card" id="step-4">
            <div class="stamp-badge">
              🏅 ${escapeHtml(station.country)} Stamp Earned!
            </div>
            <h2 style="margin:12px 0 4px; color:var(--forest-900); font-size:1.45rem;">
              ${
                isPreview
                  ? '🎉 Preview Complete!'
                  : isDemo
                  ? '🎉 Demo Finished! Are You Ready?'
                  : nextInfo.isComplete
                    ? `🎉 All ${route.length} Elves Found!`
                    : `🌟 Great Job, ${escapeHtml(team.name)}!`
              }
            </h2>

            ${
              isDemo
                ? `
              <div class="clue-box">
                ${
                  isPreview
                    ? `
                  <div style="font-size:1.08rem; font-weight:900; color:var(--forest-800);">
                    🎓 Preview Complete!
                  </div>
                  <p style="margin:6px 0 0; color:var(--ink-700);">
                    You tested the full student flow. Nothing from this preview was saved to live classroom data.
                  </p>
                `
                    : `
                  <div class="how-to-play-card-heading">
                    🧭 How to Play:
                  </div>
                  <p class="how-to-play-card-subtitle">
                    This is a team activity.
                  </p>
                  <ol class="how-to-play-steps">
                    <li>With your team, read the hint!</li>
                    <li>Use the hint to find the hidden elf!</li>
                    <li>Scan the elf's QR code.</li>
                    <li>Like this practice round, watch the video, answer the quiz, and send a postcard!</li>
                    <li>Change the leader each round.</li>
                  </ol>
                `
                }
              </div>
              <div style="margin-top:16px;">
                <button type="button" id="btn-back-teacher-step4" class="btn btn-forest btn-lg">
                  ${isPreview ? '← Back to Station Editor' : '← Back to Elf Teams'}
                </button>
              </div>
            `
                : nextInfo.isComplete
                  ? `
              <div class="clue-box">
                <div style="font-size:1.1rem; font-weight:900; color:var(--forest-800);">
                  🏫 Return to classroom!
                </div>
                <p style="margin:6px 0 0; color:var(--ink-700);">
                  Show your postcards in Period 4!
                </p>
              </div>
              <div style="margin-top:16px;">
                <button type="button" id="btn-back-home" class="btn btn-outline btn-lg">
                  🗺️ Open Mission Passport
                </button>
              </div>
            `
                : (() => {
                    const nextIsDiscovered =
                      teamProg[nextInfo.station.id]?.status === 'in_progress' ||
                      teamProg[nextInfo.station.id]?.status === 'completed';
                    const clueRevealed = nextIsDiscovered || draft.captainHandoffDone;
                    const liveNextClue = store.getStationClue(nextInfo.station.id);

                    if (!clueRevealed) {
                      return `
                        <div class="captain-gate-card" role="region" aria-label="Captain Rotation Handoff">
                          <div style="font-size:2.2rem; line-height:1;">🤝📱</div>
                          <h3 style="margin:8px 0 4px; font-size:1.3rem; color:#FFFFFF;">
                            Pass tablet to Captain #${nextCaptainNum}!
                          </h3>
                          <p style="margin:0 0 14px; color:#FFF4D2; font-weight:700;">
                            New Captain: tap below for Clue #${nextInfo.stepNumber}!
                          </p>
                          <button type="button" id="btn-confirm-captain" class="btn btn-gold btn-lg">
                            ✋ I'm Captain #${nextCaptainNum} — Show Next Clue!
                          </button>
                        </div>
                      `;
                    }

                    return `
                      <div class="clue-box">
                        ${
                          nextIsDiscovered
                            ? `
                          <div style="font-size:0.85rem; font-weight:900; text-transform:uppercase; color:var(--cranberry-600);">
                            🗺️ Stop #${nextInfo.stepNumber} of ${nextInfo.totalSteps}
                          </div>
                          <div style="display:flex; align-items:center; gap:12px; margin-top:8px;">
                            ${renderFlagSvg(nextInfo.station.id)}
                            <div>
                              <div style="font-size:1.18rem; font-weight:900; color:var(--forest-900);">
                                ${escapeHtml(nextInfo.station.country)} (${escapeHtml(nextInfo.station.title)})
                              </div>
                              <div style="font-size:1rem; font-weight:700; color:var(--ink-700); margin-top:2px;">
                                🔎 ${escapeHtml(liveNextClue)}
                              </div>
                            </div>
                          </div>
                        `
                            : `
                          <div style="font-size:0.85rem; font-weight:900; text-transform:uppercase; color:var(--cranberry-600);">
                            ✅ Captain #${nextCaptainNum} Ready • Clue #${nextInfo.stepNumber}
                          </div>
                          <div style="display:flex; align-items:center; gap:14px; margin-top:10px;">
                            <div class="mystery-badge-circle" aria-hidden="true">❓</div>
                            <div>
                              <div style="font-size:1.18rem; font-weight:900; color:var(--forest-900);">
                                Find Hidden Elf #${nextInfo.stepNumber}!
                              </div>
                              <div style="font-size:1.05rem; font-weight:800; color:var(--ink-700); margin-top:3px;">
                                🔎 ${escapeHtml(liveNextClue)}
                              </div>
                            </div>
                          </div>
                        `
                        }
                      </div>

                      <div style="margin-top:16px; display:flex; gap:10px; flex-wrap:wrap; align-items:center;">
                        ${
                          nextIsDiscovered
                            ? `<button type="button" id="btn-go-next-station" class="btn btn-forest btn-lg">
                                Go to ${escapeHtml(nextInfo.station.country)} →
                              </button>`
                            : `<div class="qr-scan-next-pill">
                                📷 Walk there and scan the Elf's QR!
                              </div>`
                        }
                        <button type="button" id="btn-back-home" class="btn btn-outline btn-lg">
                          🗺️ Open Mission Passport
                        </button>
                      </div>
                    `;
                  })()
            }
          </section>
        `
            : ''
        }
      </main>

      <div id="webcam-capture-modal" class="modal-backdrop" hidden>
        <div class="modal-card webcam-modal-card" role="dialog" aria-modal="true" aria-labelledby="webcam-modal-title">
          <div class="webcam-modal-header">
            <div>
              <h2 id="webcam-modal-title" style="margin:0; font-size:1.22rem; color:var(--forest-900);">
                📷 Take a ${escapeHtml(station.country)} Postcard Photo
              </h2>
              <p class="webcam-pose-hint">
                📸 <strong>Pose Idea:</strong> ${escapeHtml(station.propsPrompt)}
              </p>
            </div>
            <button type="button" id="btn-close-webcam" class="btn btn-outline btn-sm">✕ Close</button>
          </div>

          <div class="webcam-preview-frame">
            <video id="webcam-preview-video" class="webcam-preview-video" autoplay playsinline muted></video>
          </div>

          <p id="webcam-status-text" class="webcam-status-text">
            Starting camera...
          </p>

          <div class="webcam-modal-actions">
            <button type="button" id="btn-snap-webcam" class="btn btn-primary btn-lg" disabled>
              📸 Snap Photo
            </button>
            <button type="button" id="btn-cancel-webcam" class="btn btn-outline">
              Cancel
            </button>
          </div>
        </div>
      </div>
      </div>
    `;

    // Wire events
    root.querySelectorAll('[data-nav-station]').forEach((btn) => {
      btn.addEventListener('click', () => {
        narrator.stop();
        onNavigateStation(btn.dataset.navStation);
      });
    });

    root.querySelector('#btn-switch-team')?.addEventListener('click', () => {
      narrator.stop();
      onSwitchTeam();
    });

    const handleBackToTeacher = () => {
      narrator.stop();
      if (onBackToTeacher) onBackToTeacher();
      else if (onGoToHub) onGoToHub();
    };

    root.querySelector('#btn-back-teacher')?.addEventListener('click', handleBackToTeacher);
    root.querySelector('#btn-back-teacher-step4')?.addEventListener('click', handleBackToTeacher);

    if (reuseMediaStage && prevMediaStage) {
      root.querySelector('.media-stage')?.replaceWith(prevMediaStage);
      prevMediaStage.querySelectorAll('[data-speed]').forEach((b) => {
        b.classList.toggle('is-active', b.dataset.speed === draft.speed);
      });
    }

    const playBtn = root.querySelector('#btn-play-clip');
    const playOverlayBtn = root.querySelector('#btn-play-overlay');
    const sceneWrapperEl = root.querySelector('#scene-wrapper');
    const replayBtn = root.querySelector('#btn-replay-clip');
    const videoEl = root.querySelector('#station-video');
    const progressFillEl = root.querySelector('#media-progress-fill');
    const progressThumbEl = root.querySelector('#media-progress-thumb');
    const timestampEl = root.querySelector('#media-timestamp');

    const updateTimelineUi = (currentSec, totalSec, ratio) => {
      const pct = Math.max(0, Math.min(100, (ratio || 0) * 100));
      if (progressFillEl) progressFillEl.style.width = `${pct}%`;
      if (progressThumbEl) progressThumbEl.style.left = `${pct}%`;
      if (timestampEl) {
        timestampEl.textContent = `${formatMediaTime(currentSec)} / ${formatMediaTime(totalSec)}`;
      }
    };

    const handleStoryComplete = async () => {
      if (isMediaCompletedNow()) return;
      playSuccessChime();
      onToast('✅ Story complete! Quiz unlocked!');
      if (isDemo) {
        draft.demoMediaCompleted = true;
        paint();
      } else {
        await store.markMediaCompleted(team.id, station.id);
      }
    };

    const getVideoSentenceBounds = (dur) => {
      const count = Math.max(1, station.sentences.length);
      if (
        Array.isArray(station.sentenceTimings) &&
        station.sentenceTimings.length === count
      ) {
        const cap = dur > 0 ? dur : Infinity;
        return station.sentenceTimings.map((start, i) => ({
          start: Math.min(cap, Math.max(0, Number(start) || 0)),
          end:
            i + 1 < count
              ? Math.min(cap, Math.max(0, Number(station.sentenceTimings[i + 1]) || dur))
              : dur
        }));
      }
      const seg = dur / count;
      return Array.from({ length: count }, (_, i) => ({
        start: i * seg,
        end: i + 1 < count ? (i + 1) * seg : dur
      }));
    };

    const getSentenceTargetTime = (idx, dur) => {
      const count = Math.max(1, station.sentences.length);
      const safeIdx = Math.max(0, Math.min(count - 1, idx));
      if (
        Array.isArray(station.sentenceTimings) &&
        station.sentenceTimings.length === count
      ) {
        const raw = Math.max(0, Number(station.sentenceTimings[safeIdx]) || 0);
        return dur > 0 ? Math.min(raw, Math.max(0, dur - 0.05)) : raw;
      }
      if (dur > 0) {
        const bounds = getVideoSentenceBounds(dur);
        return bounds[safeIdx]?.start ?? 0;
      }
      return 0;
    };

    const getSentenceIndexAtTime = (currentTime, dur) => {
      if (station.sentences.length === 0) return -1;
      if (
        !(dur > 0) &&
        Array.isArray(station.sentenceTimings) &&
        station.sentenceTimings.length === station.sentences.length
      ) {
        for (let i = station.sentenceTimings.length - 1; i >= 0; i -= 1) {
          if (currentTime + 0.04 >= (Number(station.sentenceTimings[i]) || 0)) return i;
        }
        return 0;
      }
      if (!(dur > 0)) return -1;
      const bounds = getVideoSentenceBounds(dur);
      for (let i = bounds.length - 1; i >= 0; i -= 1) {
        if (currentTime + 0.04 >= bounds[i].start) return i;
      }
      return 0;
    };

    const updatePlaybackUi = () => {
      const sceneWrap = root.querySelector('#scene-wrapper svg');
      if (sceneWrap) {
        sceneWrap.classList.toggle('scene-playing', videoEl ? !videoEl.paused : narrator.isPlaying);
      }
      if (playOverlayBtn && !videoEl) {
        playOverlayBtn.classList.toggle('is-hidden', narrator.isPlaying);
      }
      if (playBtn && !videoEl) {
        playBtn.textContent = narrator.isPlaying ? '⏸' : '▶';
      }
      root.querySelectorAll('[data-sentence-idx]').forEach((el) => {
        const idx = Number(el.dataset.sentenceIdx);
        el.classList.toggle('is-speaking', idx === activeSentenceIdx);
      });
    };

    const getActiveRate = () => (draft.speed === 'slow' ? 0.8 : 1.0);

    const startStoryPlayback = () => {
      if (videoEl) {
        videoEl.playbackRate = getActiveRate();
        const playPromise = videoEl.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {});
        }
      } else if (narrator.isPaused) {
        narrator.resume();
      } else {
        narrator.playSentences(station.sentences, 0);
      }
    };

    const toggleStoryPlayback = () => {
      if (videoEl) {
        if (videoEl.paused) startStoryPlayback();
        else videoEl.pause();
        return;
      }
      if (narrator.isPlaying) {
        narrator.pause();
      } else if (narrator.isPaused) {
        narrator.resume();
      } else {
        narrator.playSentences(station.sentences, 0);
      }
    };

    if (videoEl && !videoEl.dataset.bound) {
      videoEl.dataset.bound = '1';
      videoEl._maxWatchedTime = 0;
      videoEl._continuousFromStart = true;
      videoEl._pendingMetadataSeek = null;
      videoEl._programmaticSeek = null;

      videoEl.playbackRate = getActiveRate();
      videoEl.addEventListener('loadedmetadata', () => {
        if (typeof videoEl._pendingMetadataSeek === 'function') {
          const fn = videoEl._pendingMetadataSeek;
          videoEl._pendingMetadataSeek = null;
          fn();
          return;
        }
        const dur = Number.isFinite(videoEl.duration) ? videoEl.duration : 0;
        const cur = videoEl.currentTime || 0;
        updateTimelineUi(cur, dur, dur > 0 ? cur / dur : 0);
      });
      videoEl.addEventListener('play', () => {
        narrator.stop();
        playOverlayBtn?.classList.add('is-hidden');
        if (playBtn) playBtn.textContent = '⏸';
        root.querySelector('#scene-wrapper svg')?.classList.add('scene-playing');
        const pending = videoEl._programmaticSeek;
        if (pending && Date.now() < pending.expiresAt) {
          activeSentenceIdx = pending.idx;
          updatePlaybackUi();
          return;
        }
        const dur = Number.isFinite(videoEl.duration) ? videoEl.duration : 0;
        if (dur > 0) {
          activeSentenceIdx = getSentenceIndexAtTime(videoEl.currentTime, dur);
          updatePlaybackUi();
        }
      });
      videoEl.addEventListener('playing', () => {
        const pending = videoEl._programmaticSeek;
        if (
          pending &&
          !pending.retried &&
          Date.now() < pending.expiresAt &&
          pending.targetTime > 0.25 &&
          videoEl.currentTime < 0.2 &&
          !videoEl.seeking
        ) {
          pending.retried = true;
          try {
            videoEl.currentTime = pending.targetTime;
          } catch {
            // ignore
          }
        }
      });
      videoEl.addEventListener('seeked', () => {
        const pending = videoEl._programmaticSeek;
        if (
          pending &&
          Math.abs(videoEl.currentTime - pending.targetTime) <= 0.8
        ) {
          videoEl._programmaticSeek = null;
        }
        const dur = Number.isFinite(videoEl.duration) ? videoEl.duration : 0;
        if (dur > 0) {
          updateTimelineUi(videoEl.currentTime, dur, videoEl.currentTime / dur);
          const idxNow = getSentenceIndexAtTime(videoEl.currentTime, dur);
          if (idxNow >= 0) {
            draft.heardSentences.add(idxNow);
            activeSentenceIdx = idxNow;
            updatePlaybackUi();
          }
        }
      });
      videoEl.addEventListener('pause', () => {
        playOverlayBtn?.classList.remove('is-hidden');
        if (playBtn) playBtn.textContent = '▶';
        root.querySelector('#scene-wrapper svg')?.classList.remove('scene-playing');
      });
      videoEl.addEventListener('timeupdate', () => {
        const pending = videoEl._programmaticSeek;
        if (pending && Date.now() < pending.expiresAt) {
          if (Math.abs(videoEl.currentTime - pending.targetTime) > 0.8) {
            return;
          }
          videoEl._programmaticSeek = null;
        }
        if (videoEl.seeking) return;

        if (videoEl.currentTime > (videoEl._maxWatchedTime || 0)) {
          videoEl._maxWatchedTime = videoEl.currentTime;
        }
        const dur = Number.isFinite(videoEl.duration) ? videoEl.duration : 0;
        const ratio = dur > 0 ? videoEl.currentTime / dur : 0;
        updateTimelineUi(videoEl.currentTime, dur, ratio);

        if (dur > 0 && (!videoEl.paused || videoEl.currentTime > 0)) {
          const nextIdx = getSentenceIndexAtTime(videoEl.currentTime, dur);
          if (nextIdx >= 0) {
            draft.heardSentences.add(nextIdx);
          }
          if (nextIdx !== activeSentenceIdx) {
            activeSentenceIdx = nextIdx;
            updatePlaybackUi();
          }
        }
      });
      videoEl.addEventListener('seeking', () => {
        if (videoEl.currentTime <= 0.25) {
          videoEl._continuousFromStart = true;
        } else if (videoEl.currentTime > (videoEl._maxWatchedTime || 0) + 0.5) {
          videoEl._continuousFromStart = false;
        }
      });
      videoEl.addEventListener('ended', () => {
        videoEl._programmaticSeek = null;
        playOverlayBtn?.classList.remove('is-hidden');
        if (playBtn) playBtn.textContent = '▶';
        root.querySelector('#scene-wrapper svg')?.classList.remove('scene-playing');
        const dur = Number.isFinite(videoEl.duration) ? videoEl.duration : 0;
        updateTimelineUi(dur, dur, 1);
        if (station.sentences.length > 0) {
          draft.heardSentences.add(station.sentences.length - 1);
          if (videoEl._continuousFromStart) {
            for (let i = 0; i < station.sentences.length; i += 1) {
              draft.heardSentences.add(i);
            }
          }
        }
        activeSentenceIdx = -1;
        updatePlaybackUi();
        if (
          isMediaCompletedNow() ||
          videoEl._continuousFromStart ||
          draft.heardSentences.size >= station.sentences.length
        ) {
          handleStoryComplete();
        } else {
          onToast('🎧 Watch all 4 sentences from the beginning to unlock the quiz!');
        }
      });

      // Optional separate narration track kept in sync with a (muted) video
      const narrationEl = root.querySelector('#station-narration');
      if (narrationEl) {
        videoEl.muted = true;
        narrationEl.playbackRate = videoEl.playbackRate;
        videoEl.addEventListener('play', () => {
          narrationEl.currentTime = videoEl.currentTime;
          narrationEl.play().catch(() => {});
        });
        videoEl.addEventListener('pause', () => narrationEl.pause());
        videoEl.addEventListener('ended', () => narrationEl.pause());
        videoEl.addEventListener('ratechange', () => {
          narrationEl.playbackRate = videoEl.playbackRate;
        });
        videoEl.addEventListener('timeupdate', () => {
          if (!videoEl.seeking && Math.abs(narrationEl.currentTime - videoEl.currentTime) > 0.4) {
            narrationEl.currentTime = videoEl.currentTime;
          }
        });
      }

      playBtn?.addEventListener('click', toggleStoryPlayback);
      playOverlayBtn?.addEventListener('click', toggleStoryPlayback);
      sceneWrapperEl?.addEventListener('click', toggleStoryPlayback);
      if (videoEl.tagName === 'VIDEO') {
        videoEl.addEventListener('click', toggleStoryPlayback);
      }

      replayBtn?.addEventListener('click', () => {
        videoEl._pendingMetadataSeek = null;
        videoEl._programmaticSeek = { idx: 0, targetTime: 0, expiresAt: Date.now() + 1500 };
        videoEl._continuousFromStart = true;
        videoEl.currentTime = 0;
        activeSentenceIdx = 0;
        updatePlaybackUi();
        startStoryPlayback();
      });

      root.querySelectorAll('.media-stage [data-speed]').forEach((btn) => {
        btn.addEventListener('click', () => {
          draft.speed = btn.dataset.speed;
          const rate = getActiveRate();
          narrator.setRate(rate);
          videoEl.playbackRate = rate;
          root.querySelectorAll('[data-speed]').forEach((b) => {
            b.classList.toggle('is-active', b.dataset.speed === draft.speed);
          });
        });
      });
    }

    narrator.setCallbacks({
      onSentenceChange: (idx) => {
        activeSentenceIdx = idx;
        updatePlaybackUi();
      },
      onStateChange: () => {
        updatePlaybackUi();
      },
      onProgress: ({ currentSec, totalSec, ratio }) => {
        if (!videoEl) {
          updateTimelineUi(currentSec, totalSec, ratio);
        }
      },
      onSentenceEnd: (idx) => {
        draft.heardSentences.add(idx);
        updatePlaybackUi();
        if (draft.heardSentences.size >= station.sentences.length) {
          handleStoryComplete();
        }
      },
      onComplete: () => {
        if (draft.heardSentences.size >= station.sentences.length) {
          handleStoryComplete();
        }
      }
    });

    if (!videoEl) {
      playBtn?.addEventListener('click', toggleStoryPlayback);
      playOverlayBtn?.addEventListener('click', toggleStoryPlayback);
      sceneWrapperEl?.addEventListener('click', toggleStoryPlayback);

      replayBtn?.addEventListener('click', () => {
        narrator.playSentences(station.sentences, 0);
      });

      root.querySelectorAll('[data-speed]').forEach((btn) => {
        btn.addEventListener('click', () => {
          draft.speed = btn.dataset.speed;
          const rate = getActiveRate();
          narrator.setRate(rate);
          if (!narrator.isPlaying) {
            const totalSec = estimateStoryDurationMs(station.sentences, rate) / 1000;
            updateTimelineUi(0, totalSec, 0);
          }
          root.querySelectorAll('[data-speed]').forEach((b) => {
            b.classList.toggle('is-active', b.dataset.speed === draft.speed);
          });
          if (narrator.isPlaying) {
            narrator.playSentences(station.sentences, Math.max(0, activeSentenceIdx));
          }
        });
      });
    } else {
      updatePlaybackUi();
    }

    root.querySelector('#btn-unlock-play-story')?.addEventListener('click', () => {
      root.querySelector('#step-1')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      startStoryPlayback();
    });

    root.querySelectorAll('[data-sentence-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.sentenceIdx);
        if (videoEl) {
          narrator.stop();
          activeSentenceIdx = idx;
          updatePlaybackUi();

          const seekToSegment = () => {
            const dur =
              Number.isFinite(videoEl.duration) && videoEl.duration > 0 ? videoEl.duration : 0;
            const targetTime = getSentenceTargetTime(idx, dur);
            videoEl._pendingMetadataSeek = null;
            videoEl._programmaticSeek = {
              idx,
              targetTime,
              retried: false,
              expiresAt: Date.now() + 2500
            };
            videoEl.playbackRate = getActiveRate();
            videoEl.currentTime = targetTime;
            if (dur > 0) {
              updateTimelineUi(targetTime, dur, targetTime / dur);
            }
            const playPromise = videoEl.play();
            if (playPromise && typeof playPromise.catch === 'function') {
              playPromise.catch(() => {});
            }
          };

          if (videoEl.readyState >= 1) {
            seekToSegment();
          } else {
            videoEl._pendingMetadataSeek = seekToSegment;
            if (videoEl.networkState === 0 || videoEl.networkState === 3) {
              videoEl.load();
            }
          }
          return;
        }
        narrator.playSentences(station.sentences, idx);
      });
    });

    root.querySelectorAll('[data-speak-word]').forEach((btn) => {
      btn.addEventListener('click', () => {
        narrator.stop();
        if (videoEl && !videoEl.paused) {
          videoEl.pause();
        }
        speakText(btn.dataset.speakWord, 0.8);
      });
    });

    root.querySelector('#btn-toggle-korean-hint')?.addEventListener('click', () => {
      draft.showKoreanHint = !draft.showKoreanHint;
      paint();
    });

    // Quiz answer selection
    root.querySelectorAll('.quiz-option').forEach((btn) => {
      btn.addEventListener('click', () => {
        const qId = btn.dataset.qId;
        const qType = btn.dataset.qType;
        const optIdx = Number(btn.dataset.optIdx);
        if (qType === 'multi') {
          const prev = Array.isArray(draft.selectedAnswers[qId])
            ? draft.selectedAnswers[qId]
            : [];
          draft.selectedAnswers[qId] = prev.includes(optIdx)
            ? prev.filter((i) => i !== optIdx)
            : [...prev, optIdx].sort((a, b) => a - b);
        } else {
          draft.selectedAnswers[qId] = optIdx;
        }
        draft.wrongQuestionIds = draft.wrongQuestionIds.filter((id) => id !== qId);
        draft.quizFeedback = '';
        paint();
      });
    });

    // Quiz submit
    root.querySelector('#btn-submit-quiz')?.addEventListener('click', async () => {
      const unanswered = station.questions.filter((q) => {
        const ans = draft.selectedAnswers[q.id];
        return q.type === 'multi'
          ? !Array.isArray(ans) || ans.length === 0
          : ans === undefined;
      });
      if (unanswered.length > 0) {
        draft.quizFeedback = 'Please choose an answer for both questions first!';
        paint();
        return;
      }

      const wrongIds = station.questions
        .filter((q) => !isQuestionAnswerCorrect(q, draft.selectedAnswers[q.id]))
        .map((q) => q.id);

      if (wrongIds.length === 0) {
        draft.wrongQuestionIds = [];
        draft.quizFeedback = '';
        playSuccessChime();
        if (isDemo) {
          draft.demoPassed = true;
          draft.demoCooldownUntil = 0;
          paint();
        } else {
          await store.recordQuizAttempt(team.id, station.id, true, 0);
        }
        onToast('🎉 Quiz passed! Postcard Studio unlocked!');
        setTimeout(() => {
          root.querySelector('#step-3')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 120);
      } else {
        draft.wrongQuestionIds = wrongIds;
        draft.quizFeedback = '';
        playGentleOops();
        const cooldownMs = 15000;
        if (isDemo) {
          draft.demoMissedQuiz = true;
          draft.demoCooldownUntil = Date.now() + cooldownMs;
          paint();
        } else {
          await store.recordQuizAttempt(team.id, station.id, false, cooldownMs);
        }
      }
    });

    // Postcard Studio controls
    const cameraInput = root.querySelector('#camera-file-input');
    const galleryInput = root.querySelector('#gallery-file-input');
    const webcamModal = root.querySelector('#webcam-capture-modal');
    const webcamVideoEl = root.querySelector('#webcam-preview-video');
    const webcamStatusEl = root.querySelector('#webcam-status-text');
    const snapWebcamBtn = root.querySelector('#btn-snap-webcam');

    const triggerNativeCameraFallback = () => {
      if (cameraInput) {
        cameraInput.value = '';
        cameraInput.click();
      }
    };

    const closeWebcamModal = () => {
      stopWebcamStream();
      if (webcamModal) webcamModal.hidden = true;
    };

    const openWebcamModal = async () => {
      if (
        !webcamModal ||
        !webcamVideoEl ||
        !navigator.mediaDevices ||
        typeof navigator.mediaDevices.getUserMedia !== 'function'
      ) {
        triggerNativeCameraFallback();
        return;
      }

      stopWebcamStream();
      webcamModalOpen = true;
      webcamModal.hidden = false;
      if (snapWebcamBtn) snapWebcamBtn.disabled = true;
      if (webcamStatusEl) webcamStatusEl.textContent = 'Starting camera...';

      webcamKeyHandler = (ev) => {
        if (ev.key === 'Escape' && webcamModalOpen) {
          closeWebcamModal();
        }
      };
      document.addEventListener('keydown', webcamKeyHandler);

      let stream = null;
      try {
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { width: { ideal: 1280 }, height: { ideal: 960 } },
            audio: false
          });
        } catch {
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        }
      } catch {
        closeWebcamModal();
        triggerNativeCameraFallback();
        return;
      }

      if (!webcamModalOpen) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      webcamStream = stream;
      webcamVideoEl.srcObject = stream;

      const markReady = () => {
        if (!webcamModalOpen) return;
        if (snapWebcamBtn) snapWebcamBtn.disabled = false;
        if (webcamStatusEl) {
          webcamStatusEl.textContent = 'Smile together and click Snap Photo!';
        }
      };

      webcamVideoEl.addEventListener('loadeddata', markReady, { once: true });
      try {
        await webcamVideoEl.play();
        if (webcamVideoEl.readyState >= 2) {
          markReady();
        }
      } catch {
        closeWebcamModal();
        triggerNativeCameraFallback();
      }
    };

    const handleFileSelected = async (file) => {
      if (!file) return;
      try {
        onToast('Compressing photo...');
        const dataUrl = await compressImageFile(file);
        draft.photoDataUrl = dataUrl;
        paint();
        onToast('📸 Photo ready!');
      } catch (err) {
        onToast(err.message || 'Could not load that image.');
      }
    };

    root.querySelector('#btn-take-photo')?.addEventListener('click', () => {
      if (isMobileCameraDevice()) {
        triggerNativeCameraFallback();
      } else {
        openWebcamModal();
      }
    });
    root.querySelector('#btn-snap-webcam')?.addEventListener('click', () => {
      if (!webcamVideoEl || webcamVideoEl.readyState < 2) return;
      try {
        const dataUrl = captureVideoFrameDataUrl(webcamVideoEl);
        closeWebcamModal();
        draft.photoDataUrl = dataUrl;
        playSuccessChime();
        paint();
        onToast('📸 Photo captured!');
      } catch (err) {
        closeWebcamModal();
        onToast(err.message || 'Could not capture webcam photo.');
      }
    });
    root.querySelector('#btn-close-webcam')?.addEventListener('click', closeWebcamModal);
    root.querySelector('#btn-cancel-webcam')?.addEventListener('click', closeWebcamModal);
    webcamModal?.addEventListener('click', (ev) => {
      if (ev.target === webcamModal) closeWebcamModal();
    });

    root.querySelector('#btn-choose-gallery')?.addEventListener('click', () => {
      if (galleryInput) {
        galleryInput.value = '';
        galleryInput.click();
      }
    });
    cameraInput?.addEventListener('change', (ev) => {
      handleFileSelected(ev.target.files?.[0]);
    });
    galleryInput?.addEventListener('change', (ev) => {
      handleFileSelected(ev.target.files?.[0]);
    });

    root.querySelector('#btn-sticker-snap')?.addEventListener('click', () => {
      draft.photoDataUrl = createIllustratedSnapshot(station.id, team.id);
      paint();
      onToast('✨ Festive Sticker Snapshot added!');
    });

    const captionInput = root.querySelector('#postcard-caption');
    captionInput?.addEventListener('input', () => {
      draft.caption = captionInput.value;
    });

    root.querySelectorAll('[data-starter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const starter = btn.dataset.starter;
        draft.caption = starter.endsWith('...') ? `${starter.slice(0, -3)} ` : `${starter} `;
        if (captionInput) {
          captionInput.value = draft.caption;
          captionInput.focus();
        }
      });
    });

    root.querySelectorAll('[data-vocab-insert]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const word = btn.dataset.vocabInsert;
        const current = (captionInput ? captionInput.value : draft.caption) || '';
        const spacer = current && !current.endsWith(' ') ? ' ' : '';
        draft.caption = `${current}${spacer}${word}`;
        if (captionInput) {
          captionInput.value = draft.caption;
          captionInput.focus();
        }
      });
    });

    const customHashtagInput = root.querySelector('#custom-hashtag-input');
    customHashtagInput?.addEventListener('input', () => {
      draft.customHashtag = customHashtagInput.value;
      const hasCustom = Boolean(formatHashtag(draft.customHashtag));
      root.querySelectorAll('[data-hashtag]').forEach((b) => {
        b.classList.toggle('is-selected', !hasCustom && b.dataset.hashtag === draft.hashtag);
      });
    });

    root.querySelectorAll('[data-hashtag]').forEach((btn) => {
      btn.addEventListener('click', () => {
        draft.hashtag = btn.dataset.hashtag;
        draft.customHashtag = '';
        if (customHashtagInput) customHashtagInput.value = '';
        root.querySelectorAll('[data-hashtag]').forEach((b) => {
          b.classList.toggle('is-selected', b.dataset.hashtag === draft.hashtag);
        });
      });
    });

    root.querySelector('#btn-publish-postcard')?.addEventListener('click', async () => {
      const cleanCaption = (captionInput ? captionInput.value : draft.caption).trim();
      if (!draft.photoDataUrl) {
        onToast('📷 Take a photo or tap Sticker Snap!');
        return;
      }
      if (cleanCaption.length < 5) {
        onToast('✏️ Write 1 English sentence first!');
        captionInput?.focus();
        return;
      }

      const customTag = formatHashtag(
        customHashtagInput ? customHashtagInput.value : draft.customHashtag
      );
      const finalHashtag = customTag || selectedHashtag || station.hashtags[0];

      draft.caption = cleanCaption;
      draft.justPublished = true;
      playStampFanfare();

      if (!isDemo) {
        await store.publishPostcard({
          teamId: team.id,
          stationId: station.id,
          photoDataUrl: draft.photoDataUrl,
          caption: cleanCaption,
          hashtag: finalHashtag
        });
      }

      if (isDemo) {
        paint();
      }
      onToast(`📮 ${station.country} Postcard Published!`);
      setTimeout(() => {
        root.querySelector('#step-4')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 140);
    });

    root.querySelector('#btn-confirm-captain')?.addEventListener('click', () => {
      playSuccessChime();
      draft.captainHandoffDone = true;
      paint();
    });

    root.querySelector('#btn-go-next-station')?.addEventListener('click', () => {
      if (nextInfo.station) {
        narrator.stop();
        onNavigateStation(nextInfo.station.id);
      }
    });

    root.querySelector('#btn-go-riddle-hub')?.addEventListener('click', () => {
      narrator.stop();
      if (onGoToHub) onGoToHub();
      else onSwitchTeam();
    });

    root.querySelector('#btn-back-home')?.addEventListener('click', () => {
      narrator.stop();
      if (onGoToHub) onGoToHub();
      else onSwitchTeam();
    });

    const vocabWrapEl = root.querySelector('#vocab-pinned-wrap');
    const expandWordBankBtn = root.querySelector('#btn-expand-wordbank');
    const collapseWordBankBtn = root.querySelector('#btn-collapse-wordbank');
    const step2El = root.querySelector('#step-2');
    const step3El = root.querySelector('#step-3');

    const syncWordBankContext = () => {
      if (!vocabWrapEl || !step2El) return;
      const step2Rect = step2El.getBoundingClientRect();
      const step3Rect = step3El ? step3El.getBoundingClientRect() : null;
      const viewingStep2 = step2Rect.top <= window.innerHeight * 0.72 && step2Rect.bottom > 190;
      const scrolledToPostcardOrHandoff = Boolean(
        quizPassed && step3Rect && step3Rect.top <= 250
      );

      // Sticky ONLY while actively viewing Step 2 (Team Quiz)
      const shouldBeSticky = viewingStep2 && !scrolledToPostcardOrHandoff;
      vocabWrapEl.classList.toggle('is-sticky', shouldBeSticky);

      // Collapse into compact toggle pill when scrolled into Step 3/4 after passing quiz
      let shouldCollapse = false;
      if (scrolledToPostcardOrHandoff) {
        shouldCollapse = wordBankManualExpanded !== true;
      } else {
        wordBankManualExpanded = null;
      }

      vocabWrapEl.classList.toggle('is-collapsed', shouldCollapse);
      if (expandWordBankBtn) {
        expandWordBankBtn.setAttribute('aria-expanded', shouldCollapse ? 'false' : 'true');
      }
    };

    expandWordBankBtn?.addEventListener('click', () => {
      wordBankManualExpanded = true;
      syncWordBankContext();
    });

    collapseWordBankBtn?.addEventListener('click', () => {
      wordBankManualExpanded = false;
      syncWordBankContext();
    });

    if (scrollHandler) {
      window.removeEventListener('scroll', scrollHandler);
    }
    scrollHandler = () => {
      if (scrollRafId) return;
      scrollRafId = requestAnimationFrame(() => {
        scrollRafId = null;
        syncWordBankContext();
      });
    };
    window.addEventListener('scroll', scrollHandler, { passive: true });
    syncWordBankContext();

    // Manage 15-second cooldown countdown tick smoothly without clobbering UI
    if (cooldownInterval) {
      clearInterval(cooldownInterval);
      cooldownInterval = null;
    }

    if (remainingCooldownSec > 0 && !quizPassed) {
      cooldownInterval = setInterval(() => {
        const left = Math.max(0, Math.ceil((cooldownUntil - Date.now()) / 1000));
        const secEl = root.querySelector('#cooldown-seconds');
        const inlineEl = root.querySelector('#cooldown-inline');
        const submitBtn = root.querySelector('#btn-submit-quiz');

        if (left <= 0) {
          clearInterval(cooldownInterval);
          cooldownInterval = null;
          paint();
          return;
        }
        if (secEl) secEl.textContent = `${left}s`;
        if (inlineEl) inlineEl.textContent = String(left);
        if (submitBtn) submitBtn.textContent = `⏳ Try Again in ${left}s`;
      }, 400);
    }
  };

  paint();

  // Live LAN Sync: pick up teacher content edits and team progress without restarting playback
  if (!isPreview) store.startPolling(4000);

  const unsubscribe = store.subscribe(() => {
    if (webcamModalOpen) return;
    // Only re-render when something this checkpoint displays actually changed
    if (computeSyncSig() === lastSyncSig) return;
    // Avoid re-rendering while student is actively typing a caption or custom hashtag
    const activeEl = document.activeElement;
    if (
      activeEl &&
      (activeEl.id === 'postcard-caption' || activeEl.id === 'custom-hashtag-input')
    ) {
      return;
    }
    paint();
  });

  return () => {
    stopWebcamStream();
    narrator.stop();
    root.querySelectorAll('audio, video').forEach((m) => m.pause());
    if (!isPreview) store.stopPolling();
    if (cooldownInterval) clearInterval(cooldownInterval);
    if (scrollHandler) window.removeEventListener('scroll', scrollHandler);
    if (scrollRafId) cancelAnimationFrame(scrollRafId);
    unsubscribe();
  };
}
