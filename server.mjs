import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { sanitizeStationContent } from './public/js/data.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PUBLIC_DIR = path.join(__dirname, 'public');
const BUNDLED_DATA_FILE = path.join(__dirname, 'data', 'quest-state.json');
const VERCEL_TMP_DIR = path.join(os.tmpdir(), 'hidden-elves-quest');
const DEFAULT_DATA_FILE = process.env.VERCEL
  ? path.join(VERCEL_TMP_DIR, 'quest-state.json')
  : BUNDLED_DATA_FILE;
const DEFAULT_UPLOAD_DIR = process.env.VERCEL
  ? path.join(VERCEL_TMP_DIR, 'uploads')
  : path.join(PUBLIC_DIR, 'uploads');
const MAX_UPLOAD_BYTES = 300 * 1024 * 1024;
const MAX_VERCEL_RANGE_CHUNK = 3 * 1024 * 1024;
const UPLOAD_EXTENSIONS = new Set(['.mp4', '.webm', '.mp3', '.wav', '.m4a']);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.m4a': 'audio/mp4'
};

const TEAM_IDS = ['red', 'green', 'gold', 'blue'];
const STATION_IDS = ['mexico', 'japan', 'australia', 'norway', 'ethiopia'];
const REACTION_KEYS = ['greatEnglish', 'funPhoto', 'coolFact'];

function normalizeReactions(raw) {
  return {
    greatEnglish: Number(raw?.greatEnglish) || 0,
    funPhoto: Number(raw?.funPhoto) || 0,
    coolFact: Number(raw?.coolFact) || 0
  };
}

