// Voice Wizards server: serves the game and relays microphone audio to
// Inworld streaming speech-to-text (browsers can't send Inworld's auth header).
//
//   npm install && npm start  ->  http://localhost:3000
//
// Inworld is optional. To enable it, put your key in a .env file next to this one:
//   INWORLD_API_KEY=<the Base64 key copied from the Inworld Portal>
import http from 'node:http';
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';
import { INCANTATIONS } from './public/commands.js';

const DIR = path.dirname(fileURLToPath(import.meta.url));
if (existsSync(path.join(DIR, '.env'))) process.loadEnvFile(path.join(DIR, '.env'));

const PORT = Number(process.env.PORT) || 3000;
const ROOT = path.join(DIR, 'public');
const INWORLD_KEY = (process.env.INWORLD_API_KEY || '').trim();
const INWORLD_URL = 'wss://api.inworld.ai/stt/v1/transcribe:streamBidirectional';
const SAMPLE_RATE = 16000;

// Words to bias recognition toward: every incantation plus the core English commands.
// Inworld treats these as a soft hint; a short list works best (max 100).
const PROMPT_SETS = {
  full: [
    ...INCANTATIONS.flatMap((i) => [i.words, ...i.alt]),
    'pulse', 'fireball', 'cascade', 'barrier', 'jump', 'down', 'left', 'right', 'stop', 'restart',
  ],
  main: INCANTATIONS.map((i) => i.words),
  off: [],
};
const PROMPTS = (PROMPT_SETS[process.env.STT_PROMPTS] || PROMPT_SETS.main)
  .filter((w, i, a) => a.indexOf(w) === i).slice(0, 100);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

const server = http.createServer(async (req, res) => {
  const urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (urlPath === '/api/config') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ inworld: !!INWORLD_KEY }));
    return;
  }
  try {
    const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
    const file = path.resolve(ROOT, rel);
    if (!file.startsWith(ROOT + path.sep)) {
      res.writeHead(403).end('Forbidden');
      return;
    }
    const data = await fs.readFile(file);
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(file)] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
    });
    res.end(data);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found');
  }
});

// ---------------------------------------------------------------------
// /stt  browser <-> server <-> Inworld relay
// Browser sends raw 16 kHz mono PCM16 binary frames; we forward Inworld's
// JSON results ({ result: { transcription: { transcript, isFinal } } }) back.
// ---------------------------------------------------------------------
const wss = new WebSocketServer({ noServer: true });

server.on('upgrade', (req, socket, head) => {
  if (new URL(req.url, 'http://x').pathname !== '/stt') { socket.destroy(); return; }
  wss.handleUpgrade(req, socket, head, (client) => bridge(client));
});

function sendJson(ws, obj) {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(obj));
}

function bridge(client) {
  if (!INWORLD_KEY) {
    sendJson(client, { error: { message: 'INWORLD_API_KEY is not set on the server (.env)' } });
    client.close();
    return;
  }

  const upstream = new WebSocket(INWORLD_URL, { headers: { Authorization: `Basic ${INWORLD_KEY}` } });
  const pending = [];
  let ready = false;

  upstream.on('open', () => {
    upstream.send(JSON.stringify({
      transcribeConfig: {
        modelId: 'inworld/inworld-stt-1',
        audioEncoding: 'LINEAR16',
        sampleRateHertz: SAMPLE_RATE,
        numberOfChannels: 1,
        language: 'en',
        ...(PROMPTS.length ? { prompts: PROMPTS } : {}),
      },
      audioProtocol: 'BINARY',
    }));
    ready = true;
    for (const chunk of pending.splice(0)) upstream.send(chunk, { binary: true });
    sendJson(client, { status: 'ready' });
  });

  upstream.on('message', (data, isBinary) => {
    if (!isBinary && client.readyState === WebSocket.OPEN) client.send(data.toString());
  });

  // Auth / handshake failures arrive as an HTTP response, not an error frame.
  upstream.on('unexpected-response', (_req, res) => {
    const msg = res.statusCode === 401 || res.statusCode === 403
      ? `Inworld rejected the API key (HTTP ${res.statusCode})`
      : `Inworld connection failed (HTTP ${res.statusCode})`;
    console.error(msg);
    sendJson(client, { error: { message: msg } });
    client.close();
    upstream.terminate();
  });

  upstream.on('error', (err) => {
    console.error('Inworld STT error:', err.message);
    sendJson(client, { error: { message: `Inworld connection error: ${err.message}` } });
    client.close();
  });

  upstream.on('close', (code, reason) => {
    if (code !== 1000 && client.readyState === WebSocket.OPEN) {
      sendJson(client, { error: { message: `Inworld closed the stream (${code}${reason.length ? `: ${reason}` : ''})` } });
    }
    client.close();
  });

  client.on('message', (data, isBinary) => {
    if (!isBinary) return;
    if (ready && upstream.readyState === WebSocket.OPEN) upstream.send(data, { binary: true });
    else if (pending.length < 50) pending.push(data); // ~2.5 s of audio while connecting
  });

  client.on('close', () => {
    if (upstream.readyState === WebSocket.OPEN) {
      upstream.send(JSON.stringify({ closeStream: {} }));
      setTimeout(() => upstream.close(1000), 1500);
    } else {
      upstream.terminate();
    }
  });
}

server.listen(PORT, () => {
  console.log(`Voice Wizards running at http://localhost:${PORT}`);
  console.log(INWORLD_KEY ? 'Inworld speech-to-text: enabled' : 'Inworld speech-to-text: off (set INWORLD_API_KEY in .env)');
});
