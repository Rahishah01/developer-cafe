import 'dotenv/config';
import { ChildProcess, spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http, { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';
import { getApp as getAdminApp, getApps as getAdminApps, initializeApp as initializeAdminApp } from 'firebase-admin/app';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';
import { ensureDjangoReady } from './scripts/ensure-django.mjs';
import { GeminiConfigError, generateToolEntryWithGemini } from './server-tool-ai';

// AI Studio Nginx proxies to port 3000 (while container PORT env may be 8080 for Nginx).
const APP_PORT = Number(process.env.APP_PORT || 3000);
const DJANGO_HOST = '127.0.0.1';
const DJANGO_PORT = 8001;
const INTERNAL_SECRET = crypto.randomBytes(32).toString('hex');
const OWNER_EMAIL = (process.env.OWNER_EMAIL || 'rahishah2023@gmail.com').trim().toLowerCase();

interface FirebaseWebConfig {
  projectId: string;
  appId: string;
  apiKey: string;
  authDomain: string;
  firestoreDatabaseId?: string;
  storageBucket?: string;
  messagingSenderId?: string;
  measurementId?: string;
  oAuthClientId?: string;
  recaptchaSiteKey?: string;
}

function loadFirebaseConfig(): FirebaseWebConfig {
  const configPath = path.join(process.cwd(), 'firebase-applet-config.json');
  const raw = fs.readFileSync(configPath, 'utf8');
  const parsed = JSON.parse(raw) as FirebaseWebConfig;
  if (!parsed.projectId || parsed.projectId === 'remixed-project-id') {
    throw new Error('Firebase is not provisioned. Missing valid firebase-applet-config.json.');
  }
  return parsed;
}

const firebaseConfig = loadFirebaseConfig();
const adminApp = getAdminApps().length
  ? getAdminApp()
  : initializeAdminApp({ projectId: firebaseConfig.projectId });
const adminAuth = getAdminAuth(adminApp);

let djangoReady = false;
let djangoProc: ChildProcess | null = null;
let bootstrapPromise: Promise<void> | null = null;

function waitForDjangoPort(attempts = 60): Promise<void> {
  if (djangoReady) return Promise.resolve();
  return new Promise((resolve) => {
    let tries = 0;
    const check = () => {
      tries += 1;
      const req = http.request(
        { host: DJANGO_HOST, port: DJANGO_PORT, path: '/', method: 'HEAD', timeout: 500 },
        () => {
          djangoReady = true;
          resolve();
        }
      );
      req.on('error', () => {
        if (tries >= attempts) {
          resolve();
        } else {
          setTimeout(check, 200);
        }
      });
      req.end();
    };
    check();
  });
}

async function startDjango(): Promise<void> {
  const pythonBin = await ensureDjangoReady();

  djangoProc = spawn(
    pythonBin,
    ['-u', 'manage.py', 'runserver', `${DJANGO_HOST}:${DJANGO_PORT}`, '--noreload'],
    {
      cwd: process.cwd(),
      env: {
        ...process.env,
        PYTHONUNBUFFERED: '1',
        DEV_CAFE_INTERNAL_SECRET: INTERNAL_SECRET,
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    }
  );

  djangoProc.stdout?.on('data', (chunk: Buffer) => {
    const text = chunk.toString();
    process.stdout.write(text);
    if (text.includes('Starting development server') || text.includes(`:${DJANGO_PORT}`)) {
      djangoReady = true;
    }
  });

  djangoProc.stderr?.on('data', (chunk: Buffer) => {
    process.stderr.write(chunk.toString());
  });

  djangoProc.on('exit', (code) => {
    console.error(`Django server exited with code ${code}`);
    process.exit(code ?? 1);
  });

  await waitForDjangoPort();
}

bootstrapPromise = startDjango().catch((err) => {
  console.error('Failed to start Django:', err);
  process.exit(1);
});

function sendJson(res: ServerResponse, statusCode: number, data: unknown): void {
  const body = JSON.stringify(data);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

async function readJsonBody(req: IncomingMessage, maxBytes = 64 * 1024): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    req.on('data', (chunk: Buffer) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Request body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw) as Record<string, unknown>);
      } catch {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

async function callDjangoInternal(
  internalPath: string,
  method: 'GET' | 'POST',
  body?: unknown
): Promise<{ status: number; data: Record<string, unknown> }> {
  const payload = body !== undefined ? JSON.stringify(body) : undefined;
  return new Promise((resolve, reject) => {
    const headers: Record<string, string> = {
      host: `${DJANGO_HOST}:${DJANGO_PORT}`,
      'X-Internal-Secret': INTERNAL_SECRET,
    };
    if (payload !== undefined) {
      headers['Content-Type'] = 'application/json';
      headers['Content-Length'] = Buffer.byteLength(payload).toString();
    }

    const req = http.request(
      {
        hostname: DJANGO_HOST,
        port: DJANGO_PORT,
        path: internalPath,
        method,
        headers,
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (c: Buffer) => chunks.push(c));
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8');
          try {
            const data = text ? (JSON.parse(text) as Record<string, unknown>) : {};
            resolve({ status: res.statusCode || 500, data });
          } catch {
            resolve({ status: res.statusCode || 500, data: { error: text || 'Unexpected response' } });
          }
        });
      }
    );
    req.on('error', reject);
    if (payload !== undefined) {
      req.write(payload);
    }
    req.end();
  });
}

