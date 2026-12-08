let audioCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq, durationMs, delayMs = 0, type = 'sine', volume = 0.08) {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime + delayMs / 1000;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationMs / 1000);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationMs / 1000 + 0.03);
  } catch {
    // Ignore audio errors when blocked by browser autoplay policy
  }
}

export function playSuccessChime() {
  playTone(523.25, 160, 0, 'triangle', 0.09);
  playTone(659.25, 180, 110, 'triangle', 0.09);
  playTone(783.99, 260, 220, 'triangle', 0.1);
}

export function playGentleOops() {
  playTone(330, 180, 0, 'sine', 0.07);
  playTone(261.63, 240, 150, 'sine', 0.07);
}

export function playStampFanfare() {
  playTone(523.25, 140, 0, 'triangle', 0.09);
  playTone(659.25, 140, 100, 'triangle', 0.09);
  playTone(783.99, 140, 200, 'triangle', 0.09);
  playTone(1046.5, 340, 310, 'triangle', 0.11);
}

function pickEnglishVoice() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  return (
    voices.find((v) => v.lang && v.lang.toLowerCase() === 'en-us') ||
    voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('en')) ||
    null
  );
}

let activeWordAudio = null;

function stopActiveWordAudio() {
  if (!activeWordAudio) return;
  const prev = activeWordAudio;
  activeWordAudio = null;
  try {
    prev.pause();
    prev.removeAttribute('src');
  } catch {
    // ignore
  }
}

function speakViaSpeechSynthesis(text, rate = 0.92) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text) {
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = rate;
    utterance.pitch = 1.05;
    const voice = pickEnglishVoice();
    if (voice) utterance.voice = voice;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Speech synthesis unavailable
  }
}

export function speakText(text, rate = 0.92) {
  const trimmed = String(text || '').trim();
  if (typeof window === 'undefined' || !trimmed) {
    return;
  }

  stopActiveWordAudio();
  if ('speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }

  const word = trimmed.toLowerCase();
  const isVocabTerm =
    typeof Audio !== 'undefined' &&
    word.split(/\s+/).length <= 3 &&
    !/[.!?]/.test(word) &&
    !word.includes('/') &&
    !word.includes('\\');

  if (isVocabTerm) {
    try {
      const audio = new Audio(`/audio/${encodeURIComponent(word)}.mp3`);
      activeWordAudio = audio;
      let handledFallback = false;
      const fallbackToTts = () => {
        if (handledFallback || activeWordAudio !== audio) return;
        handledFallback = true;
        activeWordAudio = null;
        speakViaSpeechSynthesis(trimmed, rate);
      };

      audio.addEventListener('error', fallbackToTts, { once: true });
      audio.addEventListener(
        'ended',
        () => {
          if (activeWordAudio === audio) activeWordAudio = null;
        },
        { once: true }
      );

      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch((err) => {
          if (err?.name === 'AbortError' && activeWordAudio !== audio) return;
          fallbackToTts();
        });
      }
      return;
    } catch {
      activeWordAudio = null;
    }
  }

  speakViaSpeechSynthesis(trimmed, rate);
}

export function estimateSentenceDurationMs(text, rate = 1.0) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean).length;
  return Math.max(2200, Math.round((words / 2.2) * (1 / rate) * 1000));
}

export function estimateStoryDurationMs(sentences, rate = 1.0) {
  if (!Array.isArray(sentences) || sentences.length === 0) return 0;
  const pauseMs = 320;
  return sentences.reduce(
    (sum, s, idx) =>
      sum + estimateSentenceDurationMs(s, rate) + (idx < sentences.length - 1 ? pauseMs : 0),
    0
  );
}

export class NarratorController {
  constructor() {
    this.isPlaying = false;
    this.isPaused = false;
    this.activeIndex = -1;
    this.rate = 0.92;
    this._runToken = 0;
    this._timerId = null;
    this._progressTimer = null;
    this._sentences = [];
    this._pausedIndex = 0;
    this._pausedInSentenceMs = 0;
    this._usingNativePause = false;
    this._inInterSentenceGap = false;
    this._activeContext = null;
    this._onSentenceChange = () => {};
    this._onStateChange = () => {};
    this._onSentenceEnd = () => {};
    this._onComplete = () => {};
    this._onProgress = () => {};
  }