export function createEmptyState() {
  const progress = {};
  for (const teamId of TEAM_IDS) {
    progress[teamId] = {};
    for (const stationId of STATION_IDS) {
      progress[teamId][stationId] = {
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
  return {
    progress,
    postcards: [],
    customClues: {},
    stationContent: {},
    isGalleryUnlocked: false,
    updatedAt: Date.now()
  };
}

function readJsonBody(req, maxBytes = 2 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;
    let aborted = false;

    req.on('data', (chunk) => {
      if (aborted) return;
      totalBytes += chunk.length;
      if (totalBytes > maxBytes) {
        aborted = true;
        reject(Object.assign(new Error('Payload too large'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (aborted) return;
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(Object.assign(new Error('Invalid JSON payload'), { statusCode: 400 }));
      }
    });

    req.on('error', (err) => {
      if (!aborted) reject(err);
    });
  });
}

async function saveUploadStream(req, target, maxBytes) {
  let total = 0;
  let tooLarge = false;
  const counter = new Transform({
    transform(chunk, _enc, cb) {
      total += chunk.length;
      if (total > maxBytes) {
        tooLarge = true;
        cb(null, Buffer.alloc(0));
      } else {
        cb(null, chunk);
      }
    }
  });
  try {
    await pipeline(req, counter, fs.createWriteStream(target));
  } catch (err) {
    fs.rmSync(target, { force: true });
    throw err;
  }
  if (tooLarge) {
    fs.rmSync(target, { force: true });
    throw Object.assign(new Error('File too large (max 300 MB)'), { statusCode: 413 });
  }
  if (total === 0) {
    fs.rmSync(target, { force: true });
    throw Object.assign(new Error('Empty upload'), { statusCode: 400 });
  }
  return total;
}

function pipeFileStream(filePath, streamOpts, res) {
  return new Promise((resolve, reject) => {
    const stream = fs.createReadStream(filePath, streamOpts);
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    stream.on('error', (err) => {
      if (settled) return;
      settled = true;
      reject(err);
    });
    res.on('finish', finish);
    res.on('close', () => {
      if (!stream.destroyed) stream.destroy();
      finish();
    });
    stream.pipe(res);
  });
}

function serveFile(req, res, filePath, contentType) {
  const stat = fs.statSync(filePath);
  const isMedia = contentType.startsWith('video/') || contentType.startsWith('audio/');
  const headers = {
    'Content-Type': contentType,
    'Cache-Control': isMedia ? 'public, max-age=3600' : 'no-store',
    'Accept-Ranges': 'bytes',
    'Last-Modified': stat.mtime.toUTCString(),
    ETag: `W/"${stat.size}-${Math.floor(stat.mtimeMs)}"`
  };
  const rangeHeader = req.headers.range;
  const match =
    typeof rangeHeader === 'string'
      ? /^bytes=(\d*)-(\d*)/.exec(rangeHeader.trim())
      : null;
  if (match) {
    if (match[1] === '' && match[2] === '') {
      res.writeHead(416, { ...headers, 'Content-Range': `bytes */${stat.size}` });
      return res.end();
    }
    let start;
    let end;
    if (match[1] === '') {
      const suffixLen = Number(match[2]);
      if (!suffixLen || suffixLen <= 0) {
        res.writeHead(416, { ...headers, 'Content-Range': `bytes */${stat.size}` });
        return res.end();
      }
      start = Math.max(0, stat.size - suffixLen);
      end = stat.size - 1;
    } else {
      start = Number(match[1]);
      if (match[2] === '') {
        end =
          process.env.VERCEL && isMedia
            ? Math.min(start + MAX_VERCEL_RANGE_CHUNK - 1, stat.size - 1)
            : stat.size - 1;
      } else {
        end = Math.min(Number(match[2]), stat.size - 1);
        if (process.env.VERCEL && isMedia && end - start + 1 > MAX_VERCEL_RANGE_CHUNK) {
          end = start + MAX_VERCEL_RANGE_CHUNK - 1;
        }
      }
    }
    if (
      Number.isInteger(start) &&
      Number.isInteger(end) &&
      start >= 0 &&
      start <= end &&
      start < stat.size
    ) {
      res.writeHead(206, {
        ...headers,
        'Content-Range': `bytes ${start}-${end}/${stat.size}`,
        'Content-Length': end - start + 1
      });
      if (req.method === 'HEAD') return res.end();
      return pipeFileStream(filePath, { start, end }, res);
    }
    res.writeHead(416, { ...headers, 'Content-Range': `bytes */${stat.size}` });
    return res.end();
  }
  res.writeHead(200, { ...headers, 'Content-Length': stat.size });
  if (req.method === 'HEAD') return res.end();
  return pipeFileStream(filePath, undefined, res);
}

function sendJson(res, statusCode, data) {
  const payload = JSON.stringify(data);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(payload);
}

function normalizeState(raw) {
  const base = createEmptyState();
  if (!raw || typeof raw !== 'object') return base;

  if (raw.progress && typeof raw.progress === 'object') {
    for (const teamId of TEAM_IDS) {
      const teamProg = raw.progress[teamId];
      if (!teamProg || typeof teamProg !== 'object') continue;
      for (const stationId of Object.keys(teamProg)) {
        const entry = teamProg[stationId];
        if (!entry || typeof entry !== 'object') continue;
        base.progress[teamId][stationId] = {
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
      }));
  }

  if (raw.customClues && typeof raw.customClues === 'object') {
    for (const stationId of STATION_IDS) {
      const val = raw.customClues[stationId];
      if (typeof val === 'string' && val.trim()) {
        base.customClues[stationId] = val.trim().slice(0, 140);
      }
    }
  }

  if (raw.stationContent && typeof raw.stationContent === 'object') {
    for (const stationId of STATION_IDS) {
      const clean = sanitizeStationContent(stationId, raw.stationContent[stationId]);
      if (clean) base.stationContent[stationId] = clean;
    }
  }

  base.isGalleryUnlocked = Boolean(raw.isGalleryUnlocked);
  base.updatedAt = Number(raw.updatedAt) || Date.now();
  return base;
}

export function createQuestServer({
  dataFile = DEFAULT_DATA_FILE,
  uploadDir = DEFAULT_UPLOAD_DIR
} = {}) {
  const dataDir = path.dirname(dataFile);
  fs.mkdirSync(dataDir, { recursive: true });
  fs.mkdirSync(uploadDir, { recursive: true });
  const resolvedUploadDir = path.resolve(uploadDir);

  function loadState() {
    try {
      if (fs.existsSync(dataFile)) {
        const raw = fs.readFileSync(dataFile, 'utf8');
        return normalizeState(JSON.parse(raw));
      }
    } catch (err) {
      console.error('Failed to read state file, starting fresh:', err.message);
    }
    const fresh = createEmptyState();
    saveState(fresh);
    return fresh;
  }

  function saveState(state) {
    state.updatedAt = Date.now();
    const tmpFile = `${dataFile}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf8');
    fs.renameSync(tmpFile, dataFile);
  }

  let state = loadState();

  const requestHandler = async (req, res) => {
    try {
      const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      const pathname = decodeURIComponent(url.pathname);

      if (pathname === '/api/state' && req.method === 'GET') {
        return sendJson(res, 200, state);
      }

      if (pathname === '/api/progress' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const { teamId, stationId, update } = body;
        if (!TEAM_IDS.includes(teamId) || typeof stationId !== 'string' || !update) {
          return sendJson(res, 400, { error: 'Invalid progress update' });
        }
        if (!state.progress[teamId]) state.progress[teamId] = {};
        const prev = state.progress[teamId][stationId] || {
          status: 'not_started',
          attempts: 0,
          mediaCompleted: false,
          quizPassed: false,
          cooldownUntil: 0,
          startedAt: null,
          completedAt: null
        };
        state.progress[teamId][stationId] = {
          ...prev,
          ...update,
          mediaCompleted: Boolean(
            prev.mediaCompleted ||
              update.mediaCompleted ||
              update.quizPassed ||
              update.status === 'completed'
          ),
          attempts: Math.max(prev.attempts || 0, Number(update.attempts) || 0)
        };
        saveState(state);
        return sendJson(res, 200, state);
      }

      if (pathname === '/api/postcards' && req.method === 'POST') {
        const body = await readJsonBody(req);
        if (!body || !TEAM_IDS.includes(body.teamId) || !body.stationId || !body.caption) {
          return sendJson(res, 400, { error: 'Invalid postcard payload' });
        }
        const postcard = {
          id: body.id || `${body.teamId}-${body.stationId}-${Date.now()}`,
          teamId: body.teamId,
          stationId: body.stationId,
          photoDataUrl: body.photoDataUrl || '',
          caption: String(body.caption).slice(0, 280),
          hashtag: String(body.hashtag || '#HiddenElvesQuest').slice(0, 60),
          timestamp: Number(body.timestamp) || Date.now(),
          reactions: normalizeReactions(body.reactions)
        };

        const idx = state.postcards.findIndex(
          (p) => p.teamId === postcard.teamId && p.stationId === postcard.stationId
        );
        if (idx >= 0) {
          state.postcards[idx] = postcard;
        } else {
          state.postcards.unshift(postcard);
        }
        state.postcards.sort((a, b) => b.timestamp - a.timestamp);

        if (STATION_IDS.includes(postcard.stationId)) {
          const prev = state.progress[postcard.teamId][postcard.stationId] || {};
          state.progress[postcard.teamId][postcard.stationId] = {
            ...prev,
            status: 'completed',
            mediaCompleted: true,
            quizPassed: true,
            completedAt: postcard.timestamp,
            startedAt: prev.startedAt || postcard.timestamp
          };
        }

        saveState(state);
        return sendJson(res, 200, state);
      }

      if (pathname === '/api/postcards/react' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const { postcardId, reactionKey } = body || {};
        if (!postcardId || !REACTION_KEYS.includes(reactionKey)) {
          return sendJson(res, 400, { error: 'Invalid reaction payload' });
        }
        const target = state.postcards.find((p) => p.id === postcardId);
        if (!target) {
          return sendJson(res, 404, { error: 'Postcard not found' });
        }
        target.reactions = normalizeReactions(target.reactions);
        target.reactions[reactionKey] += 1;
        saveState(state);
        return sendJson(res, 200, state);
      }

      if (pathname === '/api/clues' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const incoming = body?.customClues;
        if (!incoming || typeof incoming !== 'object') {
          return sendJson(res, 400, { error: 'Invalid clues payload' });
        }
        const nextClues = {};
        for (const sid of STATION_IDS) {
          const val = incoming[sid];
          if (typeof val === 'string' && val.trim()) {
            nextClues[sid] = val.trim().slice(0, 140);
          }
        }
        state.customClues = nextClues;
        saveState(state);
        return sendJson(res, 200, state);
      }

      if (pathname === '/api/gallery-lock' && req.method === 'POST') {
        const body = await readJsonBody(req);
        if (!body || typeof body.unlocked !== 'boolean') {
          return sendJson(res, 400, { error: 'Invalid gallery lock payload' });
        }
        state.isGalleryUnlocked = body.unlocked;
        saveState(state);
        return sendJson(res, 200, state);
      }

      if (pathname === '/api/station-content' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const stationId = body?.stationId;
        if (!STATION_IDS.includes(stationId)) {
          return sendJson(res, 400, { error: 'Invalid station' });
        }
        if (body.content === null) {
          delete state.stationContent[stationId];
        } else {
          const clean = sanitizeStationContent(stationId, body.content);
          if (!clean) return sendJson(res, 400, { error: 'Invalid station content' });
          state.stationContent[stationId] = clean;
        }
        saveState(state);
        return sendJson(res, 200, state);
      }

      if (pathname === '/api/upload' && req.method === 'POST') {
        const rawName = url.searchParams.get('name') || 'media';
        const ext = path.extname(rawName).toLowerCase();
        if (!UPLOAD_EXTENSIONS.has(ext)) {
          return sendJson(res, 400, {
            error: 'Only .mp4, .webm, .mp3, .wav, and .m4a files can be uploaded'
          });
        }
        const baseName =
          path
            .basename(rawName, path.extname(rawName))
            .replace(/[^\w-]+/g, '-')
            .replace(/^-+|-+$/g, '')
            .slice(0, 40) || 'media';
        const filename = `${baseName}-${Date.now()}${ext}`;
        const bytes = await saveUploadStream(
          req,
          path.join(resolvedUploadDir, filename),
          MAX_UPLOAD_BYTES
        );
        return sendJson(res, 200, { url: `/uploads/${filename}`, name: filename, bytes });
      }

      if (pathname === '/api/state/replace' && req.method === 'POST') {
        const body = await readJsonBody(req);
        state = normalizeState(body);
        saveState(state);
        return sendJson(res, 200, state);
      }

      if (req.method !== 'GET' && req.method !== 'HEAD') {
        return sendJson(res, 405, { error: 'Method not allowed' });
      }

      // Teacher-uploaded classroom media (served with Range support for video seeking)
      if (pathname.startsWith('/uploads/')) {
        const uploadPath = path.resolve(resolvedUploadDir, `.${pathname.slice('/uploads'.length)}`);
        if (
          !uploadPath.startsWith(resolvedUploadDir + path.sep) ||
          !fs.existsSync(uploadPath) ||
          fs.statSync(uploadPath).isDirectory()
        ) {
          res.writeHead(404);
          res.end('Not found');
          return;
        }
        const uploadExt = path.extname(uploadPath).toLowerCase();
      return await serveFile(
          req,
          res,
          uploadPath,
          MIME_TYPES[uploadExt] || 'application/octet-stream'
        );
      }

      // Static file serving
      const safePath = pathname === '/' ? '/index.html' : pathname;
      const resolvedPath = path.resolve(PUBLIC_DIR, `.${safePath}`);
      if (!resolvedPath.startsWith(PUBLIC_DIR)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }

      let targetFile = resolvedPath;
      if (!fs.existsSync(targetFile) || fs.statSync(targetFile).isDirectory()) {
        if (path.extname(safePath) && safePath !== '/index.html') {
          res.writeHead(404, { 'Cache-Control': 'no-store' });
          res.end('Not found');
          return;
        }
        // SPA fallback for clean reloads if needed
        targetFile = path.join(PUBLIC_DIR, 'index.html');
        if (!fs.existsSync(targetFile)) {
          res.writeHead(404, { 'Cache-Control': 'no-store' });
          res.end('Not found');
          return;
        }
      }

      const ext = path.extname(targetFile).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';
      return await serveFile(req, res, targetFile, contentType);
    } catch (err) {
      const code = err.statusCode || 500;
      sendJson(res, code, { error: err.message || 'Server error' });
    }
  };

  const server = http.createServer(requestHandler);
  server.requestHandler = requestHandler;
  return server;
}

let defaultHandler = null;

export function app(req, res) {
  if (!defaultHandler) {
    defaultHandler = createQuestServer().requestHandler;
  }
  return defaultHandler(req, res);
}

export default app;

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (!process.env.VERCEL && isDirectRun) {
  const PORT = Number(process.env.PORT) || 3000;
  const server = createQuestServer();
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`\n🎄 Hidden Elves Quest Server running!`);
    console.log(`   Local:   http://localhost:${PORT}`);
    const nets = os.networkInterfaces();
    for (const iface of Object.values(nets)) {
      for (const info of iface || []) {
        if (info.family === 'IPv4' && !info.internal) {
          console.log(`   Tablet Wi-Fi URL: http://${info.address}:${PORT}`);
        }
      }
    }
    console.log(`   Teacher PIN: 1225\n`);
  });
}