interface VerifiedCaller {
  authenticated: boolean;
  uid: string;
  email: string;
  emailVerified: boolean;
  name: string;
  isOwner: boolean;
}

async function verifyFirebaseBearer(req: IncomingMessage): Promise<VerifiedCaller> {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return { authenticated: false, uid: '', email: '', emailVerified: false, name: '', isOwner: false };
  }
  const idToken = authHeader.slice(7).trim();
  if (!idToken) {
    return { authenticated: false, uid: '', email: '', emailVerified: false, name: '', isOwner: false };
  }

  try {
    const decoded = await adminAuth.verifyIdToken(idToken);
    const email = String(decoded.email || '').trim().toLowerCase();
    const emailVerified = Boolean(decoded.email_verified);
    const name = String(decoded.name || '').trim() || (email ? email.split('@')[0] : 'Visitor');
    const isOwner = Boolean(email && emailVerified && email === OWNER_EMAIL);
    return {
      authenticated: true,
      uid: decoded.uid,
      email,
      emailVerified,
      name,
      isOwner,
    };
  } catch {
    return { authenticated: false, uid: '', email: '', emailVerified: false, name: '', isOwner: false };
  }
}

async function handleAdminRoutes(req: IncomingMessage, res: ServerResponse, pathname: string): Promise<boolean> {
  const method = (req.method || 'GET').toUpperCase();
  const caller = await verifyFirebaseBearer(req);

  if (pathname === '/api/admin/status/' && method === 'GET') {
    sendJson(res, 200, {
      authenticated: caller.authenticated,
      is_owner: caller.isOwner,
      email: caller.email,
    });
    return true;
  }

  if (!caller.authenticated) {
    sendJson(res, 401, { error: 'Please sign in with your owner Google account.' });
    return true;
  }
  if (!caller.isOwner) {
    sendJson(res, 403, { error: 'Only the site owner can view or review tool requests.' });
    return true;
  }

  if (pathname === '/api/admin/requests/' && method === 'GET') {
    const listRes = await callDjangoInternal('/api/internal/requests/', 'GET');
    sendJson(res, listRes.status, listRes.data);
    return true;
  }

  const acceptMatch = pathname.match(/^\/api\/admin\/requests\/(\d+)\/accept\/$/);
  if (acceptMatch && method === 'POST') {
    const reqId = Number(acceptMatch[1]);
    const reqDetail = await callDjangoInternal(`/api/internal/requests/${reqId}/`, 'GET');
    if (reqDetail.status !== 200) {
      sendJson(res, reqDetail.status, reqDetail.data);
      return true;
    }

    const queryName = String(reqDetail.data.query_name || '').trim();
    const requesterNote = String(reqDetail.data.requester_note || '').trim();
    if (!queryName) {
      sendJson(res, 400, { error: 'Invalid tool request name.' });
      return true;
    }

    let generation;
    try {
      generation = await generateToolEntryWithGemini(queryName, requesterNote);
    } catch (err) {
      if (err instanceof GeminiConfigError) {
        sendJson(res, err.statusCode, { error: err.message });
        return true;
      }
      sendJson(res, 502, {
        error: err instanceof Error ? err.message : 'Unable to reach Gemini AI service.',
      });
      return true;
    }

    if (!generation.valid) {
      sendJson(res, 422, {
        is_valid_tool: false,
        error: generation.reason,
      });
      return true;
    }

    const approveRes = await callDjangoInternal(
      `/api/internal/requests/${reqId}/approve/`,
      'POST',
      { tool: generation.tool }
    );
    sendJson(res, approveRes.status, approveRes.data);
    return true;
  }

  const declineMatch = pathname.match(/^\/api\/admin\/requests\/(\d+)\/decline\/$/);
  if (declineMatch && method === 'POST') {
    let body: Record<string, unknown> = {};
    try {
      body = await readJsonBody(req);
    } catch {
      body = {};
    }

    const reqId = Number(declineMatch[1]);
    const declineRes = await callDjangoInternal(`/api/internal/requests/${reqId}/decline/`, 'POST', {
      reason: String(body.reason || '').trim().slice(0, 240),
    });
    sendJson(res, declineRes.status, declineRes.data);
    return true;
  }

  return false;
}

