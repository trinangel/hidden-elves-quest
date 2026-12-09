import { STATIONS, TEACHER_PIN, TEAM_LIST } from '../data.js';
import {
  renderHeroAtmosphereSvg,
  renderLockMiniIconSvg,
  renderQrMiniIconSvg,
  renderTeamCharacterSvg,
  renderTeamStampIconSvg
} from '../illustrations.js';
import { store } from '../store.js';

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function renderLandingView({
  root,
  pendingStationId,
  onSelectTeam,
  onOpenTutorial,
  onOpenStudentGallery,
  onUnlockTeacher
}) {
  store.startPolling(3000);

  let pinModalOpen = false;
  let pinValue = '';

  const paint = () => {
    const state = store.getState();
    const pendingStation =
      pendingStationId && pendingStationId !== 'demo' ? STATIONS[pendingStationId] : null;
    const isGalleryUnlocked = Boolean(state.isGalleryUnlocked);
    const postcardCount = (state.postcards || []).length;

    const teamCardsHtml = TEAM_LIST.map((team) => {
    const teamProg = state.progress[team.id] || {};
    const totalStops = team.route.length;
    const completedCount = team.route.filter(
      (sid) => teamProg[sid]?.status === 'completed'
    ).length;
    const hasStarted =
      completedCount > 0 ||
      team.route.some((sid) => teamProg[sid]?.status === 'in_progress');
    const allDone = completedCount >= totalStops;

    const stampSlotsHtml = Array.from({ length: totalStops }, (_, idx) => {
      const earned = idx < completedCount;
      return `<span class="team-stamp-dot ${earned ? 'is-earned' : ''}" aria-hidden="true">${renderTeamStampIconSvg(team.id, earned)}</span>`;
    }).join('');

    const statusLineHtml = allDone
      ? '<span>🎉 All 5 Elves Found!</span>'
      : completedCount > 0
        ? `<span>🧭 Next: Elf #${completedCount + 1} of ${totalStops}</span>`
        : `<span>${totalStops} Secret Elves</span><span class="route-dot-sep" aria-hidden="true">•</span><span class="qr-action-inline">${renderQrMiniIconSvg()}<span>Scan QR</span></span>`;

    const actionLabel = allDone
      ? 'View Passport →'
      : completedCount > 0
        ? 'Continue Quest →'
        : 'Choose Team →';

    return `
      <button
        type="button"
        class="team-card ${hasStarted ? 'is-quest-active' : 'is-unstarted'}"
        data-team-id="${team.id}"
        style="--team-color:${team.color}; --team-dark:${team.darkColor}; --team-soft:${team.softBg}; --team-border:${team.border}; --team-active-border:${team.activeBorder}; --team-glow:${team.glow};"
      >
        <div class="team-avatar-stage">
          <span class="team-elf-nametag">${team.emoji} ${escapeHtml(team.elfName)}</span>
          ${renderTeamCharacterSvg(team.id)}
        </div>
        <div class="team-card-body">
          <h3 class="team-card-title">${escapeHtml(team.name)}</h3>
          <div class="team-info-box">
            <div class="team-stamp-track" aria-hidden="true">
              ${stampSlotsHtml}
            </div>
            <div class="team-card-stamps">
              🏅 ${completedCount} / ${totalStops} Stamps Earned
            </div>
            <div class="team-card-route">${statusLineHtml}</div>
          </div>
          <span class="team-card-cta">${actionLabel}</span>
        </div>
      </button>
    `;
  }).join('');

  root.innerHTML = `
    <div class="landing-page">
    <header class="hero-banner">
      ${renderHeroAtmosphereSvg()}
      <div class="hero-corner-actions">
        <a href="?station=demo" id="btn-how-to-play" class="how-to-play-corner-link">
          <svg class="how-to-play-mini-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10"/>
            <polygon points="10 8 16 12 10 16 10 8" fill="currentColor" stroke="none"/>
          </svg>
          <span>How to Play</span>
        </a>
        <a href="?mode=teacher" id="btn-open-teacher" class="teacher-corner-link">
          ${renderLockMiniIconSvg()}
          <span>Teacher View</span>
        </a>
      </div>
      <div class="hero-banner-inner">
        <h1 class="hero-title">Christmas Around the World: Hidden Elves Quest</h1>
        <p class="hero-subtitle">
          Tap your Elf Team! Walk together, listen to stories, and send holiday postcards.
        </p>
      </div>
    </header>

    <div class="container container-landing">
      <section class="team-grid" aria-label="Student Team Selector">
        ${teamCardsHtml}
      </section>

      <section class="gallery-status-wrap" aria-label="Period 4 Class Postcard Gallery">
        ${
          isGalleryUnlocked
            ? `
          <div class="gallery-status-card is-unlocked">
            <div class="gallery-status-info">
              <span class="gallery-status-icon" aria-hidden="true">📬</span>
              <div>
                <h3 class="gallery-status-title">Period 4 Postcard Gallery is Open!</h3>
                <p class="gallery-status-desc">
                  Browse classmates’ holiday postcards and photos from around the world.
                </p>
              </div>
            </div>
            <button type="button" id="btn-open-student-gallery" class="gallery-status-cta">
              View ${postcardCount} Class ${postcardCount === 1 ? 'Postcard' : 'Postcards'} →
            </button>
          </div>
        `
            : `
          <div class="gallery-status-card is-locked" aria-disabled="true">
            <div class="gallery-status-info">
              <span class="gallery-status-icon" aria-hidden="true">🔒</span>
              <div>
                <h3 class="gallery-status-title">Period 4 Class Postcard Gallery</h3>
                <p class="gallery-status-desc">
                  Locked during the Scavenger Hunt. Finish your 5 stations first!
                </p>
              </div>
            </div>
            <span class="gallery-status-locked-pill">Locked • Period 4</span>
          </div>
        `
        }
      </section>
    </div>
    </div>

    <div id="pin-modal" class="modal-backdrop" hidden>
      <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="pin-modal-title">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:12px;">
          <h2 id="pin-modal-title" style="margin:0; color:var(--forest-900);">🔐 Teacher PIN</h2>
          <button type="button" id="pin-close-btn" class="btn btn-outline btn-sm">✕ Close</button>
        </div>
        <p style="margin:8px 0 0; color:var(--ink-700); font-weight:500;">
          Enter the 4-digit teacher PIN to open Live Tracker &amp; Period 4 Gallery.
        </p>

        <div class="pin-dots" id="pin-dots" aria-live="polite">
          <div class="pin-dot"></div>
          <div class="pin-dot"></div>
          <div class="pin-dot"></div>
          <div class="pin-dot"></div>
        </div>

        <p id="pin-error" style="min-height:22px; margin:0 0 10px; text-align:center; color:var(--cranberry-600); font-weight:600;"></p>

        <div class="pin-keypad">
          ${[1, 2, 3, 4, 5, 6, 7, 8, 9]
            .map((n) => `<button type="button" class="pin-key" data-pin-digit="${n}">${n}</button>`)
            .join('')}
          <button type="button" class="pin-key" data-pin-action="clear">CLR</button>
          <button type="button" class="pin-key" data-pin-digit="0">0</button>
          <button type="button" class="pin-key" data-pin-action="back">⌫</button>
        </div>
      </div>
    </div>
  `;

  root.querySelectorAll('[data-team-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      onSelectTeam(btn.dataset.teamId);
    });
  });

  root.querySelector('#btn-open-student-gallery')?.addEventListener('click', () => {
    onOpenStudentGallery?.();
  });

  root.querySelector('#btn-how-to-play')?.addEventListener('click', (ev) => {
    ev.preventDefault();
    onOpenTutorial?.();
  });

  const pinModal = root.querySelector('#pin-modal');
  const pinDots = Array.from(root.querySelectorAll('.pin-dot'));
  const pinError = root.querySelector('#pin-error');

  const updateDots = () => {
    pinDots.forEach((dot, idx) => {
      const filled = idx < pinValue.length;
      dot.classList.toggle('is-filled', filled);
      dot.textContent = filled ? '●' : '';
    });
  };

  const tryPin = (nextPin) => {
    pinValue = nextPin;
    updateDots();
    if (pinValue.length === 4) {
      if (pinValue === TEACHER_PIN) {
        cleanupModal();
        onUnlockTeacher();
      } else {
        pinError.textContent = 'Incorrect PIN. Hint: Christmas Day (1225).';
        setTimeout(() => {
          pinValue = '';
          updateDots();
        }, 380);
      }
    } else {
      pinError.textContent = '';
    }
  };

  const handleKeyDown = (ev) => {
    if (!pinModalOpen || pinModal.hidden) return;
    if (ev.key >= '0' && ev.key <= '9' && pinValue.length < 4) {
      tryPin(pinValue + ev.key);
    } else if (ev.key === 'Backspace') {
      tryPin(pinValue.slice(0, -1));
    } else if (ev.key === 'Escape') {
      cleanupModal();
    }
  };

  const cleanupModal = () => {
    pinModalOpen = false;
    pinModal.hidden = true;
    pinValue = '';
    pinError.textContent = '';
    updateDots();
    document.removeEventListener('keydown', handleKeyDown);
  };

  root.querySelector('#btn-open-teacher')?.addEventListener('click', (ev) => {
    ev.preventDefault();
    pinModalOpen = true;
    pinValue = '';
    pinError.textContent = '';
    updateDots();
    pinModal.hidden = false;
    document.addEventListener('keydown', handleKeyDown);
  });

  root.querySelector('#pin-close-btn')?.addEventListener('click', cleanupModal);
  pinModal.addEventListener('click', (ev) => {
    if (ev.target === pinModal) cleanupModal();
  });

  root.querySelectorAll('[data-pin-digit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (pinValue.length < 4) {
        tryPin(pinValue + btn.dataset.pinDigit);
      }
    });
  });

  root.querySelector('[data-pin-action="clear"]')?.addEventListener('click', () => {
    tryPin('');
  });

  root.querySelector('[data-pin-action="back"]')?.addEventListener('click', () => {
    tryPin(pinValue.slice(0, -1));
  });
  };

  paint();

  const unsubscribe = store.subscribe(() => {
    if (pinModalOpen) return;
    paint();
  });

  return () => {
    store.stopPolling();
    unsubscribe();
  };
}
