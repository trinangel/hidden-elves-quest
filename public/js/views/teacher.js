import { playSuccessChime, speakText } from '../audio.js';
import {
  STATIONS,
  STATION_ORDER,
  TEAMS,
  TEAM_LIST,
  cleanMediaUrl,
  getDefaultStationContent,
  sanitizeStationContent
} from '../data.js';
import { renderFlagSvg, renderStationElfSvg } from '../illustrations.js';
import { renderQrSvg } from '../qr.js';
import { store } from '../store.js';

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function formatTimeAgo(ts) {
  if (!ts) return 'Just now';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  return `${Math.floor(diffMin / 60)}h ago`;
}

// Station Content Editor drafts live at module level so unsaved edits survive
// jumping into Preview as Student and back.
const editorDrafts = new Map();
const editorBaselines = new Map();
let editorCountry = 'mexico';
const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E'];

function getEditorDraft(stationId) {
  if (!editorDrafts.has(stationId)) {
    const saved = store.getState().stationContent?.[stationId];
    const content =
      (saved && sanitizeStationContent(stationId, saved)) || getDefaultStationContent(stationId);
    const draft = JSON.parse(JSON.stringify(content));
    draft.videoUrl = draft.videoUrl || '';
    draft.audioUrl = draft.audioUrl || '';
    editorDrafts.set(stationId, draft);
    editorBaselines.set(stationId, JSON.stringify(draft));
  }
  return editorDrafts.get(stationId);
}

function isEditorDirty(stationId) {
  return JSON.stringify(getEditorDraft(stationId)) !== editorBaselines.get(stationId);
}

function setByPath(obj, pathStr, value) {
  const keys = pathStr.split('.');
  let cur = obj;
  for (let i = 0; i < keys.length - 1; i += 1) cur = cur[keys[i]];
  cur[keys[keys.length - 1]] = value;
}

function validateEditorDraft(draft) {
  for (const [label, key] of [
    ['Video', 'videoUrl'],
    ['Audio', 'audioUrl']
  ]) {
    const url = String(draft[key] || '').trim();
    if (!url) continue;
    if (/youtube\.com|youtu\.be|vimeo\.com/i.test(url)) {
      return `${label}: YouTube/Vimeo page links can't play in the student player. Upload an .mp4 file or paste a direct .mp4 link instead.`;
    }
    if (!cleanMediaUrl(url)) {
      return `${label} link must start with http:// or https://, or be an uploaded file.`;
    }
  }
  return '';
}

function mediaPreviewHtml(kind, url) {
  if (!url) {
    return kind === 'video'
      ? '<div class="editor-media-empty">No video — students see the illustrated story scene.</div>'
      : '<div class="editor-media-empty">No audio track — the story is read aloud with text-to-speech.</div>';
  }
  return kind === 'video'
    ? `<video class="editor-media-preview" controls playsinline preload="metadata" src="${escapeHtml(url)}"></video>`
    : `<audio class="editor-audio-preview" controls preload="metadata" src="${escapeHtml(url)}"></audio>`;
}