const server = http.createServer(async (req, res) => {
  if (!djangoReady && bootstrapPromise) {
    await bootstrapPromise;
  }

  const rawUrl = req.url || '/';
  const pathname = rawUrl.split('?')[0];
  const method = (req.method || 'GET').toUpperCase();

  // Block external callers from accessing Django internal endpoints directly.
  if (pathname.startsWith('/api/internal/')) {
    sendJson(res, 403, { error: 'Forbidden' });
    return;
  }

  // Serve public Firebase web SDK configuration cleanly for browser sign-in
  if (pathname === '/firebase-applet-config.json' && method === 'GET') {
    sendJson(res, 200, firebaseConfig);
    return;
  }

  // Return verified caller identity & owner flag (never expose pending_count to non-owners)
  if (pathname === '/api/auth/session/' && method === 'GET') {
    const caller = await verifyFirebaseBearer(req);
    if (!caller.authenticated) {
      sendJson(res, 200, { authenticated: false, is_owner: false });
      return;
    }
    let pendingCount = 0;
    if (caller.isOwner) {
      const countRes = await callDjangoInternal('/api/requests/pending-count/', 'GET');
      if (countRes.status === 200) {
        pendingCount = Number(countRes.data.pending_count || 0);
      }
    }
    sendJson(res, 200, {
      authenticated: true,
      uid: caller.uid,
      email: caller.email,
      name: caller.name,
      is_owner: caller.isOwner,
      ...(caller.isOwner ? { pending_count: pendingCount } : {}),
    });
    return;
  }

  // Require verified Google sign-in for submitting tool requests
  if (pathname === '/api/requests/' && method === 'POST') {
    const caller = await verifyFirebaseBearer(req);
    if (!caller.authenticated || !caller.email) {
      sendJson(res, 401, { error: 'Please sign in with Google to submit a tool request.' });
      return;
    }

    let body: Record<string, unknown>;
    try {
      body = await readJsonBody(req);
    } catch (err) {
      sendJson(res, 400, { error: err instanceof Error ? err.message : 'Invalid JSON payload' });
      return;
    }

    const createRes = await callDjangoInternal('/api/internal/requests/create/', 'POST', {
      query_name: String(body.query_name || '').trim(),
      requester_note: String(body.requester_note || '').trim(),
      requester_uid: caller.uid,
      requester_email: caller.email,
      requester_name: caller.name,
    });
    sendJson(res, createRes.status, createRes.data);
    return;
  }

  if (pathname.startsWith('/api/admin/')) {
    try {
      const handled = await handleAdminRoutes(req, res, pathname);
      if (handled) return;
    } catch (err) {
      sendJson(res, 500, {
        error: err instanceof Error ? err.message : 'Admin request failed',
      });
      return;
    }
  }

  const proxyHeaders: Record<string, string | string[] | undefined> = {
    ...req.headers,
    host: `${DJANGO_HOST}:${DJANGO_PORT}`,
  };
  delete proxyHeaders['x-internal-secret'];

  const proxyReq = http.request(
    {
      hostname: DJANGO_HOST,
      port: DJANGO_PORT,
      path: rawUrl,
      method: req.method,
      headers: proxyHeaders,
    },
    (proxyRes) => {
      res.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
      proxyRes.pipe(res, { end: true });
    }
  );

  proxyReq.on('error', (err) => {
    if (!res.headersSent) {
      res.writeHead(502, { 'Content-Type': 'text/plain' });
    }
    res.end(`Django upstream unavailable: ${err.message}`);
  });

  req.pipe(proxyReq, { end: true });
});

server.listen(APP_PORT, '0.0.0.0', () => {
  console.log(`Developer Café proxy listening on http://0.0.0.0:${APP_PORT}`);
});

function shutdown() {
  djangoProc?.kill('SIGTERM');
  server.close(() => process.exit(0));
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
