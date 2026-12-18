import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createPortalServer } from '../server.js';

async function startServer(t, options) {
  const server = createPortalServer(options);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const address = server.address();
  return `http://127.0.0.1:${address.port}`;
}

test('pairing service serves its page and health check', async (t) => {
  const baseUrl = await startServer(t);
  const page = await fetch(baseUrl);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /Link WhatsApp/);

  const health = await fetch(`${baseUrl}/healthz`);
  assert.equal(health.status, 200);
  assert.equal(await health.text(), 'ok');
});

test('creates a pairing request and returns its authenticated status', async (t) => {
  let created;
  const baseUrl = await startServer(t, {
    createRequest: (phone, ip) => {
      created = { phone, ip };
      return { id: 'request-id', token: 'private-token' };
    },
    getRequest: (id, token) => id === 'request-id' && token === 'private-token'
      ? { status: 'code_ready', code: '1234-5678' }
      : null,
  });

  const response = await fetch(`${baseUrl}/api/pair`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'create', phone: '+254 712 345 678' }),
  });
  assert.equal(response.status, 201);
  const request = await response.json();
  assert.deepEqual(request, { id: 'request-id', token: 'private-token' });
  assert.equal(created.phone, '254712345678');
  assert.equal(created.ip, '127.0.0.1');

  const status = await fetch(`${baseUrl}/api/pair`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'status', ...request }),
  });
  assert.equal(status.status, 200);
  assert.equal((await status.json()).code, '1234-5678');
});

test('rejects invalid numbers and unauthorized status requests', async (t) => {
  const baseUrl = await startServer(t, {
    createRequest: () => assert.fail('invalid number must not create a request'),
    getRequest: () => null,
  });
  const invalid = await fetch(`${baseUrl}/api/pair`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'create', phone: '123' }),
  });
  assert.equal(invalid.status, 400);

  const status = await fetch(`${baseUrl}/api/pair`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'status', id: 'request-id', token: 'wrong-token' }),
  });
  assert.equal(status.status, 404);
});

test('enforces pairing limits and malformed request handling', async (t) => {
  const baseUrl = await startServer(t, {
    createRequest: () => {
      throw new Error('IP_RATE_LIMIT');
    },
  });
  const limited = await fetch(`${baseUrl}/api/pair`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'create', phone: '254712345678' }),
  });
  assert.equal(limited.status, 429);

  const malformed = await fetch(`${baseUrl}/api/pair`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{',
  });
  assert.equal(malformed.status, 400);
});