  setCallbacks({ onSentenceChange, onStateChange, onSentenceEnd, onComplete, onProgress }) {
    this._onSentenceChange = onSentenceChange || (() => {});
    this._onStateChange = onStateChange || (() => {});
    this._onSentenceEnd = onSentenceEnd || (() => {});
    this._onComplete = onComplete || (() => {});
    this._onProgress = onProgress || (() => {});
  }

  setRate(rate) {
    this.rate = rate;
    if (this.isPaused) {
      this._usingNativePause = false;
    }
  }

  _clearProgressTimer() {
    if (this._progressTimer) {
      clearInterval(this._progressTimer);
      this._progressTimer = null;
    }
  }

  pause() {
    if (!this.isPlaying || !this._activeContext) return;
    const ctx = this._activeContext;
    if (this._timerId) {
      clearTimeout(this._timerId);
      this._timerId = null;
    }
    this._clearProgressTimer();

    this._pausedIndex = ctx.index;
    this._pausedInSentenceMs = Math.max(
      0,
      Math.min(ctx.estimatedMs * 0.96, Date.now() - ctx.sentenceStartMs)
    );
    this._usingNativePause = false;

    if (!ctx.isTimerOnly && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.pause();
        this._usingNativePause = true;
      } catch {
        this._usingNativePause = false;
      }
    }

