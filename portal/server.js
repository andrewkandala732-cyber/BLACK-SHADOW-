import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createPairingRequest, getPairingRequest } from '../lib/pairing.js';
import { isValidPhone, normalizePhone } from '../lib/utils.js';

const root = path.dirname(fileURLToPath(import.meta.url));
const page = await readFile(path.join(root, 'index.html'));
const maxBodyBytes = 16 * 1024;

function send(res, status, body, contentType) {
  res.writeHead(status, {
    'Content-Type': contentType,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'",
  });
  res.end(body);
}

function sendJson(res, status, body) {
  send(res, status, JSON.stringify(body), 'application/json; charset=utf-8');
}

async function readJsonBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBodyBytes) throw new RangeError('Request body is too large.');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

function requestIp(req) {
  const forwardedFor = req.headers['x-forwarded-for'];
  return String(forwardedFor || req.socket.remoteAddress || 'unknown')
    .split(',')
    .at(-1)
    .trim()
    .slice(0, 100);
}

async function handlePairRequest(req, res, createRequest, getRequest) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, { error: 'Use POST for pairing requests.' });
    return;
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch (error) {
    const status = error instanceof RangeError ? 413 : 400;
    sendJson(res, status, {
      error: status === 413 ? error.message : 'Request body must be valid JSON.',
    });
    return;
  }

  if (body.action === 'create') {
    const phone = normalizePhone(body.phone);
    if (!isValidPhone(phone)) {
      sendJson(res, 400, { error: 'Enter a valid international phone number.' });
      return;
    }

    try {
      const request = createRequest(phone, requestIp(req));
      sendJson(res, 201, request);
    } catch (error) {
      if (error?.message === 'PHONE_RATE_LIMIT' || error?.message === 'IP_RATE_LIMIT') {
        sendJson(res, 429, { error: 'Too many requests. Try again in 15 minutes.' });
        return;
      }
      if (error?.message === 'SERVICE_BUSY') {
        sendJson(res, 503, { error: 'Pairing service is busy. Try again shortly.' });
        return;
      }
      if (error?.message === 'INVALID_PHONE') {
        sendJson(res, 400, { error: 'Enter a valid international phone number.' });
        return;
      }
      console.error('[portal] pairing request failed:', error?.message);
      sendJson(res, 503, { error: 'Pairing service is temporarily unavailable.' });
    }
    return;
  }

  if (body.action === 'status') {
    const request = getRequest(body.id, body.token);
    if (!request) {
      sendJson(res, 404, { error: 'Pairing request not found or expired.' });
      return;
    }
    const messages = {
      pending: 'Request received. Waiting for the WhatsApp worker…',
      code_ready: 'Your pairing code is ready.',
      paired: 'WhatsApp linked successfully.',
      failed: request.error || 'WhatsApp could not create the pairing code.',
      expired: 'This pairing request expired. Please start again.',
    };
    sendJson(res, 200, {
      status: request.status,
      message: messages[request.status] || 'Pairing request is being processed.',
      code: request.code,
    });
    return;
  }

  sendJson(res, 400, { error: 'Unknown pairing action.' });
}

export function createPortalServer({
  createRequest = createPairingRequest,
  getRequest = getPairingRequest,
} = {}) {
  return createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://localhost');
    if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
      send(res, 200, page, 'text/html; charset=utf-8');
      return;
    }
    if (req.method === 'GET' && url.pathname === '/healthz') {
      send(res, 200, 'ok', 'text/plain; charset=utf-8');
      return;
    }
    if (url.pathname === '/api/pair') {
      await handlePairRequest(req, res, createRequest, getRequest);
      return;
    }
    send(res, 404, 'Not found', 'text/plain; charset=utf-8');
  });
}

export function startPortalServer() {
  const port = Number(process.env.PORT || 3000);
  const server = createPortalServer();
  server.listen(port, '0.0.0.0', () => {
    console.log(`[portal] pairing site listening on port ${port}`);
  });
  return server;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  startPortalServer();
}