export function renderTeacherView({
  root,
  initialSubView = 'tracker',
  onChangeSubView,
  onExitTeacher,
  onOpenStationUrl,
  onPreviewStation,
  onToast
}) {
  let subView =
    initialSubView === 'gallery' ? 'gallery' : initialSubView === 'editor' ? 'editor' : 'tracker';
  let uploadStatus = '';
  let editorConfirmReset = false;
  let lastPaintSig = '';
  let filterCountry = 'all';
  let filterTeam = 'all';
  let tvMode = false;
  let modalPostcardId = null;
  let showQrModal = false;
  let confirmResetPending = false;

  store.startPolling(3000);

  const computeEditorSig = () => {
    const s = store.getState();
    return JSON.stringify([s.isGalleryUnlocked, s.stationContent, s.postcards?.length]);
  };

  const buildEditorHtml = () => {
    const sid = STATION_ORDER.includes(editorCountry) ? editorCountry : STATION_ORDER[0];
    const st = STATIONS[sid];
    const draft = getEditorDraft(sid);
    const dirty = isEditorDirty(sid);
    const textInput = (pathKey, value, max = 200) =>
      `<input class="editor-input" type="text" data-ed="${pathKey}" maxlength="${max}" value="${escapeHtml(value ?? '')}">`;

    const countryBar = STATION_ORDER.map(
      (cid) => `
        <button type="button" class="editor-country-btn ${cid === sid ? 'is-active' : ''}" data-editor-country="${cid}">
          ${renderFlagSvg(cid)}
          <span>${escapeHtml(STATIONS[cid].country)}</span>
          ${
            editorDrafts.has(cid) && isEditorDirty(cid)
              ? '<span class="editor-country-dot" title="Unsaved changes"></span>'
              : ''
          }
        </button>`
    ).join('');

    const sentencesHtml = draft.sentences
      .map(
        (sentence, i) => `
        <label class="editor-row">
          <span class="sentence-num">${i + 1}</span>
          ${textInput(`sentences.${i}`, sentence)}
        </label>`
      )
      .join('');

    const vocabHtml = draft.vocab
      .map(
        (item, i) => `
        <div class="editor-vocab-row">
          <span class="editor-vocab-icon">${item.icon}</span>
          <label class="editor-field"><span>Word</span>${textInput(`vocab.${i}.word`, item.word, 40)}</label>
          <label class="editor-field editor-field-wide"><span>Kid-friendly definition (English)</span>${textInput(`vocab.${i}.definition`, item.definition, 120)}</label>
          <label class="editor-field"><span>Korean</span>${textInput(`vocab.${i}.ko`, item.ko, 60)}</label>
        </div>`
      )
      .join('');

    const quizHtml = draft.questions
      .map((q, qIdx) => {
        const isMulti = q.type === 'multi';
        return `
        <div class="editor-question">
          <div class="editor-q-head">
            <span class="editor-q-badge">Question ${qIdx + 1}</span>
            ${isMulti ? '<span class="multi-badge">☑️ Check all that apply</span>' : ''}
          </div>
          ${textInput(`questions.${qIdx}.prompt`, q.prompt)}
          <div class="editor-options">
            ${q.options
              .map((opt, optIdx) => {
                const checked = isMulti
                  ? (q.correctIndices || []).includes(optIdx)
                  : q.answerIndex === optIdx;
                return `
              <div class="editor-option-row">
                <span class="quiz-letter">${OPTION_LETTERS[optIdx]}</span>
                ${textInput(`questions.${qIdx}.options.${optIdx}`, opt, 100)}
                <label class="editor-correct-pick">
                  <input type="${isMulti ? 'checkbox' : 'radio'}" name="correct-${qIdx}" data-ed-correct="${qIdx}:${optIdx}" ${checked ? 'checked' : ''}>
                  <span>Correct</span>
                </label>
              </div>`;
              })
              .join('')}
          </div>
        </div>`;
      })
      .join('');

    return `
      <section class="editor-wrap" id="station-editor-form">
        <div class="editor-country-bar" role="tablist" aria-label="Choose a country station">
          ${countryBar}
        </div>

        <div class="panel-card editor-actionbar">
          <div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap;">
            ${renderFlagSvg(sid)}
            <div>
              <h2 class="editor-title">Editing ${escapeHtml(st.country)}</h2>
              <div class="editor-subtitle">${escapeHtml(st.elfBadge)} • changes sync to all student devices when you save</div>
            </div>
            <span id="editor-dirty-badge" class="editor-dirty-badge" ${dirty ? '' : 'hidden'}>● Unsaved changes</span>
          </div>
          <div class="editor-action-buttons">
            <button type="button" id="btn-editor-preview" class="btn btn-outline btn-sm">👁 Preview as Student</button>
            <button type="button" id="btn-editor-save" class="btn btn-forest btn-sm">Save Station Changes</button>
            ${
              editorConfirmReset
                ? `<span class="editor-reset-confirm">
                     <strong>Reset ${escapeHtml(st.country)} to the built-in content?</strong>
                     <button type="button" id="btn-editor-reset-confirm" class="btn btn-primary btn-sm">Yes, reset</button>
                     <button type="button" id="btn-editor-reset-cancel" class="btn btn-outline btn-sm">Cancel</button>
                   </span>`
                : `<button type="button" id="btn-editor-reset" class="btn btn-outline btn-sm">Reset Country to Default</button>`
            }
          </div>
        </div>

        <div class="editor-grid">
          <div class="panel-card editor-card editor-card-full">
            <h3 class="editor-card-title">🎬 Media (Video &amp; Audio)</h3>
            <p class="editor-help">Paste a direct link or upload a file from this computer. Uploads are stored on the classroom server so tablets load them over the LAN. If you add both, the video plays muted with your audio track.</p>
            <div class="editor-media-grid">
              <div class="editor-media-col">
                <label class="editor-field"><span>Video URL (.mp4)</span>${textInput('videoUrl', draft.videoUrl, 500)}</label>
                <div class="editor-media-actions">
                  <button type="button" class="btn btn-outline btn-sm" data-ed-upload="video">⬆ Upload .mp4</button>
                  <button type="button" class="btn btn-outline btn-sm" data-ed-clear="videoUrl">Remove</button>
                  <input type="file" id="editor-file-video" data-ed-file="video" accept="video/mp4,video/webm,.mp4,.webm" hidden>
                </div>
                <div id="editor-preview-video">${mediaPreviewHtml('video', draft.videoUrl)}</div>
              </div>
              <div class="editor-media-col">
                <label class="editor-field"><span>Audio URL (.mp3 / .wav)</span>${textInput('audioUrl', draft.audioUrl, 500)}</label>
                <div class="editor-media-actions">
                  <button type="button" class="btn btn-outline btn-sm" data-ed-upload="audio">⬆ Upload .mp3 / .wav</button>
                  <button type="button" class="btn btn-outline btn-sm" data-ed-clear="audioUrl">Remove</button>
                  <input type="file" id="editor-file-audio" data-ed-file="audio" accept="audio/mpeg,audio/wav,audio/mp4,.mp3,.wav,.m4a" hidden>
                </div>
                <div id="editor-preview-audio">${mediaPreviewHtml('audio', draft.audioUrl)}</div>
              </div>
            </div>
            ${uploadStatus ? `<div class="editor-upload-status">${escapeHtml(uploadStatus)}</div>` : ''}
          </div>

          <div class="panel-card editor-card">
            <h3 class="editor-card-title">📝 Story Transcript (${draft.sentences.length} sentences)</h3>
            <p class="editor-help">Shown below the video. With no audio track, these are read aloud by text-to-speech.</p>
            ${sentencesHtml}
          </div>

          <div class="panel-card editor-card">
            <h3 class="editor-card-title">📌 Word Bank (${draft.vocab.length} words)</h3>
            ${vocabHtml}
          </div>

          <div class="panel-card editor-card editor-card-full">
            <h3 class="editor-card-title">✅ Team Quiz (${draft.questions.length} questions)</h3>
            <p class="editor-help">Choose the correct answer with the selector beside each choice.</p>
            ${quizHtml}
          </div>

          <div class="panel-card editor-card editor-card-full">
            <h3 class="editor-card-title">📮 Postcard Studio Prompts</h3>
            <label class="editor-field"><span>Pose idea</span>${textInput('propsPrompt', draft.propsPrompt, 140)}</label>
            <div class="editor-two-col">
              <div>
                <div class="editor-sub-label">Sentence starters</div>
                ${draft.sentenceStarters.map((s, i) => `<div class="editor-row">${textInput(`sentenceStarters.${i}`, s, 80)}</div>`).join('')}
              </div>
              <div>
                <div class="editor-sub-label">Suggested hashtags</div>
                ${draft.hashtags.map((h, i) => `<div class="editor-row">${textInput(`hashtags.${i}`, h, 40)}</div>`).join('')}
              </div>
            </div>
          </div>
        </div>
      </section>
    `;
  };

  const wireEditor = () => {
    const form = root.querySelector('#station-editor-form');
    if (!form) return;
    const sid = STATION_ORDER.includes(editorCountry) ? editorCountry : STATION_ORDER[0];
    const draft = getEditorDraft(sid);

    const refreshDirty = () => {
      const badge = root.querySelector('#editor-dirty-badge');
      if (badge) badge.hidden = !isEditorDirty(sid);
    };

    form.addEventListener('input', (ev) => {
      const key = ev.target?.dataset?.ed;
      if (!key) return;
      setByPath(draft, key, ev.target.value);
      refreshDirty();
    });

    form.addEventListener('change', (ev) => {
      const target = ev.target;
      const pick = target?.dataset?.edCorrect;
      if (pick) {
        const [qIdx, optIdx] = pick.split(':').map(Number);
        const q = draft.questions[qIdx];
        if (q.type === 'multi') {
          const set = new Set(q.correctIndices || []);
          if (target.checked) set.add(optIdx);
          else set.delete(optIdx);
          if (set.size === 0) {
            set.add(optIdx);
            target.checked = true;
            onToast('☑️ Pick at least one correct answer.');
          }
          q.correctIndices = [...set].sort((a, b) => a - b);
        } else {
          q.answerIndex = optIdx;
        }
        refreshDirty();
        return;
      }
      const key = target?.dataset?.ed;
      if (key === 'videoUrl' || key === 'audioUrl') {
        const kind = key === 'videoUrl' ? 'video' : 'audio';
        const slot = root.querySelector(`#editor-preview-${kind}`);
        if (slot) slot.innerHTML = mediaPreviewHtml(kind, draft[key].trim());
      }
    });

    root.querySelectorAll('[data-editor-country]').forEach((btn) => {
      btn.addEventListener('click', () => {
        editorCountry = btn.dataset.editorCountry;
        editorConfirmReset = false;
        uploadStatus = '';
        paint();
      });
    });

    root.querySelectorAll('[data-ed-upload]').forEach((btn) => {
      btn.addEventListener('click', () => {
        root.querySelector(`#editor-file-${btn.dataset.edUpload}`)?.click();
      });
    });

    root.querySelectorAll('[data-ed-clear]').forEach((btn) => {
      btn.addEventListener('click', () => {
        draft[btn.dataset.edClear] = '';
        paint();
      });
    });

    root.querySelectorAll('input[data-ed-file]').forEach((input) => {
      input.addEventListener('change', async () => {
        const file = input.files?.[0];
        if (!file) return;
        const kind = input.dataset.edFile;
        uploadStatus = `⏳ Uploading ${file.name} (${(file.size / 1048576).toFixed(1)} MB)…`;
        paint();
        try {
          const res = await fetch(`/api/upload?name=${encodeURIComponent(file.name)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/octet-stream' },
            body: file
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(data.error || 'Upload failed');
          draft[`${kind}Url`] = data.url;
          uploadStatus = `✓ Uploaded ${file.name}. Remember to press Save Station Changes.`;
        } catch (err) {
          uploadStatus = `⚠️ ${err.message || 'Upload failed'} (uploads need the classroom server running).`;
        }
        paint();
      });
    });

    root.querySelector('#btn-editor-save')?.addEventListener('click', async () => {
      const problem = validateEditorDraft(draft);
      if (problem) {
        onToast(`⚠️ ${problem}`);
        return;
      }
      await store.saveStationContent(sid, draft);
      editorDrafts.delete(sid);
      editorBaselines.delete(sid);
      editorConfirmReset = false;
      uploadStatus = '';
      onToast('✓ Saved & Synced to Students');
      paint();
    });

    root.querySelector('#btn-editor-preview')?.addEventListener('click', () => {
      const problem = validateEditorDraft(draft);
      if (problem) {
        onToast(`⚠️ ${problem}`);
        return;
      }
      store.setStationPreview(sid, sanitizeStationContent(sid, draft));
      onPreviewStation?.(sid);
    });

    root.querySelector('#btn-editor-reset')?.addEventListener('click', () => {
      editorConfirmReset = true;
      paint();
    });
    root.querySelector('#btn-editor-reset-cancel')?.addEventListener('click', () => {
      editorConfirmReset = false;
      paint();
    });
    root.querySelector('#btn-editor-reset-confirm')?.addEventListener('click', async () => {
      await store.resetStationContent(sid);
      editorDrafts.delete(sid);
      editorBaselines.delete(sid);
      editorConfirmReset = false;
      uploadStatus = '';
      onToast(`↺ ${STATIONS[sid].country} reset to default content`);
      paint();
    });
  };

  const getFilteredPostcards = (postcards) =>
    postcards.filter((p) => {
      if (filterCountry !== 'all' && p.stationId !== filterCountry) return false;
      if (filterTeam !== 'all' && p.teamId !== filterTeam) return false;
      return true;
    });

  const paint = () => {
    lastPaintSig = computeEditorSig();
    const state = store.getState();
    const postcards = state.postcards || [];
    const isGalleryUnlocked = Boolean(state.isGalleryUnlocked);

    const galleryLockToggleHtml = (locationId) => `
      <div
        class="gallery-lock-pill ${isGalleryUnlocked ? 'is-unlocked' : 'is-locked'}"
        title="${
          isGalleryUnlocked
            ? 'Student Gallery: Unlocked (Period 4)'
            : 'Student Gallery: Locked (Period 3)'
        }"
      >
        <span class="gallery-lock-status">
          ${isGalleryUnlocked ? '🔓 Gallery: Open' : '🔒 Gallery: Locked'}
        </span>
        <button
          type="button"
          id="${locationId}"
          class="gallery-lock-btn"
          data-toggle-gallery-lock
        >
          ${isGalleryUnlocked ? 'Lock Gallery' : 'Unlock for Period 4'}
        </button>
      </div>
    `;

    // Compute KPIs across the 4 real stations (16 team-station cells)
    let completedCells = 0;
    let activeTeams = 0;
    let strugglingCells = 0;

    for (const team of TEAM_LIST) {
      let teamHasActivity = false;
      for (const sid of STATION_ORDER) {
        const entry = state.progress?.[team.id]?.[sid];
        if (!entry) continue;
        if (entry.status !== 'not_started') teamHasActivity = true;
        if (entry.status === 'completed') completedCells += 1;
        if ((entry.attempts || 0) >= 2) {
          strugglingCells += 1;
        }
      }
      if (teamHasActivity) activeTeams += 1;
    }

    const matrixRowsHtml = TEAM_LIST.map((team) => {
      const cellsHtml = STATION_ORDER.map((sid) => {
        const entry = state.progress?.[team.id]?.[sid] || {
          status: 'not_started',
          attempts: 0
        };
        const routeOrder = team.route.indexOf(sid) + 1;
        const attempts = entry.attempts || 0;
        const needsHelp = attempts >= 2;
        const statusLabel =
          entry.status === 'completed'
            ? '✅ Done'
            : entry.status === 'in_progress'
              ? '⏳ Active'
              : '— Ready';

        const matchingPostcard = postcards.find(
          (p) => p.teamId === team.id && p.stationId === sid
        );

        const triesText = `${attempts} ${attempts === 1 ? 'try' : 'tries'}${needsHelp ? ' ⚠️' : ''}`;
        const helpBadge = needsHelp ? '<span class="cell-help-badge" title="2+ quiz tries">⚠️</span>' : '';

        return `
          <td class="matrix-country-td">
            <div
              class="matrix-cell status-${entry.status} ${needsHelp ? 'needs-help' : ''}"
              ${matchingPostcard ? `data-open-postcard="${matchingPostcard.id}" style="cursor:pointer;"` : ''}
            >
              ${helpBadge}
              <div class="cell-stop-line">Stop #${routeOrder}</div>
              <div class="cell-status-label">${statusLabel}</div>
              <div class="cell-tries-line">${triesText}</div>
            </div>
          </td>
        `;
      }).join('');

      return `
        <tr>
          <th class="matrix-team-row-th">
            <span class="team-pill" style="background:${team.color}; font-size:0.84rem; padding:5px 11px;">
              ${team.emoji} ${escapeHtml(team.name)}
            </span>
          </th>
          ${cellsHtml}
        </tr>
      `;
    }).join('');

    const tickerHtml =
      postcards.length === 0
        ? `<p style="color:var(--ink-500); font-weight:700; text-align:center; padding:24px 8px;">
            No postcards yet. Teams can publish from Step 3, or click <strong>Load Sample Classroom Data</strong> below to preview!
          </p>`
        : postcards
            .map((p) => {
              const team = TEAMS[p.teamId] || TEAMS.red;
              const station = STATIONS[p.stationId] || STATIONS.demo;
              return `
                <button type="button" class="ticker-item" data-open-postcard="${p.id}">
                  <img class="ticker-thumb" src="${p.photoDataUrl}" alt="${escapeHtml(team.name)}">
                  <div style="min-width:0; flex:1;">
                    <div style="display:flex; align-items:center; justify-content:space-between; gap:6px;">
                      <strong style="color:${team.color}; font-size:0.88rem;">
                        ${team.emoji} ${escapeHtml(team.name)} • ${escapeHtml(station.country)}
                      </strong>
                      <span style="font-size:0.76rem; color:var(--ink-500); font-weight:700;">
                        ${formatTimeAgo(p.timestamp)}
                      </span>
                    </div>
                    <div style="font-size:0.88rem; font-weight:700; color:var(--ink-900); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                      ${escapeHtml(p.caption)}
                    </div>
                  </div>
                </button>
              `;
            })
            .join('');

    const filteredPostcards = getFilteredPostcards(postcards);
    const hasDemoPostcard = postcards.some((p) => p.stationId === 'demo');
    const countryFilterList = hasDemoPostcard
      ? ['all', ...STATION_ORDER, 'demo']
      : ['all', ...STATION_ORDER];

    const galleryCardsHtml =
      filteredPostcards.length === 0
        ? `<div class="panel-card" style="grid-column:1 / -1; text-align:center; padding:36px 20px;">
            <p style="margin:0; font-size:1.05rem; font-weight:800; color:var(--ink-500);">
              No postcards match this filter yet.
            </p>
          </div>`
        : filteredPostcards
            .map((p) => {
              const team = TEAMS[p.teamId] || TEAMS.red;
              const station = STATIONS[p.stationId] || STATIONS.demo;
              const r = p.reactions || {};
              const hasReactions = (r.greatEnglish || 0) + (r.funPhoto || 0) + (r.coolFact || 0) > 0;
              return `
                <button type="button" class="postcard-card" data-open-postcard="${p.id}">
                  <div class="postcard-photo-wrap">
                    <img src="${p.photoDataUrl}" alt="${escapeHtml(team.name)} in ${escapeHtml(station.country)}">
                    <span class="postcard-country-tag">
                      ${renderFlagSvg(station.id)}
                      ${escapeHtml(station.country)}
                    </span>
                  </div>
                  <div class="postcard-body">
                    <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
                      <span class="team-pill" style="background:${team.color}; font-size:0.78rem; padding:3px 10px;">
                        ${team.emoji} ${escapeHtml(team.name)}
                      </span>
                      <span style="font-size:0.78rem; font-weight:800; color:var(--cranberry-600);">
                        ${escapeHtml(p.hashtag)}
                      </span>
                    </div>
                    <p class="postcard-caption">“${escapeHtml(p.caption)}”</p>
                    ${
                      hasReactions
                        ? `<div class="card-reaction-summary">
                            ${r.greatEnglish ? `<span>⭐ ${r.greatEnglish}</span>` : ''}
                            ${r.funPhoto ? `<span>📸 ${r.funPhoto}</span>` : ''}
                            ${r.coolFact ? `<span>🎄 ${r.coolFact}</span>` : ''}
                          </div>`
                        : ''
                    }
                    <div class="postcard-footer">
                      <span>Tap to present on TV 📺</span>
                      <span>${formatTimeAgo(p.timestamp)}</span>
                    </div>
                  </div>
                </button>
              `;
            })
            .join('');

    const activeModalPostcard = modalPostcardId
      ? filteredPostcards.find((p) => p.id === modalPostcardId) ||
        postcards.find((p) => p.id === modalPostcardId)
      : null;

    const modalIndex = activeModalPostcard
      ? filteredPostcards.findIndex((p) => p.id === activeModalPostcard.id)
      : -1;

    const totalTeams = TEAM_LIST.length;
    const totalCells = TEAM_LIST.length * STATION_ORDER.length;
    const activeTeamsPct = Math.round((activeTeams / totalTeams) * 100);
    const completedCellsPct = Math.round((completedCells / totalCells) * 100);

    root.innerHTML = `
      <header class="teacher-topbar">
        <div class="teacher-topbar-inner">
          <div class="teacher-primary-nav">
            <strong class="font-heading teacher-brand-title">🎄 Teacher Control Center</strong>
            <div class="mode-tabs" role="tablist">
              <button type="button" class="mode-tab ${subView === 'tracker' ? 'is-active' : ''}" data-subview="tracker">
                📊 Live Hunt Tracker
              </button>
              <button type="button" class="mode-tab ${subView === 'gallery' ? 'is-active' : ''}" data-subview="gallery">
                🖼️ Postcard Gallery (${postcards.length})
              </button>
              <button type="button" class="mode-tab ${subView === 'editor' ? 'is-active' : ''}" data-subview="editor">
                ✏️ Station Content Editor
              </button>
            </div>
          </div>

          <div class="teacher-utility-group">
            ${galleryLockToggleHtml('btn-toggle-gallery-header')}
            <button type="button" id="btn-open-qr-links" class="btn-topbar-util">
              🔗 Station QR URLs
            </button>
            <button type="button" id="btn-exit-teacher" class="btn-topbar-util">
              ← Student Home
            </button>
          </div>
        </div>
      </header>

      <main class="container container-wide">
        ${
          subView === 'tracker'
            ? `
          <section class="kpi-grid">
            <div class="kpi-card kpi-accent-blue">
              <div>
                <div class="kpi-card-top">
                  <div class="kpi-value">${activeTeams} / ${totalTeams}</div>
                  <span class="kpi-icon-badge kpi-icon-teams" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                  </span>
                </div>
                <div class="kpi-label">Teams Active</div>
              </div>
              <div class="kpi-progress-track" role="progressbar" aria-label="Teams Active" aria-valuenow="${activeTeams}" aria-valuemin="0" aria-valuemax="${totalTeams}">
                <div class="kpi-progress-fill kpi-progress-blue" style="width:${activeTeamsPct}%;"></div>
              </div>
            </div>
            <div class="kpi-card kpi-accent-green">
              <div>
                <div class="kpi-card-top">
                  <div class="kpi-value">${completedCells} / ${totalCells}</div>
                  <span class="kpi-icon-badge kpi-icon-check" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                  </span>
                </div>
                <div class="kpi-label">Stations Completed</div>
              </div>
              <div class="kpi-progress-track" role="progressbar" aria-label="Stations Completed" aria-valuenow="${completedCells}" aria-valuemin="0" aria-valuemax="${totalCells}">
                <div class="kpi-progress-fill kpi-progress-green" style="width:${completedCellsPct}%;"></div>
              </div>
            </div>
            <div class="kpi-card kpi-accent-gold">
              <div>
                <div class="kpi-card-top">
                  <div class="kpi-value">${postcards.length}</div>
                  <span class="kpi-icon-badge kpi-icon-mail" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
                  </span>
                </div>
                <div class="kpi-label">Postcards Published</div>
              </div>
            </div>
            <div class="kpi-card kpi-accent-coral ${strugglingCells >= 1 ? 'is-alert' : ''}">
              <div>
                <div class="kpi-card-top">
                  <div class="kpi-value" style="color:${strugglingCells >= 1 ? '#BE123C' : 'var(--forest-800)'};">
                    ${strugglingCells}
                  </div>
                  <span class="kpi-icon-badge ${strugglingCells >= 1 ? 'kpi-icon-alert' : 'kpi-icon-neutral'}" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>
                  </span>
                </div>
                <div class="kpi-label">Groups w/ ≥2 Quiz Tries</div>
              </div>
            </div>
          </section>

          <section class="tracker-layout">
            <div class="panel-card">
              <div class="matrix-header-row">
                <h2 style="margin:0; color:var(--forest-900); font-size:1.2rem;">4×${STATION_ORDER.length} Live Hunt Matrix</h2>
                <span class="matrix-warning-pill">
                  ⚠️ Red outline flags ≥2 quiz tries
                </span>
              </div>

              <div class="matrix-scroll">
                <table class="matrix-table">
                  <thead>
                    <tr>
                      <th class="matrix-team-th">Team</th>
                      ${STATION_ORDER.map(
                        (sid) => `
                          <th class="matrix-country-th">
                            <span class="matrix-th-inner">
                              ${renderFlagSvg(sid)}
                              <span>${escapeHtml(STATIONS[sid].country)}</span>
                            </span>
                          </th>
                        `
                      ).join('')}
                    </tr>
                  </thead>
                  <tbody>
                    ${matrixRowsHtml}
                  </tbody>
                </table>
              </div>

              <div style="margin-top:16px; display:flex; gap:10px; flex-wrap:wrap; align-items:center;">
                <button type="button" id="btn-load-sample" class="btn btn-forest btn-sm">
                  ✨ Load Sample Classroom Data
                </button>
                ${
                  confirmResetPending
                    ? `
                  <button type="button" id="btn-confirm-reset" class="btn btn-primary btn-sm">
                    ⚠️ Confirm Reset All Data
                  </button>
                  <button type="button" id="btn-cancel-reset" class="btn btn-outline btn-sm">
                    Cancel
                  </button>
                `
                    : `
                  <button type="button" id="btn-reset-data" class="btn btn-outline btn-sm">
                    🗑️ Reset Demo Data
                  </button>
                `
                }
                <span style="font-size:0.82rem; color:var(--ink-500); font-weight:700; margin-left:auto;">
                  ${store.serverAvailable ? '🟢 Live LAN Sync Active' : '🟡 Local Tablet Storage Mode'}
                </span>
              </div>
            </div>

            <div class="panel-card">
              <h2 style="margin:0 0 10px; color:var(--forest-900); font-size:1.2rem;">
                📮 Live Postcard Ticker
              </h2>
              <div class="ticker-list">
                ${tickerHtml}
              </div>
            </div>
          </section>

          <section class="panel-card" id="clue-editor-form" style="margin-top:18px;">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap; margin-bottom:12px;">
              <div>
                <h2 style="margin:0; color:var(--forest-900); font-size:1.2rem;">
                  ✏️ Edit Hiding-Spot Clues
                </h2>
                <p style="margin:2px 0 0; font-size:0.86rem; color:var(--ink-700);">
                  Customize the ${STATION_ORDER.length} hallway clues to fit your school building (avoid country names so students scan the QR to find out!).
                </p>
              </div>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button type="button" id="btn-save-clues" class="btn btn-forest btn-sm">
                  💾 Save Clues
                </button>
                <button type="button" id="btn-reset-clues" class="btn btn-outline btn-sm">
                  ↺ Reset Default Clues
                </button>
              </div>
            </div>

            <div class="clue-editor-grid">
              ${STATION_ORDER.map((sid) => {
                const st = STATIONS[sid];
                return `
                  <label class="clue-editor-item" for="clue-input-${sid}">
                    <span style="display:flex; align-items:center; gap:8px; font-weight:900; color:var(--forest-900); margin-bottom:6px;">
                      ${renderFlagSvg(sid)}
                      <span>${escapeHtml(st.country)} (${escapeHtml(st.elfName)})</span>
                    </span>
                    <input
                      id="clue-input-${sid}"
                      class="clue-editor-input"
                      data-clue-input="${sid}"
                      type="text"
                      maxlength="120"
                      value="${escapeHtml(store.getStationClue(sid))}"
                    >
                  </label>
                `;
              }).join('')}
            </div>
          </section>
        `
            : subView === 'editor'
              ? buildEditorHtml()
              : `
          <section class="filter-bar">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap;">
              <div>
                <h2 style="margin:0; color:var(--forest-900); font-size:1.3rem;">
                  🌍 Period 4 Postcard Gallery Mixer
                </h2>
                <p style="margin:2px 0 0; font-size:0.9rem; color:var(--ink-700);">
                  Tap any postcard to open a large classroom TV view for student presentations!
                </p>
              </div>
              <button type="button" id="btn-toggle-tv" class="btn ${tvMode ? 'btn-gold' : 'btn-outline'} btn-sm">
                ${tvMode ? '📺 TV Large Cards: ON' : '📺 TV Large Cards: OFF'}
              </button>
            </div>

            <div class="filter-row">
              <span class="filter-label">Country:</span>
              ${countryFilterList
                .map(
                  (cid) => `
                    <button
                      type="button"
                      class="chip-btn ${filterCountry === cid ? 'is-selected' : ''}"
                      data-filter-country="${cid}"
                    >
                      ${cid === 'all' ? 'All Countries' : escapeHtml(STATIONS[cid].country)}
                    </button>
                  `
                )
                .join('')}
            </div>

            <div class="filter-row">
              <span class="filter-label">Team:</span>
              <button
                type="button"
                class="chip-btn ${filterTeam === 'all' ? 'is-selected' : ''}"
                data-filter-team="all"
              >
                All Teams
              </button>
              ${TEAM_LIST.map(
                (t) => `
                  <button
                    type="button"
                    class="chip-btn ${filterTeam === t.id ? 'is-selected' : ''}"
                    data-filter-team="${t.id}"
                  >
                    ${t.emoji} ${escapeHtml(t.name)}
                  </button>
                `
              ).join('')}
            </div>
          </section>

          <section class="gallery-grid ${tvMode ? 'tv-mode' : ''}">
            ${galleryCardsHtml}
          </section>
        `
        }
      </main>

      ${
        activeModalPostcard
          ? (() => {
              const modalTeam = TEAMS[activeModalPostcard.teamId] || TEAMS.red;
              const modalStation = STATIONS[activeModalPostcard.stationId] || STATIONS.demo;
              return `
                <div class="modal-backdrop" id="postcard-modal-backdrop">
                  <div class="modal-card modal-card-xl" role="dialog" aria-modal="true">
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:14px;">
                      <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                        <span class="team-pill" style="background:${modalTeam.color};">
                          ${modalTeam.emoji} ${escapeHtml(modalTeam.name)}
                        </span>
                        <span style="display:inline-flex; align-items:center; gap:8px; font-weight:900; color:var(--forest-900); font-size:1.1rem;">
                          ${renderFlagSvg(modalStation.id)}
                          ${escapeHtml(modalStation.country)} — ${escapeHtml(modalStation.title)}
                        </span>
                      </div>
                      <button type="button" id="btn-close-postcard-modal" class="btn btn-outline btn-sm">
                        ✕ Close
                      </button>
                    </div>

                    <div class="presentation-grid">
                      <img class="presentation-photo" src="${activeModalPostcard.photoDataUrl}" alt="${escapeHtml(modalTeam.name)} postcard">
                      <div>
                        <div style="font-size:0.9rem; font-weight:900; color:var(--cranberry-600);">
                          ${escapeHtml(activeModalPostcard.hashtag)}
                        </div>
                        <p class="presentation-caption">
                          “${escapeHtml(activeModalPostcard.caption)}”
                        </p>

                        <div style="display:flex; gap:10px; flex-wrap:wrap; margin-top:12px;">
                          <button type="button" id="btn-read-modal-caption" class="btn btn-gold">
                            🔊 Listen First
                          </button>
                          ${
                            filteredPostcards.length > 1
                              ? `
                            <button type="button" id="btn-prev-postcard" class="btn btn-outline">
                              ← Prev
                            </button>
                            <button type="button" id="btn-next-postcard" class="btn btn-outline">
                              Next →
                            </button>
                          `
                              : ''
                          }
                        </div>

                        <div style="margin-top:16px;">
                          <div style="font-size:0.84rem; font-weight:900; color:var(--ink-500); margin-bottom:8px;">
                            Peer Reaction Stamps:
                          </div>
                          <div class="reaction-bar">
                            <button type="button" class="reaction-btn" data-react-key="greatEnglish">
                              ⭐ Great English! <span>(${activeModalPostcard.reactions?.greatEnglish || 0})</span>
                            </button>
                            <button type="button" class="reaction-btn" data-react-key="funPhoto">
                              📸 Fun Photo! <span>(${activeModalPostcard.reactions?.funPhoto || 0})</span>
                            </button>
                            <button type="button" class="reaction-btn" data-react-key="coolFact">
                              🎄 Cool Fact! <span>(${activeModalPostcard.reactions?.coolFact || 0})</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              `;
            })()
          : ''
      }

      ${
        showQrModal
          ? `
        <div class="modal-backdrop" id="qr-modal-backdrop">
          <div class="modal-card modal-card-xl" role="dialog" aria-modal="true">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:12px;">
              <h2 style="margin:0; color:var(--forest-900);">🔗 Printable Elf QR Posters &amp; Routes</h2>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button type="button" id="btn-print-qr-cards" class="btn btn-primary btn-sm">
                  🖨️ Print Elf QR Cards
                </button>
                <button type="button" id="btn-close-qr-modal" class="btn btn-outline btn-sm">✕ Close</button>
              </div>
            </div>
            <p style="margin:0 0 14px; color:var(--ink-700); font-weight:700;">
              Print and tape these Elf QR cards at each hallway station! Scanning a card jumps teams directly into that country after choosing their Elf Team.
            </p>
            <div class="qr-poster-grid">
              ${STATION_ORDER
                .map((sid) => {
                  const st = STATIONS[sid];
                  const fullUrl = `${window.location.origin}/?station=${sid}`;
                  return `
                    <article class="qr-poster-card" style="border-color:${st.elfAccent || 'var(--gold-500)'};">
                      <div class="qr-poster-head">
                        <div style="display:flex; align-items:center; gap:10px;">
                          ${renderFlagSvg(sid)}
                          <div>
                            <div style="font-size:1.05rem; font-weight:900; color:var(--forest-900);">
                              ${escapeHtml(st.country)} — ${escapeHtml(st.title)}
                            </div>
                            <div style="font-size:0.8rem; font-weight:800; color:var(--ink-500);">
                              ${st.isDemo ? 'Classroom Practice Demo' : `📍 ${escapeHtml(st.hallwayLocation)}`}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div class="qr-poster-body">
                        <div class="qr-elf-box">
                          ${renderStationElfSvg(sid, 76)}
                          <div style="font-weight:900; color:${st.elfAccent || 'var(--forest-800)'}; font-size:0.95rem; margin-top:4px;">
                            ${escapeHtml(st.elfBadge)}
                          </div>
                          <div style="font-size:0.8rem; color:var(--ink-700); font-weight:700;">
                            “${escapeHtml(st.elfTagline)}”
                          </div>
                        </div>
                        <div class="qr-code-frame">
                          ${renderQrSvg(fullUrl, { size: 156, label: `${st.country} Station QR Code` })}
                        </div>
                      </div>

                      <div class="qr-poster-foot">
                        <code class="qr-url-text">${escapeHtml(fullUrl)}</code>
                        <div style="display:flex; gap:6px;">
                          <button type="button" class="btn btn-outline btn-sm" data-copy-url="${escapeHtml(fullUrl)}">📋 Copy</button>
                          <button type="button" class="btn btn-forest btn-sm" data-launch-station="${sid}">Open →</button>
                        </div>
                      </div>
                    </article>
                  `;
                })
                .join('')}
            </div>

            <h3 style="margin:18px 0 8px; color:var(--forest-900);">Collision-Free Hallway Routes</h3>
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:8px;">
              ${TEAM_LIST.map(
                (t) => `
                  <div style="background:${t.softBg}; border:1.5px solid ${t.border}; border-radius:12px; padding:10px;">
                    <strong style="color:${t.color};">${t.emoji} ${escapeHtml(t.name)}</strong>
                    <div style="font-size:0.86rem; font-weight:700; margin-top:4px;">
                      ${t.route.map((sid, idx) => `${idx + 1}. ${STATIONS[sid].country}`).join(' → ')}
                    </div>
                  </div>
                `
              ).join('')}
            </div>
          </div>
        </div>
      `
          : ''
      }
    `;

    // Wire events
    root.querySelectorAll('[data-subview]').forEach((btn) => {
      btn.addEventListener('click', () => {
        subView = btn.dataset.subview;
        onChangeSubView?.(subView);
        paint();
      });
    });

    root.querySelector('#btn-exit-teacher')?.addEventListener('click', () => {
      onExitTeacher();
    });

    wireEditor();

    root.querySelectorAll('[data-toggle-gallery-lock]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const nextUnlocked = !Boolean(store.getState().isGalleryUnlocked);
        await store.setGalleryUnlocked(nextUnlocked);
        onToast(
          nextUnlocked
            ? '🔓 Student Postcard Gallery unlocked for Period 4!'
            : '🔒 Student Postcard Gallery locked for Period 3.'
        );
      });
    });

    root.querySelector('#btn-open-qr-links')?.addEventListener('click', () => {
      showQrModal = true;
      paint();
    });
    root.querySelector('#btn-close-qr-modal')?.addEventListener('click', () => {
      showQrModal = false;
      paint();
    });
    root.querySelector('#btn-print-qr-cards')?.addEventListener('click', () => {
      let sheet = document.getElementById('qr-print-sheet');
      if (!sheet) {
        sheet = document.createElement('section');
        sheet.id = 'qr-print-sheet';
        sheet.className = 'qr-print-sheet';
        document.body.appendChild(sheet);
      }

      sheet.innerHTML = `
        <h1 style="margin:0 0 12px; font-size:1.35rem; color:#102D20; text-align:center;">
          🎄 Christmas Around the World: Hidden Elves Quest — Station QR Posters
        </h1>
        <div class="qr-print-grid">
          ${STATION_ORDER.map((sid) => {
            const st = STATIONS[sid];
            const fullUrl = `${window.location.origin}/?station=${sid}`;
            return `
              <article class="qr-print-card" style="border-color:${st.elfAccent || '#163D2B'};">
                <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
                  <div style="display:flex; align-items:center; gap:10px;">
                    ${renderFlagSvg(sid)}
                    <div>
                      <div style="font-size:1.25rem; font-weight:900; color:#102D20;">${escapeHtml(st.country)}</div>
                      <div style="font-size:0.9rem; font-weight:800; color:#3E4F44;">${escapeHtml(st.title)}</div>
                    </div>
                  </div>
                  ${renderStationElfSvg(sid, 68)}
                </div>
                <div style="margin:10px 0; text-align:center;">
                  ${renderQrSvg(fullUrl, { size: 205, label: `${st.country} Station QR` })}
                </div>
                <div style="text-align:center;">
                  <div style="font-weight:900; font-size:1rem; color:${st.elfAccent || '#163D2B'};">
                    ${escapeHtml(st.elfBadge)}
                  </div>
                  <div style="font-size:0.84rem; font-weight:700; color:#3E4F44; margin-top:2px;">
                    📷 Scan with your team tablet! (${escapeHtml(st.hallwayLocation)})
                  </div>
                </div>
              </article>
            `;
          }).join('')}
        </div>
      `;

      const cleanupSheet = () => {
        sheet?.remove();
        window.removeEventListener('afterprint', cleanupSheet);
      };
      window.addEventListener('afterprint', cleanupSheet);
      window.print();
    });
    root.querySelector('#qr-modal-backdrop')?.addEventListener('click', (ev) => {
      if (ev.target.id === 'qr-modal-backdrop') {
        showQrModal = false;
        paint();
      }
    });

    root.querySelectorAll('[data-copy-url]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(btn.dataset.copyUrl);
          onToast('📋 Station URL copied!');
        } catch {
          onToast(btn.dataset.copyUrl);
        }
      });
    });

    root.querySelectorAll('[data-launch-station]').forEach((btn) => {
      btn.addEventListener('click', () => {
        showQrModal = false;
        onOpenStationUrl(btn.dataset.launchStation);
      });
    });

    root.querySelector('#btn-load-sample')?.addEventListener('click', async () => {
      await store.loadSampleData();
      onToast('✨ Sample classroom data loaded!');
    });

    root.querySelector('#btn-reset-data')?.addEventListener('click', () => {
      confirmResetPending = true;
      paint();
    });

    root.querySelector('#btn-cancel-reset')?.addEventListener('click', () => {
      confirmResetPending = false;
      paint();
    });

    root.querySelector('#btn-confirm-reset')?.addEventListener('click', async () => {
      confirmResetPending = false;
      await store.resetData();
      onToast('🗑️ All quest data reset!');
    });

    root.querySelector('#btn-toggle-tv')?.addEventListener('click', () => {
      tvMode = !tvMode;
      paint();
    });

    root.querySelectorAll('[data-filter-country]').forEach((btn) => {
      btn.addEventListener('click', () => {
        filterCountry = btn.dataset.filterCountry;
        paint();
      });
    });

    root.querySelectorAll('[data-filter-team]').forEach((btn) => {
      btn.addEventListener('click', () => {
        filterTeam = btn.dataset.filterTeam;
        paint();
      });
    });

    root.querySelectorAll('[data-open-postcard]').forEach((el) => {
      el.addEventListener('click', () => {
        modalPostcardId = el.dataset.openPostcard;
        paint();
      });
    });

    root.querySelector('#btn-close-postcard-modal')?.addEventListener('click', () => {
      modalPostcardId = null;
      paint();
    });

    root.querySelector('#postcard-modal-backdrop')?.addEventListener('click', (ev) => {
      if (ev.target.id === 'postcard-modal-backdrop') {
        modalPostcardId = null;
        paint();
      }
    });

    root.querySelector('#btn-read-modal-caption')?.addEventListener('click', () => {
      if (activeModalPostcard) {
        speakText(activeModalPostcard.caption, 0.84);
      }
    });

    root.querySelectorAll('[data-react-key]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!activeModalPostcard) return;
        playSuccessChime();
        await store.addPostcardReaction(activeModalPostcard.id, btn.dataset.reactKey);
      });
    });

    root.querySelector('#btn-save-clues')?.addEventListener('click', async () => {
      const nextClues = {};
      root.querySelectorAll('[data-clue-input]').forEach((input) => {
        const sid = input.dataset.clueInput;
        const val = input.value.trim();
        if (val) nextClues[sid] = val;
      });
      await store.saveCustomClues(nextClues);
      onToast('💾 Hiding-spot clues saved!');
    });

    root.querySelector('#btn-reset-clues')?.addEventListener('click', async () => {
      await store.saveCustomClues({});
      onToast('↺ Default clues restored!');
    });

    root.querySelector('#btn-prev-postcard')?.addEventListener('click', () => {
      if (filteredPostcards.length > 1 && modalIndex >= 0) {
        const prevIdx = (modalIndex - 1 + filteredPostcards.length) % filteredPostcards.length;
        modalPostcardId = filteredPostcards[prevIdx].id;
        paint();
      }
    });

    root.querySelector('#btn-next-postcard')?.addEventListener('click', () => {
      if (filteredPostcards.length > 1 && modalIndex >= 0) {
        const nextIdx = (modalIndex + 1) % filteredPostcards.length;
        modalPostcardId = filteredPostcards[nextIdx].id;
        paint();
      }
    });
  };

  const handleKeyDown = (ev) => {
    if (ev.key === 'Escape') {
      if (modalPostcardId || showQrModal) {
        modalPostcardId = null;
        showQrModal = false;
        paint();
      }
    } else if (modalPostcardId && (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft')) {
      const list = getFilteredPostcards(store.getState().postcards || []);
      const idx = list.findIndex((p) => p.id === modalPostcardId);
      if (list.length > 1 && idx >= 0) {
        const nextIdx =
          ev.key === 'ArrowRight'
            ? (idx + 1) % list.length
            : (idx - 1 + list.length) % list.length;
        modalPostcardId = list[nextIdx].id;
        paint();
      }
    }
  };

  document.addEventListener('keydown', handleKeyDown);
  paint();

  const unsubscribe = store.subscribe(() => {
    const activeEl = document.activeElement;
    if (activeEl && activeEl.closest('#clue-editor-form, #station-editor-form')) return;
    if (subView === 'editor') {
      // Live LAN polling re-notifies constantly: only redraw if something visible changed,
      // and never while a media preview is playing.
      if (computeEditorSig() === lastPaintSig) return;
      if (Array.from(root.querySelectorAll('video, audio')).some((m) => !m.paused)) return;
    }
    paint();
  });

  return () => {
    store.stopPolling();
    document.removeEventListener('keydown', handleKeyDown);
    unsubscribe();
  };
}