    this.isPlaying = false;
    this.isPaused = true;
    this._onStateChange({ isPlaying: false, isPaused: true, activeIndex: this.activeIndex });
  }

  resume() {
    if (!this.isPaused || this._sentences.length === 0) return;
    const ctx = this._activeContext;
    this.isPaused = false;

    if (this._inInterSentenceGap) {
      this._inInterSentenceGap = false;
      this.isPlaying = true;
      this._speakAt(this._sentences, this._pausedIndex + 1, this._runToken);
      return;
    }

    if (
      ctx &&
      this._usingNativePause &&
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      window.speechSynthesis.paused
    ) {
      this.isPlaying = true;
      ctx.sentenceStartMs = Date.now() - this._pausedInSentenceMs;
      ctx.emitProgress();
      this._progressTimer = setInterval(ctx.emitProgress, 120);
      const remainingSafetyMs = Math.max(
        1200,
        ctx.estimatedMs - this._pausedInSentenceMs + 2800
      );
      this._timerId = setTimeout(ctx.advanceFn, remainingSafetyMs);
      try {
        window.speechSynthesis.resume();
      } catch {
        this._speakAt(this._sentences, this._pausedIndex, this._runToken);
        return;
      }
      this._onStateChange({ isPlaying: true, isPaused: false, activeIndex: this.activeIndex });
      return;
    }

    // Fallback or speed changed while paused: continue cleanly from paused sentence
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    this.isPlaying = true;
    const resumeDelayMs = ctx
      ? Math.max(600, ctx.estimatedMs - this._pausedInSentenceMs)
      : undefined;
    this._speakAt(this._sentences, this._pausedIndex, this._runToken, resumeDelayMs);
  }

  stop() {
    this._runToken += 1;
    stopActiveWordAudio();
    if (this._timerId) {
      clearTimeout(this._timerId);
      this._timerId = null;
    }
    this._clearProgressTimer();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    this.isPlaying = false;
    this.isPaused = false;
    this.activeIndex = -1;
    this._pausedIndex = 0;
    this._pausedInSentenceMs = 0;
    this._usingNativePause = false;
    this._inInterSentenceGap = false;
    this._activeContext = null;
    this._onSentenceChange(-1);
    this._onStateChange({ isPlaying: false, isPaused: false, activeIndex: -1 });
    const totalSec = estimateStoryDurationMs(this._sentences, this.rate) / 1000;
    this._onProgress({ currentSec: 0, totalSec, ratio: 0 });
  }

  playSentences(sentences, startIndex = 0) {
    if (!Array.isArray(sentences) || sentences.length === 0) return;
    this._sentences = sentences;
    this.stop();
    const token = ++this._runToken;
    this.isPlaying = true;
    this._speakAt(sentences, startIndex, token);
  }

  _speakAt(sentences, index, token, customTimerMs = null) {
    if (token !== this._runToken) return;
    this._clearProgressTimer();
    this._inInterSentenceGap = false;
    const totalMs = Math.max(1000, estimateStoryDurationMs(sentences, this.rate));

    if (index >= sentences.length) {
      this.isPlaying = false;
      this.isPaused = false;
      this.activeIndex = -1;
      this._activeContext = null;
      this._onProgress({ currentSec: totalMs / 1000, totalSec: totalMs / 1000, ratio: 1 });
      this._onSentenceChange(-1);
      this._onStateChange({ isPlaying: false, isPaused: false, activeIndex: -1 });
      this._onComplete();
      return;
    }

    this.activeIndex = index;
    this._onSentenceChange(index);
    this._onStateChange({ isPlaying: true, isPaused: false, activeIndex: index });

    const text = sentences[index];
    const estimatedMs = estimateSentenceDurationMs(text, this.rate);
    const elapsedBeforeMs = sentences
      .slice(0, index)
      .reduce((sum, s) => sum + estimateSentenceDurationMs(s, this.rate) + 320, 0);
    const initialOffsetMs = customTimerMs !== null ? Math.max(0, estimatedMs - customTimerMs) : 0;
    const sentenceStartMs = Date.now() - initialOffsetMs;

    const ctx = {
      sentences,
      index,
      token,
      estimatedMs,
      elapsedBeforeMs,
      totalMs,
      sentenceStartMs,
      isTimerOnly: false,
      emitProgress: null,
      advanceFn: null
    };

    const emitProgress = () => {
      if (token !== this._runToken || !this.isPlaying) return;
      const inSentenceMs = Math.min(estimatedMs * 0.96, Date.now() - ctx.sentenceStartMs);
      const currentMs = Math.min(totalMs, elapsedBeforeMs + inSentenceMs);
      this._onProgress({
        currentSec: currentMs / 1000,
        totalSec: totalMs / 1000,
        ratio: Math.max(0, Math.min(1, currentMs / totalMs))
      });
    };
    ctx.emitProgress = emitProgress;
    this._activeContext = ctx;
    emitProgress();
    this._progressTimer = setInterval(emitProgress, 120);

    const canSpeak =
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      typeof SpeechSynthesisUtterance !== 'undefined';

    if (!canSpeak) {
      ctx.isTimerOnly = true;
      const waitMs = customTimerMs !== null ? customTimerMs : estimatedMs;
      ctx.advanceFn = () => {
        if (token !== this._runToken) return;
        this._onSentenceEnd(index);
        this._speakAt(sentences, index + 1, token);
      };
      this._timerId = setTimeout(ctx.advanceFn, waitMs);
      return;
    }

    let advanced = false;
    const advance = () => {
      if (advanced || token !== this._runToken) return;
      advanced = true;
      if (this._timerId) {
        clearTimeout(this._timerId);
        this._timerId = null;
      }
      this._onSentenceEnd(index);
      this._inInterSentenceGap = true;
      this._timerId = setTimeout(() => {
        this._inInterSentenceGap = false;
        this._speakAt(sentences, index + 1, token);
      }, 320);
    };
    ctx.advanceFn = advance;

    try {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      utterance.rate = this.rate;
      utterance.pitch = 1.04;
      const voice = pickEnglishVoice();
      if (voice) utterance.voice = voice;

      utterance.onend = advance;
      utterance.onerror = advance;

      // Safety fallback if browser speechSynthesis stalls silently
      this._timerId = setTimeout(advance, (customTimerMs !== null ? customTimerMs : estimatedMs) + 2800);
      window.speechSynthesis.speak(utterance);
    } catch {
      ctx.isTimerOnly = true;
      this._timerId = setTimeout(advance, customTimerMs !== null ? customTimerMs : estimatedMs);
    }
  }
}
