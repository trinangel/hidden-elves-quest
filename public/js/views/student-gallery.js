import { STATIONS, STATION_ORDER, TEAMS, TEAM_LIST } from '../data.js';
import { renderFlagSvg } from '../illustrations.js';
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

export function renderStudentGalleryView({
  root,
  onBackToTeams,
  onLockedRedirect
}) {
  let filterCountry = 'all';
  let filterTeam = 'all';
  let modalPostcardId = null;

  store.startPolling(3000);

  const getFilteredPostcards = (postcards) =>
    postcards.filter((p) => {
      if (filterCountry !== 'all' && p.stationId !== filterCountry) return false;
      if (filterTeam !== 'all' && p.teamId !== filterTeam) return false;
      return true;
    });

  const paint = () => {
    const state = store.getState();
    if (!state.isGalleryUnlocked) {
      onLockedRedirect?.();
      return;
    }

    const postcards = state.postcards || [];
    const filteredPostcards = getFilteredPostcards(postcards);
    const hasDemoPostcard = postcards.some((p) => p.stationId === 'demo');
    const countryFilterList = hasDemoPostcard
      ? ['all', ...STATION_ORDER, 'demo']
      : ['all', ...STATION_ORDER];

    const galleryCardsHtml =
      filteredPostcards.length === 0
        ? `<div class="panel-card" style="grid-column:1 / -1; text-align:center; padding:36px 20px;">
            <p style="margin:0; font-size:1.05rem; font-weight:600; color:var(--ink-500);">
              ${
                postcards.length === 0
                  ? 'No class postcards have been published yet. Check back soon!'
                  : 'No postcards match this filter yet.'
              }
            </p>
          </div>`
        : filteredPostcards
            .map((p) => {
              const team = TEAMS[p.teamId] || TEAMS.red;
              const station = STATIONS[p.stationId] || STATIONS.demo;
              return `
                <button type="button" class="postcard-card" data-open-postcard="${p.id}">
                  <div class="postcard-photo-wrap">
                    <img src="${p.photoDataUrl}" alt="${escapeHtml(team.name)} at ${escapeHtml(station.country)}">
                    <span class="postcard-country-tag">
                      ${renderFlagSvg(station.id)}
                      <span>${escapeHtml(station.country)}</span>
                    </span>
                  </div>
                  <div class="postcard-body">
                    <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
                      <span class="team-pill" style="background:${team.color}; font-size:0.78rem; padding:3px 10px;">
                        ${team.emoji} ${escapeHtml(team.name)}
                      </span>
                      <span style="font-size:0.76rem; color:var(--ink-500); font-weight:500;">
                        ${formatTimeAgo(p.timestamp)}
                      </span>
                    </div>
                    <p class="postcard-caption">${escapeHtml(p.caption)}</p>
                    <div class="postcard-footer">
                      <span style="color:var(--cranberry-600);">${escapeHtml(p.hashtag)}</span>
                      <span>Tap to read →</span>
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

    root.innerHTML = `
      <header class="student-gallery-topbar">
        <div class="student-gallery-topbar-inner">
          <button type="button" id="btn-back-to-teams" class="btn btn-outline btn-sm">
            ← Back to Elf Teams
          </button>
          <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
            <h1 class="student-gallery-title">Class Postcard Gallery • Around the World</h1>
            <span class="student-gallery-count-pill">📬 ${postcards.length} Postcards</span>
          </div>
        </div>
      </header>

      <main class="container container-wide">
        <section class="filter-bar">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap;">
            <div>
              <h2 style="margin:0; color:var(--forest-900); font-size:1.25rem;">
                🌍 Explore Classmates’ Postcards
              </h2>
              <p style="margin:2px 0 0; font-size:0.9rem; color:var(--ink-700);">
                Filter by country or Elf Team, and tap any postcard to read it up close!
              </p>
            </div>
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

        <section class="gallery-grid">
          ${galleryCardsHtml}
        </section>
      </main>

      ${
        activeModalPostcard
          ? (() => {
              const modalTeam = TEAMS[activeModalPostcard.teamId] || TEAMS.red;
              const modalStation = STATIONS[activeModalPostcard.stationId] || STATIONS.demo;
              return `
                <div class="modal-backdrop" id="student-postcard-modal-backdrop">
                  <div class="modal-card modal-card-xl" role="dialog" aria-modal="true">
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:14px;">
                      <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                        <span class="team-pill" style="background:${modalTeam.color};">
                          ${modalTeam.emoji} ${escapeHtml(modalTeam.name)}
                        </span>
                        <span style="display:inline-flex; align-items:center; gap:8px; font-weight:700; color:var(--forest-900); font-size:1.1rem;">
                          ${renderFlagSvg(modalStation.id)}
                          ${escapeHtml(modalStation.country)} — ${escapeHtml(modalStation.title)}
                        </span>
                      </div>
                      <button type="button" id="btn-close-student-modal" class="btn btn-outline btn-sm">
                        ✕ Close
                      </button>
                    </div>

                    <div class="presentation-grid">
                      <img class="presentation-photo" src="${activeModalPostcard.photoDataUrl}" alt="${escapeHtml(modalTeam.name)} postcard">
                      <div>
                        <div style="font-size:0.9rem; font-weight:600; color:var(--cranberry-600);">
                          ${escapeHtml(activeModalPostcard.hashtag)}
                        </div>
                        <p class="presentation-caption">
                          “${escapeHtml(activeModalPostcard.caption)}”
                        </p>
                        ${
                          filteredPostcards.length > 1
                            ? `
                          <div style="display:flex; gap:10px; flex-wrap:wrap; margin-top:16px;">
                            <button type="button" id="btn-student-prev-postcard" class="btn btn-outline">
                              ← Prev
                            </button>
                            <button type="button" id="btn-student-next-postcard" class="btn btn-outline">
                              Next →
                            </button>
                          </div>
                        `
                            : ''
                        }
                      </div>
                    </div>
                  </div>
                </div>
              `;
            })()
          : ''
      }
    `;

    root.querySelector('#btn-back-to-teams')?.addEventListener('click', () => {
      onBackToTeams();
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

    root.querySelector('#btn-close-student-modal')?.addEventListener('click', () => {
      modalPostcardId = null;
      paint();
    });

    root.querySelector('#student-postcard-modal-backdrop')?.addEventListener('click', (ev) => {
      if (ev.target.id === 'student-postcard-modal-backdrop') {
        modalPostcardId = null;
        paint();
      }
    });

    root.querySelector('#btn-student-prev-postcard')?.addEventListener('click', () => {
      if (filteredPostcards.length > 1 && modalIndex >= 0) {
        const prevIdx = (modalIndex - 1 + filteredPostcards.length) % filteredPostcards.length;
        modalPostcardId = filteredPostcards[prevIdx].id;
        paint();
      }
    });

    root.querySelector('#btn-student-next-postcard')?.addEventListener('click', () => {
      if (filteredPostcards.length > 1 && modalIndex >= 0) {
        const nextIdx = (modalIndex + 1) % filteredPostcards.length;
        modalPostcardId = filteredPostcards[nextIdx].id;
        paint();
      }
    });
  };

  const handleKeyDown = (ev) => {
    if (ev.key === 'Escape' && modalPostcardId) {
      modalPostcardId = null;
      paint();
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
    paint();
  });

  return () => {
    store.stopPolling();
    document.removeEventListener('keydown', handleKeyDown);
    unsubscribe();
  };
}
