import {
  DEFAULT_STATION_CONTENT,
  SAMPLE_CLASSROOM_RECORDS,
  STATIONS,
  STATION_ORDER,
  TEAM_LIST,
  applyStationContentOverrides,
  sanitizeStationContent
} from './data.js';
import { createIllustratedSnapshot } from './illustrations.js';

const STORAGE_KEY = 'hidden_elves_quest_v2';
const LEGACY_STORAGE_KEY = 'hidden_elves_quest_v1';
const ACTIVE_TEAM_KEY = 'hidden_elves_active_team_v1';
const CHANNEL_NAME = 'hidden_elves_quest_sync';
const REACTION_KEYS = ['greatEnglish', 'funPhoto', 'coolFact'];

function normalizeReactions(raw) {
  return {
    greatEnglish: Number(raw?.greatEnglish) || 0,
    funPhoto: Number(raw?.funPhoto) || 0,
    coolFact: Number(raw?.coolFact) || 0
  };
}

function createEmptyProgress() {
  const progress = {};
  for (const team of TEAM_LIST) {
    progress[team.id] = {};
    for (const stationId of STATION_ORDER) {
      progress[team.id][stationId] = {
        status: 'not_started',
        attempts: 0,
        mediaCompleted: false,
        quizPassed: false,
        cooldownUntil: 0,
        startedAt: null,
        completedAt: null
      };
    }
  }
  return progress;
}

export function createEmptyState() {
  return {
    progress: createEmptyProgress(),
    postcards: [],
    customClues: {},
    stationContent: {},
    isGalleryUnlocked: false,
    updatedAt: Date.now()
  };
}

function isStaleLocalhostUrl(url) {
  return (
    typeof url === 'string' &&
    /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/i.test(url.trim())
  );
}

function normalizeState(raw) {
  const base = createEmptyState();
  if (!raw || typeof raw !== 'object') return base;

  if (raw.progress && typeof raw.progress === 'object') {
    for (const team of TEAM_LIST) {
      const incomingTeam = raw.progress[team.id];
      if (!incomingTeam || typeof incomingTeam !== 'object') continue;
      for (const stationId of Object.keys(incomingTeam)) {
        const entry = incomingTeam[stationId];
        if (!entry || typeof entry !== 'object') continue;
        base.progress[team.id][stationId] = {
          status: entry.status || 'not_started',
          attempts: Number(entry.attempts) || 0,
          mediaCompleted: Boolean(
            entry.mediaCompleted || entry.quizPassed || entry.status === 'completed'
          ),
          quizPassed: Boolean(entry.quizPassed),
          cooldownUntil: Number(entry.cooldownUntil) || 0,
          startedAt: entry.startedAt || null,
          completedAt: entry.completedAt || null
        };
      }
    }
  }

  if (Array.isArray(raw.postcards)) {
    base.postcards = raw.postcards
      .filter((p) => p && typeof p === 'object' && p.teamId && p.stationId)
      .map((p) => ({
        ...p,
        reactions: normalizeReactions(p.reactions)
      }))
      .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
  }

  if (raw.customClues && typeof raw.customClues === 'object') {
    for (const sid of STATION_ORDER) {
      const val = raw.customClues[sid];
      if (typeof val === 'string' && val.trim()) {
        base.customClues[sid] = val.trim().slice(0, 140);
      }
    }
  }

  if (raw.stationContent && typeof raw.stationContent === 'object') {
    for (const sid of STATION_ORDER) {
      const rawEntry = raw.stationContent[sid];
      const clean = sanitizeStationContent(sid, rawEntry);
      if (clean) {
        const defaultVideo = DEFAULT_STATION_CONTENT[sid]?.videoUrl || null;
        if (
          defaultVideo &&
          (!clean.videoUrl || isStaleLocalhostUrl(rawEntry?.videoUrl)) &&
          !rawEntry?.videoCleared
        ) {
          clean.videoUrl = defaultVideo;
        }
        if (isStaleLocalhostUrl(rawEntry?.audioUrl)) {
          clean.audioUrl = '';
        }
        base.stationContent[sid] = clean;
      }
    }
  }

  base.isGalleryUnlocked = Boolean(raw.isGalleryUnlocked);
  base.updatedAt = Number(raw.updatedAt) || Date.now();
  return base;
}

