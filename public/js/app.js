import { canTeamAccessStation, isValidStationId } from './data.js';
import { store } from './store.js';
import { renderLandingView } from './views/landing.js';
import { renderQuestHubView } from './views/quest-hub.js';
import { renderStationView } from './views/station.js';
import { renderStudentGalleryView } from './views/student-gallery.js';
import { renderTeacherView } from './views/teacher.js';

const TEACHER_UNLOCK_KEY = 'hidden_elves_teacher_unlocked_v1';

const root = document.getElementById('app');
const toastRoot = document.getElementById('toast-root');
let cleanupCurrentView = null;
let pendingPassportNotice = '';

function showToast(message) {
  if (!toastRoot) return;
  const pill = document.createElement('div');
  pill.className = 'toast-pill';
  pill.textContent = message;
  toastRoot.appendChild(pill);
  setTimeout(() => {
    pill.remove();
  }, 2600);
}

function getQueryState() {
  const params = new URLSearchParams(window.location.search);
  const rawStation = params.get('station')?.toLowerCase() || '';
  const station = isValidStationId(rawStation) ? rawStation : null;
  const mode = params.get('mode') === 'teacher' ? 'teacher' : null;
  const preview = params.get('preview') === 'teacher';
  const rawView = params.get('view') || '';
  const view =
    rawView === 'gallery'
      ? 'gallery'
      : rawView === 'editor'
        ? 'editor'
        : rawView === 'student-gallery'
          ? 'student-gallery'
          : 'tracker';
  return { station, mode, view, preview };
}

function setQueryParams(nextParams = {}) {
  const url = new URL(window.location.href);
  url.searchParams.delete('mode');
  url.searchParams.delete('view');
  url.searchParams.delete('station');
  url.searchParams.delete('preview');
  for (const [key, val] of Object.entries(nextParams)) {
    if (val) url.searchParams.set(key, val);
  }
  const cleanUrl = `${url.pathname}${url.search}${url.hash}`;
  window.history.replaceState({}, '', cleanUrl);
}

function isTeacherUnlocked() {
  try {
    return sessionStorage.getItem(TEACHER_UNLOCK_KEY) === 'true';
  } catch {
    return false;
  }
}

function setTeacherUnlocked(val) {
  try {
    if (val) sessionStorage.setItem(TEACHER_UNLOCK_KEY, 'true');
    else sessionStorage.removeItem(TEACHER_UNLOCK_KEY);
  } catch {
    // ignore
  }
}

