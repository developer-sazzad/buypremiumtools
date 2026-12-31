import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import app from '../src/app.js';
import { resolveEffectivePrice } from '../src/services/pricingService.js';
import { slugify, generateOrderNumber, getPagination } from '../src/utils/response.js';

function startTestServer() {
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

test('resolveEffectivePrice returns sale price when lower than regular price', () => {
  assert.equal(resolveEffectivePrice(3500, 1450), 1450);
  assert.equal(resolveEffectivePrice(2000, null), 2000);
  assert.equal(resolveEffectivePrice(2000, 2500), 2000);
});

test('response utility helpers work accurately', () => {
  assert.equal(slugify('Google Gemini Pro AI (2TB)!'), 'google-gemini-pro-ai-2tb');
  assert.match(generateOrderNumber(), /^BPT-\d{8}-[A-Z0-9]{5}$/);
  assert.deepEqual(getPagination({ page: '2', limit: '20' }), { page: 2, limit: 20, from: 20, to: 39 });
});

test('GET /health responds 200 with readiness metadata', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const res = await fetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.status, 'ok');
  } finally {
    server.close();
  }
});

test('Protected endpoints reject unauthenticated requests with 401', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const endpoints = ['/api/auth/me', '/api/orders', '/api/downloads', '/api/admin/overview'];
    for (const ep of endpoints) {
      const res = await fetch(`${baseUrl}${ep}`);
      assert.equal(res.status, 401, `Expected 401 for ${ep}`);
    }
  } finally {
    server.close();
  }
});

test('Unknown routes return structured 404 JSON', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const res = await fetch(`${baseUrl}/api/does-not-exist`);
    assert.equal(res.status, 404);
    const body = await res.json();
    assert.equal(body.success, false);
  } finally {
    server.close();
  }
});