class QuestStore {
  constructor() {
    this.state = this._loadLocal();
    this.previewContent = null;
    this._contentKey = '';
    this._pollRefs = 0;
    this._applyContent();
    this.listeners = new Set();
    this.serverAvailable = false;
    this.channel =
      typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(CHANNEL_NAME) : null;
    this._pollTimer = null;
  }

  _loadLocal() {
    try {
      localStorage.removeItem(LEGACY_STORAGE_KEY);
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return normalizeState(JSON.parse(raw));
    } catch {
      // ignore parse errors
    }
    return createEmptyState();
  }

  _saveLocal(state, broadcast = true) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Handle quota gracefully by keeping newest postcards if storage is tight
      const trimmed = {
        ...state,
        postcards: state.postcards.slice(0, 12)
      };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
      } catch {
        // ignore if completely blocked
      }
    }
    if (broadcast && this.channel) {
      try {
        this.channel.postMessage({ type: 'state-updated', updatedAt: state.updatedAt });
      } catch {
        // ignore
      }
    }
  }

  // Applies synced (and optional teacher-preview) station content onto STATIONS in place
  _applyContent() {
    const merged = { ...(this.state?.stationContent || {}) };
    if (this.previewContent?.stationId && this.previewContent.content) {
      merged[this.previewContent.stationId] = this.previewContent.content;
    }
    const key = JSON.stringify(merged);
    if (key === this._contentKey) return;
    this._contentKey = key;
    applyStationContentOverrides(merged);
  }

  setStationPreview(stationId, content = null) {
    this.previewContent = stationId && content ? { stationId, content } : null;
    this._applyContent();
  }

  async saveStationContent(stationId, content) {
    const clean = sanitizeStationContent(stationId, content);
    if (!clean) return false;
    this.state.stationContent = { ...(this.state.stationContent || {}), [stationId]: clean };
    this.state.updatedAt = Date.now();
    this._saveLocal(this.state);
    this._applyContent();
    this._notify();
    await this._postJson('/api/station-content', { stationId, content: clean });
    return true;
  }

  async resetStationContent(stationId) {
    const next = { ...(this.state.stationContent || {}) };
    delete next[stationId];
    this.state.stationContent = next;
    this.state.updatedAt = Date.now();
    this._saveLocal(this.state);
    this._applyContent();
    this._notify();
    await this._postJson('/api/station-content', { stationId, content: null });
  }

  _notify() {
    this._applyContent();
    for (const listener of this.listeners) {
      try {
        listener(this.state);
      } catch (err) {
        console.error('Store listener error:', err);
      }
    }
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  getState() {
    this._applyContent();
    return this.state;
  }

  getActiveTeam() {
    try {
      const teamId = localStorage.getItem(ACTIVE_TEAM_KEY);
      return TEAM_LIST.some((t) => t.id === teamId) ? teamId : null;
    } catch {
      return null;
    }
  }

  setActiveTeam(teamId) {
    try {
      if (teamId) {
        localStorage.setItem(ACTIVE_TEAM_KEY, teamId);
      } else {
        localStorage.removeItem(ACTIVE_TEAM_KEY);
      }
    } catch {
      // ignore
    }
  }

  async init() {
    if (this.channel) {
      this.channel.onmessage = () => {
        const fresh = this._loadLocal();
        if (fresh.updatedAt !== this.state.updatedAt) {
          this.state = fresh;
          this._notify();
        }
      };
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('storage', (ev) => {
        if (ev.key === STORAGE_KEY && ev.newValue) {
          try {
            const incoming = normalizeState(JSON.parse(ev.newValue));
            if (incoming.updatedAt !== this.state.updatedAt) {
              this.state = incoming;
              this._notify();
            }
          } catch {
            // ignore
          }
        }
      });
    }

    await this.syncFromServer();
  }

  async syncFromServer() {
    try {
      const res = await fetch('/api/state', { cache: 'no-store' });
      if (!res.ok) return false;
      const remote = normalizeState(await res.json());
      this.serverAvailable = true;

      const hasLocalData =
        this.state.isGalleryUnlocked ||
        Object.keys(this.state.stationContent || {}).length > 0 ||
        this.state.postcards.length > 0 ||
        Object.values(this.state.progress).some((stations) =>
          Object.values(stations).some((s) => s.status !== 'not_started' || s.attempts > 0)
        );
      const hasRemoteData =
        remote.isGalleryUnlocked ||
        Object.keys(remote.stationContent || {}).length > 0 ||
        remote.postcards.length > 0 ||
        Object.values(remote.progress).some((stations) =>
          Object.values(stations).some((s) => s.status !== 'not_started' || s.attempts > 0)
        );

      if (!hasRemoteData && hasLocalData) {
        await this._postJson('/api/state/replace', this.state);
      } else if (
        hasRemoteData ||
        remote.updatedAt !== this.state.updatedAt
      ) {
        this.state = remote;
        this._saveLocal(this.state, false);
        this._notify();
      }
      return true;
    } catch {
      this.serverAvailable = false;
      return false;
    }
  }

  // Ref-counted so a newly mounted view's polling survives the previous view's cleanup
  startPolling(intervalMs = 3000) {
    this._pollRefs += 1;
    if (!this._pollTimer) {
      this._pollTimer = setInterval(() => {
        this.syncFromServer();
      }, intervalMs);
    }
  }

  stopPolling() {
    this._pollRefs = Math.max(0, this._pollRefs - 1);
    if (this._pollRefs === 0 && this._pollTimer) {
      clearInterval(this._pollTimer);
      this._pollTimer = null;
    }
  }

  async _postJson(url, payload) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        this.serverAvailable = true;
        const remote = normalizeState(await res.json());
        this.state = remote;
        this._saveLocal(this.state, true);
        this._notify();
      }
    } catch {
      this.serverAvailable = false;
    }
  }

  getTeamStationProgress(teamId, stationId) {
    if (!teamId || !stationId) {
      return {
        status: 'not_started',
        attempts: 0,
        mediaCompleted: false,
        quizPassed: false,
        cooldownUntil: 0,
        startedAt: null,
        completedAt: null
      };
    }
    return (
      this.state.progress?.[teamId]?.[stationId] || {
        status: 'not_started',
        attempts: 0,
        mediaCompleted: false,
        quizPassed: false,
        cooldownUntil: 0,
        startedAt: null,
        completedAt: null
      }
    );
  }

  getPostcard(teamId, stationId) {
    return this.state.postcards.find(
      (p) => p.teamId === teamId && p.stationId === stationId
    );
  }

  getStationClue(stationId) {
    const custom = this.state.customClues?.[stationId];
    if (typeof custom === 'string' && custom.trim()) {
      return custom.trim();
    }
    return STATIONS[stationId]?.clueText || '';
  }

  async setGalleryUnlocked(unlocked) {
    const nextVal = Boolean(unlocked);
    this.state.isGalleryUnlocked = nextVal;
    this.state.updatedAt = Date.now();
    this._saveLocal(this.state);
    this._notify();

    await this._postJson('/api/gallery-lock', { unlocked: nextVal });
  }

  async saveCustomClues(cluesMap) {
    const nextClues = {};
    for (const sid of STATION_ORDER) {
      const val = cluesMap?.[sid];
      if (typeof val === 'string' && val.trim()) {
        nextClues[sid] = val.trim().slice(0, 140);
      }
    }
    this.state.customClues = nextClues;
    this.state.updatedAt = Date.now();
    this._saveLocal(this.state);
    this._notify();

    await this._postJson('/api/clues', { customClues: nextClues });
  }

  async addPostcardReaction(postcardId, reactionKey) {
    if (!postcardId || !REACTION_KEYS.includes(reactionKey)) return;
    const target = this.state.postcards.find((p) => p.id === postcardId);
    if (!target) return;
    target.reactions = normalizeReactions(target.reactions);
    target.reactions[reactionKey] += 1;
    this.state.updatedAt = Date.now();
    this._saveLocal(this.state);
    this._notify();

    await this._postJson('/api/postcards/react', { postcardId, reactionKey });
  }

  async markStationStarted(teamId, stationId) {
    if (!teamId || !stationId || stationId === 'demo') return;
    const prev = this.getTeamStationProgress(teamId, stationId);
    if (prev.status !== 'not_started') return;

    const update = {
      ...prev,
      status: 'in_progress',
      startedAt: prev.startedAt || Date.now()
    };
    this.state.progress[teamId][stationId] = update;
    this.state.updatedAt = Date.now();
    this._saveLocal(this.state);
    this._notify();

    await this._postJson('/api/progress', { teamId, stationId, update });
  }

  async markMediaCompleted(teamId, stationId) {
    if (!teamId || !stationId || stationId === 'demo') return;
    const prev = this.getTeamStationProgress(teamId, stationId);
    if (prev.mediaCompleted) return;

    const update = {
      ...prev,
      status: prev.status === 'not_started' ? 'in_progress' : prev.status,
      mediaCompleted: true,
      startedAt: prev.startedAt || Date.now()
    };
    this.state.progress[teamId][stationId] = update;
    this.state.updatedAt = Date.now();
    this._saveLocal(this.state);
    this._notify();

    await this._postJson('/api/progress', { teamId, stationId, update });
  }

  async recordQuizAttempt(teamId, stationId, passed, cooldownMs = 15000) {
    if (!teamId || !stationId || stationId === 'demo') return;
    const prev = this.getTeamStationProgress(teamId, stationId);
    const now = Date.now();
    const update = {
      ...prev,
      status: prev.status === 'completed' ? 'completed' : 'in_progress',
      attempts: (prev.attempts || 0) + 1,
      mediaCompleted: true,
      quizPassed: prev.quizPassed || passed,
      cooldownUntil: passed ? 0 : now + cooldownMs,
      startedAt: prev.startedAt || now
    };
    this.state.progress[teamId][stationId] = update;
    this.state.updatedAt = now;
    this._saveLocal(this.state);
    this._notify();

    await this._postJson('/api/progress', { teamId, stationId, update });
  }

  async publishPostcard({ teamId, stationId, photoDataUrl, caption, hashtag }) {
    const now = Date.now();
    const postcard = {
      id: `${teamId}-${stationId}-${now}`,
      teamId,
      stationId,
      photoDataUrl: photoDataUrl || createIllustratedSnapshot(stationId, teamId),
      caption: caption.trim(),
      hashtag: hashtag || '#HiddenElvesQuest',
      timestamp: now,
      reactions: normalizeReactions()
    };

    const idx = this.state.postcards.findIndex(
      (p) => p.teamId === teamId && p.stationId === stationId
    );
    if (idx >= 0) {
      this.state.postcards[idx] = postcard;
    } else {
      this.state.postcards.unshift(postcard);
    }
    this.state.postcards.sort((a, b) => b.timestamp - a.timestamp);

    if (stationId !== 'demo' && this.state.progress[teamId]) {
      const prev = this.getTeamStationProgress(teamId, stationId);
      this.state.progress[teamId][stationId] = {
        ...prev,
        status: 'completed',
        mediaCompleted: true,
        quizPassed: true,
        cooldownUntil: 0,
        startedAt: prev.startedAt || now,
        completedAt: now
      };
    }

    this.state.updatedAt = now;
    this._saveLocal(this.state);
    this._notify();

    await this._postJson('/api/postcards', postcard);
    return postcard;
  }

  async loadSampleData() {
    const now = Date.now();
    const nextState = createEmptyState();

    for (const team of TEAM_LIST) {
      const srcTeam = SAMPLE_CLASSROOM_RECORDS.progress[team.id] || {};
      for (const stationId of STATION_ORDER) {
        const entry = srcTeam[stationId] || {};
        nextState.progress[team.id][stationId] = {
          status: entry.status || 'not_started',
          attempts: entry.attempts || 0,
          mediaCompleted: Boolean(
            entry.quizPassed || (entry.attempts || 0) > 0 || entry.status === 'completed'
          ),
          quizPassed: Boolean(entry.quizPassed),
          cooldownUntil: 0,
          startedAt: entry.status !== 'not_started' ? now - 25 * 60000 : null,
          completedAt: entry.status === 'completed' ? now - 5 * 60000 : null
        };
      }
    }

    nextState.postcards = SAMPLE_CLASSROOM_RECORDS.postcards.map((item) => ({
      id: item.id,
      teamId: item.teamId,
      stationId: item.stationId,
      photoDataUrl: createIllustratedSnapshot(item.stationId, item.teamId),
      caption: item.caption,
      hashtag: item.hashtag,
      timestamp: now - item.minutesAgo * 60000,
      reactions: normalizeReactions()
    }));

    nextState.updatedAt = now;
    this.state = nextState;
    this._saveLocal(this.state);
    this._notify();

    await this._postJson('/api/state/replace', nextState);
  }

  async resetData() {
    const empty = createEmptyState();
    this.state = empty;
    this._saveLocal(this.state);
    this._notify();
    await this._postJson('/api/state/replace', empty);
  }
}

export const store = new QuestStore();
