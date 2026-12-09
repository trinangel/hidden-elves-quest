import {
  STATIONS,
  TEACHER_PIN,
  TEAMS,
  getTeamRoute,
  isValidStationId
} from '../data.js';
import { renderElfSvg, renderFlagSvg } from '../illustrations.js';
import { store } from '../store.js';

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function extractStationFromQrText(rawValue) {
  const text = String(rawValue || '').trim();
  if (!text) return null;
  const acceptId = (id) => (id && id !== 'demo' && isValidStationId(id) ? id : null);
  try {
    const parsed = new URL(text, window.location.origin);
    const sid = parsed.searchParams.get('station')?.toLowerCase() || '';
    return acceptId(sid);
  } catch {
    const match = text.match(/[?&]station=([a-z]+)/i);
    if (match) {
      const sid = acceptId(match[1].toLowerCase());
      if (sid) return sid;
    }
    return acceptId(text.toLowerCase());
  }
}

export function renderQuestHubView({
  root,
  teamId,
  noticeMessage = '',
  onNavigateStation,
  onSwitchTeam,
  onToast
}) {
  const team = TEAMS[teamId] || TEAMS.red;
  const route = getTeamRoute(team.id);

  let scannerOpen = false;
  let scannerStream = null;
  let scannerRafId = null;
  let pinModalOpen = false;
  let pinValue = '';

  const stopScanner = () => {
    if (scannerRafId) {
      cancelAnimationFrame(scannerRafId);
      scannerRafId = null;
    }
    if (scannerStream) {
      for (const track of scannerStream.getTracks()) {
        track.stop();
      }
      scannerStream = null;
    }
  };

  const handlePinKeyDown = (ev) => {
    if (!pinModalOpen) return;
    if (ev.key >= '0' && ev.key <= '9' && pinValue.length < 4) {
      updatePinInput(pinValue + ev.key);
    } else if (ev.key === 'Backspace') {
      updatePinInput(pinValue.slice(0, -1));
    } else if (ev.key === 'Escape') {
      closePinModal();
    }
  };

  const closePinModal = () => {
    pinModalOpen = false;
    pinValue = '';
    document.removeEventListener('keydown', handlePinKeyDown);
    const modal = root.querySelector('#manual-pin-modal');
    if (modal) modal.hidden = true;
  };

  const updatePinInput = (nextPin) => {
    pinValue = nextPin;
    const dots = Array.from(root.querySelectorAll('#manual-pin-dots .pin-dot'));
    const errEl = root.querySelector('#manual-pin-error');
    dots.forEach((dot, idx) => {
      const filled = idx < pinValue.length;
      dot.classList.toggle('is-filled', filled);
      dot.textContent = filled ? '●' : '';
    });

    if (pinValue.length === 4) {
      if (pinValue === TEACHER_PIN) {
        const state = store.getState();
        const teamProg = state.progress[team.id] || {};
        const nextIdx = route.findIndex((id) => teamProg[id]?.status !== 'completed');
        const targetId = nextIdx >= 0 ? route[nextIdx] : route[0];
        closePinModal();
        onToast?.('🔓 Teacher unlock successful!');
        onNavigateStation(targetId);
      } else {
        if (errEl) errEl.textContent = 'Incorrect PIN. Please ask your teacher.';
        setTimeout(() => {
          pinValue = '';
          dots.forEach((dot) => {
            dot.classList.remove('is-filled');
            dot.textContent = '';
          });
        }, 380);
      }
    } else if (errEl) {
      errEl.textContent = '';
    }
  };

  const startScannerLoop = async () => {
    const videoEl = root.querySelector('#qr-scanner-video');
    const statusEl = root.querySelector('#qr-scanner-status');
    if (!videoEl || !statusEl) return;

    if (!navigator.mediaDevices?.getUserMedia) {
      statusEl.textContent =
        'Camera access is unavailable in this browser. Point your tablet Camera app at the wall QR poster!';
      return;
    }

    try {
      scannerStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false
      });
      videoEl.srcObject = scannerStream;
      await videoEl.play();

      if (typeof window.BarcodeDetector !== 'function') {
        statusEl.textContent =
          'Camera preview is live, but automatic QR decoding is not supported in this browser. Use your tablet Camera app to scan the wall QR poster!';
        return;
      }

      const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
      statusEl.textContent = 'Point your camera at the Hidden Elf QR poster...';

      const scanFrame = async () => {
        if (!scannerOpen || !scannerStream) return;
        try {
          if (videoEl.readyState >= 2) {
            const codes = await detector.detect(videoEl);
            for (const code of codes) {
              const sid = extractStationFromQrText(code.rawValue);
              if (sid) {
                scannerOpen = false;
                stopScanner();
                onNavigateStation(sid);
                return;
              }
            }
          }
        } catch {
          // ignore frame detection hiccups
        }
        scannerRafId = requestAnimationFrame(scanFrame);
      };
      scannerRafId = requestAnimationFrame(scanFrame);
    } catch {
      statusEl.textContent =
        'Camera permission was denied or unavailable. Use your tablet Camera app to scan the wall QR poster!';
    }
  };

  const paint = () => {
    const state = store.getState();
    const teamProg = state.progress[team.id] || {};
    const completedTotal = route.filter((id) => teamProg[id]?.status === 'completed').length;

    const nextIdx = route.findIndex((id) => teamProg[id]?.status !== 'completed');
    const allComplete = nextIdx === -1;
    const nextStation = allComplete ? null : STATIONS[route[nextIdx]];

    const completedStations = route
      .map((sid, routeIdx) => ({ sid, routeIdx, prog: teamProg[sid] }))
      .filter((item) => item.prog?.status === 'completed')
      .sort((a, b) => {
        const ta = Number(a.prog?.completedAt) || 0;
        const tb = Number(b.prog?.completedAt) || 0;
        if (ta !== tb) return ta - tb;
        return a.routeIdx - b.routeIdx;
      })
      .map((item) => item.sid);

    const lockedSlotCount = Math.max(0, route.length - completedStations.length);

    const routeMapHtml = [
      ...completedStations.map((sid) => {
        const st = STATIONS[sid];
        return `
          <button
            type="button"
            class="route-step-btn is-completed"
            data-nav-station="${sid}"
          >
            <span>✅</span>
            ${renderFlagSvg(sid)}
            <span class="route-step-label">${escapeHtml(st.country)}</span>
          </button>
        `;
      }),
      ...Array.from({ length: lockedSlotCount }, () => `
        <button
          type="button"
          class="route-step-btn is-locked"
          disabled
          aria-disabled="true"
          title="Find the next elf and scan the QR!"
        >
          <span>🔒</span>
          <span class="route-step-label">Mystery</span>
        </button>
      `)
    ].join('');

    const currentCaptainNum = Math.min(route.length, completedTotal + 1);

    const passportGridHtml = [
      ...completedStations.map((sid, doneIdx) => {
        const st = STATIONS[sid];
        const slotNum = doneIdx + 1;
        return `
          <button type="button" class="passport-stamp-card is-unlocked" data-nav-station="${sid}">
            <div class="passport-card-top">
              <span class="passport-slot-badge is-found">#${slotNum} • FOUND</span>
              <span aria-hidden="true">✅</span>
            </div>
            <div style="display:flex; align-items:center; gap:8px; margin-top:8px;">
              ${renderFlagSvg(sid)}
              <strong style="font-size:1rem; color:var(--forest-900);">${escapeHtml(st.country)}</strong>
            </div>
            <div style="font-size:0.78rem; color:var(--forest-700); font-weight:600; margin-top:4px;">
              Tap to review →
            </div>
          </button>
        `;
      }),
      ...Array.from({ length: lockedSlotCount }, (_, lockIdx) => {
        const slotNum = completedStations.length + lockIdx + 1;
        const isNextSlot = !allComplete && lockIdx === 0;
        return `
          <div class="passport-stamp-card ${isNextSlot ? 'is-next-target' : 'is-locked is-future-lock'}">
            <div class="passport-card-top">
              <span class="passport-slot-badge ${isNextSlot ? 'is-up-next' : 'is-locked-num'}">
                ${isNextSlot ? `#${slotNum} • UP NEXT` : `#${slotNum}`}
              </span>
              <span aria-hidden="true">${isNextSlot ? '🔎' : '🔒'}</span>
            </div>
            <div class="passport-card-title">
              Mystery Elf
            </div>
            <div class="passport-card-sub">
              Scan QR to unlock
            </div>
          </div>
        `;
      })
    ].join('');

    root.innerHTML = `
      <header class="station-topbar">
        <div class="station-topbar-inner">
          <div class="topbar-row">
            <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
              <span class="team-pill" style="background:${team.color};">
                ${team.emoji} ${escapeHtml(team.name)}
              </span>
              <span style="font-weight:800; font-size:0.9rem; color:var(--forest-800);">
                🏅 ${completedTotal} / ${route.length} Stamps
              </span>
            </div>
            <div style="display:flex; gap:8px;">
              <button type="button" id="btn-switch-team" class="btn btn-outline btn-sm">
                ⇄ Switch Team
              </button>
            </div>
          </div>

          <nav class="route-map" aria-label="Mystery Elf Route Map">
            ${routeMapHtml}
          </nav>
        </div>
      </header>

      <main class="container">
        ${
          noticeMessage
            ? `
          <div class="passport-notice-banner" role="alert">
            <span>🧭</span>
            <span>${escapeHtml(noticeMessage)}</span>
          </div>
        `
            : ''
        }

        <section class="step-card mystery-riddle-card">
          <div class="passport-header-row">
            <div style="display:flex; align-items:center; gap:14px; flex-wrap:wrap;">
              ${renderElfSvg(team.color, 58)}
              <div>
                <div class="step-badge" style="margin-bottom:4px;">
                  ${allComplete ? '🎉 Passport Complete' : `🛂 Team Mission Passport • ${completedTotal} / ${route.length} Found`}
                </div>
                <h1 style="margin:0; font-size:clamp(1.35rem, 3.6vw, 1.85rem); color:var(--forest-900);">
                  ${
                    allComplete
                      ? `You Found All ${route.length} Hidden Elves!`
                      : `${escapeHtml(team.name)} — Find the Hidden Elves!`
                  }
                </h1>
              </div>
            </div>
            <span
              class="captain-turn-badge"
              style="--team-color:${team.color}; --team-soft:${team.softBg}; --team-border:${team.border};"
            >
              ${allComplete ? '🏆 All 5 Captains Done' : `👑 Captain #${currentCaptainNum}`}
            </span>
          </div>

          <div class="passport-stamp-grid">
            ${passportGridHtml}
          </div>

          ${
            allComplete
              ? `
            <div class="clue-box" style="margin-top:16px;">
              <div style="font-size:1.15rem; font-weight:900; color:var(--forest-800);">
                🏫 Return to the Homeroom Classroom!
              </div>
              <p style="margin:6px 0 0; color:var(--ink-700);">
                All ${route.length} stamps are in your passport! Tap any unlocked country above to review your postcards before Period 4 presentations.
              </p>
            </div>
          `
              : `
            <div class="clue-box" style="margin-top:16px;">
              <div style="display:flex; align-items:center; gap:14px;">
                <div class="mystery-badge-circle" aria-hidden="true">❓</div>
                <div>
                  <div style="font-size:0.9rem; font-weight:700; color:var(--cranberry-600);">
                    Next Elf Clue:
                  </div>
                  <div style="font-size:1.14rem; font-weight:700; color:var(--forest-900); margin-top:3px;">
                    🔎 ${escapeHtml(store.getStationClue(nextStation.id))}
                  </div>
                </div>
              </div>
            </div>

            <div style="margin-top:16px;">
              <button type="button" id="btn-open-scanner" class="btn btn-primary btn-scan-block">
                📷 Open Camera / Scan QR
              </button>
            </div>
          `
          }

          ${
            !allComplete
              ? `
            <div class="teacher-fallback-footer">
              <button type="button" id="btn-manual-unlock" class="teacher-fallback-link">
                🔑 Teacher Fallback: Manual Unlock (PIN)
              </button>
            </div>
          `
              : ''
          }
        </section>
      </main>

      <div id="qr-scanner-modal" class="modal-backdrop" hidden>
        <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="scanner-title">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; margin-bottom:10px;">
            <h2 id="scanner-title" style="margin:0; color:var(--forest-900);">📷 Scan Hidden Elf QR</h2>
            <button type="button" id="btn-close-scanner" class="btn btn-outline btn-sm">✕ Close</button>
          </div>
          <video id="qr-scanner-video" class="qr-scanner-video" playsinline muted></video>
          <p id="qr-scanner-status" style="margin:10px 0 0; font-size:0.92rem; font-weight:700; color:var(--ink-700);">
            Starting camera...
          </p>
        </div>
      </div>

      <div id="manual-pin-modal" class="modal-backdrop" hidden>
        <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="manual-pin-title">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:12px;">
            <h2 id="manual-pin-title" style="margin:0; color:var(--forest-900);">🔑 Teacher Manual Unlock</h2>
            <button type="button" id="manual-pin-close" class="btn btn-outline btn-sm">✕ Close</button>
          </div>
          <p style="margin:8px 0 0; color:var(--ink-700); font-weight:700;">
            Enter the 4-digit teacher PIN to unlock Elf #${allComplete ? route.length : nextIdx + 1} if the tablet camera cannot scan the QR poster.
          </p>

          <div class="pin-dots" id="manual-pin-dots" aria-live="polite">
            <div class="pin-dot"></div>
            <div class="pin-dot"></div>
            <div class="pin-dot"></div>
            <div class="pin-dot"></div>
          </div>

          <p id="manual-pin-error" style="min-height:22px; margin:0 0 10px; text-align:center; color:var(--cranberry-600); font-weight:800;"></p>

          <div class="pin-keypad">
            ${[1, 2, 3, 4, 5, 6, 7, 8, 9]
              .map((n) => `<button type="button" class="pin-key" data-mpin-digit="${n}">${n}</button>`)
              .join('')}
            <button type="button" class="pin-key" data-mpin-action="clear">CLR</button>
            <button type="button" class="pin-key" data-mpin-digit="0">0</button>
            <button type="button" class="pin-key" data-mpin-action="back">⌫</button>
          </div>
        </div>
      </div>
    `;

    root.querySelectorAll('[data-nav-station]').forEach((btn) => {
      btn.addEventListener('click', () => {
        onNavigateStation(btn.dataset.navStation);
      });
    });

    root.querySelector('#btn-switch-team')?.addEventListener('click', onSwitchTeam);

    // QR Scanner modal wiring
    const scannerModal = root.querySelector('#qr-scanner-modal');
    const closeScanner = () => {
      scannerOpen = false;
      stopScanner();
      if (scannerModal) scannerModal.hidden = true;
    };

    root.querySelector('#btn-open-scanner')?.addEventListener('click', () => {
      if (!scannerModal) return;
      scannerOpen = true;
      scannerModal.hidden = false;
      startScannerLoop();
    });

    root.querySelector('#btn-close-scanner')?.addEventListener('click', closeScanner);
    scannerModal?.addEventListener('click', (ev) => {
      if (ev.target === scannerModal) closeScanner();
    });

    // Teacher-only manual PIN unlock modal wiring
    const pinModal = root.querySelector('#manual-pin-modal');
    root.querySelector('#btn-manual-unlock')?.addEventListener('click', () => {
      if (!pinModal) return;
      pinModalOpen = true;
      pinModal.hidden = false;
      updatePinInput('');
      document.addEventListener('keydown', handlePinKeyDown);
    });

    root.querySelector('#manual-pin-close')?.addEventListener('click', closePinModal);
    pinModal?.addEventListener('click', (ev) => {
      if (ev.target === pinModal) closePinModal();
    });

    root.querySelectorAll('[data-mpin-digit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (pinValue.length < 4) {
          updatePinInput(pinValue + btn.dataset.mpinDigit);
        }
      });
    });

    root.querySelector('[data-mpin-action="clear"]')?.addEventListener('click', () => {
      updatePinInput('');
    });

    root.querySelector('[data-mpin-action="back"]')?.addEventListener('click', () => {
      updatePinInput(pinValue.slice(0, -1));
    });
  };

  paint();

  const unsubscribe = store.subscribe(() => {
    if (!scannerOpen && !pinModalOpen) {
      paint();
    }
  });

  return () => {
    stopScanner();
    document.removeEventListener('keydown', handlePinKeyDown);
    unsubscribe();
  };
}