function mountView(cleanupFn) {
  if (typeof cleanupCurrentView === 'function') {
    cleanupCurrentView();
  }
  cleanupCurrentView = cleanupFn;
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function exitTeacherToStudentHome() {
  setTeacherUnlocked(false);
  store.setActiveTeam(null);
  setQueryParams({});
  renderRoute();
}

function renderRoute() {
  const { station, mode, view, preview } = getQueryState();
  const activeTeam = store.getActiveTeam();

  if (mode === 'teacher' && isTeacherUnlocked()) {
    mountView(
      renderTeacherView({
        root,
        initialSubView: view,
        onChangeSubView: (nextView) => {
          setQueryParams({ mode: 'teacher', view: nextView });
        },
        onExitTeacher: exitTeacherToStudentHome,
        onOpenStationUrl: (stationId) => {
          setQueryParams({ station: stationId });
          renderRoute();
        },
        onPreviewStation: (stationId) => {
          setQueryParams({ station: stationId, preview: 'teacher' });
          renderRoute();
        },
        onToast: showToast
      })
    );
    return;
  }

  // Clear stale teacher query params when rendering student screens
  if (mode === 'teacher') {
    setQueryParams(station ? { station } : {});
  }

  // Teacher Preview Mode: full student checkpoint experience, no live data touched
  if (preview && station && station !== 'demo' && isTeacherUnlocked()) {
    const backToEditor = () => {
      setQueryParams({ mode: 'teacher', view: 'editor' });
      renderRoute();
    };
    const cleanupPreview = renderStationView({
      root,
      teamId: activeTeam || 'red',
      stationId: station,
      isPreview: true,
      onNavigateStation: backToEditor,
      onGoToHub: backToEditor,
      onSwitchTeam: backToEditor,
      onBackToTeacher: backToEditor,
      onToast: showToast
    });
    mountView(() => {
      cleanupPreview();
      store.setStationPreview(null);
    });
    return;
  }

  // Korea Practice Demo is strictly Teacher-only
  if (station === 'demo') {
    if (!isTeacherUnlocked()) {
      setQueryParams({});
      renderRoute();
      return;
    }
    const teamId = activeTeam || 'red';
    mountView(
      renderStationView({
        root,
        teamId,
        stationId: 'demo',
        onNavigateStation: (nextSid) => {
          setQueryParams({ station: nextSid });
          renderRoute();
        },
        onGoToHub: () => {
          setQueryParams({ mode: 'teacher', view: 'tracker' });
          renderRoute();
        },
        onBackToTeacher: () => {
          setQueryParams({ mode: 'teacher', view: 'tracker' });
          renderRoute();
        },
        onSwitchTeam: () => {
          setQueryParams({ mode: 'teacher', view: 'tracker' });
          renderRoute();
        },
        onToast: showToast
      })
    );
    return;
  }

  // Student Postcard Gallery Route (guarded by Teacher lock/unlock state)
  if (view === 'student-gallery') {
    if (!store.getState().isGalleryUnlocked) {
      setQueryParams({});
      showToast('Your teacher will unlock the Postcard Gallery in Period 4!');
      renderRoute();
      return;
    }

    mountView(
      renderStudentGalleryView({
        root,
        onBackToTeams: () => {
          setQueryParams({});
          renderRoute();
        },
        onLockedRedirect: () => {
          setQueryParams({});
          showToast('Your teacher will unlock the Postcard Gallery in Period 4!');
          renderRoute();
        }
      })
    );
    return;
  }

  // Deep link to a country station when a team is already chosen on this tablet
  if (station && activeTeam) {
    const teamProgress = store.getState().progress?.[activeTeam] || {};
    const access = canTeamAccessStation(activeTeam, station, teamProgress);
    if (!access.allowed) {
      pendingPassportNotice = `That QR code belongs to a different stop! Follow Location Clue #${access.expectedStepNumber} below first.`;
      setQueryParams({});
      renderRoute();
      return;
    }

    mountView(
      renderStationView({
        root,
        teamId: activeTeam,
        stationId: station,
        onNavigateStation: (nextSid) => {
          setQueryParams({ station: nextSid });
          renderRoute();
        },
        onGoToHub: () => {
          setQueryParams({});
          renderRoute();
        },
        onSwitchTeam: () => {
          store.setActiveTeam(null);
          setQueryParams({ station });
          renderRoute();
        },
        onToast: showToast
      })
    );
    return;
  }

  // Team selected without scanning a station QR code: show Team Mission Passport
  if (!station && activeTeam) {
    const noticeMessage = pendingPassportNotice;
    pendingPassportNotice = '';
    mountView(
      renderQuestHubView({
        root,
        teamId: activeTeam,
        noticeMessage,
        onNavigateStation: (nextSid) => {
          setQueryParams({ station: nextSid });
          renderRoute();
        },
        onSwitchTeam: () => {
          store.setActiveTeam(null);
          setQueryParams({});
          renderRoute();
        },
        onToast: showToast
      })
    );
    return;
  }

  // Otherwise show the Landing Screen (keeping any pending QR station param visible)
  mountView(
    renderLandingView({
      root,
      pendingStationId: station,
      onSelectTeam: (teamId) => {
        store.setActiveTeam(teamId);
        if (station) {
          setQueryParams({ station });
        } else {
          setQueryParams({});
        }
        renderRoute();
      },
      onOpenStudentGallery: () => {
        setQueryParams({ view: 'student-gallery' });
        renderRoute();
      },
      onUnlockTeacher: () => {
        setTeacherUnlocked(true);
        setQueryParams({ mode: 'teacher', view: 'tracker' });
        renderRoute();
      }
    })
  );
}

async function bootstrap() {
  await store.init();
  window.addEventListener('popstate', renderRoute);
  renderRoute();
}

bootstrap();
