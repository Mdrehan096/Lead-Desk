import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, addUser } from './helpers.js';

test('health check responds', async () => {
  const t = await startTestServer();
  const res = await t.request('/api/health');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { ok: true });
  await t.close();
});

test('enquiry form creates a lead and sends a thank-you email', async () => {
   const t = await startTestServer({
  clock: () => new Date(),
});
  const res = await t.request('/api/leads', {
    method: 'POST',
    body: { name: 'Test Person', email: 'test@mail.example', message: 'Hello' },
  });
  assert.equal(res.status, 201);
  assert.equal(t.db.prepare('SELECT COUNT(*) AS n FROM leads').get().n, 1);
  assert.equal(t.db.prepare('SELECT COUNT(*) AS n FROM outbox').get().n, 1);
  await t.close();
});

test('enquiry form rejects a missing email', async () => {
  const t = await startTestServer();
  const res = await t.request('/api/leads', { method: 'POST', body: { name: 'A', message: 'Hi' } });
  assert.equal(res.status, 400);
  await t.close();
});

test('admin can list leads', async () => {
  const t = await startTestServer();
  addUser(t.db, { id: 1, role: 'admin', team: 'sales' });
  await t.request('/api/leads', { method: 'POST', body: { name: 'A', email: 'a@mail.example', message: 'Hi' } });
  const res = await t.request('/api/leads', { userId: 1 });
  assert.equal(res.status, 200);
  assert.equal(res.body.length, 1);
  await t.close();
});



test('duplicate submissions create only one lead and one thank-you email', async () => {
  const t = await startTestServer();

  try {
    const submission = {
      name: 'Test Person',
      email: 'test@mail.example',
      message: 'Hello',
      submission_id: 'same-submission-123',
    };

    const responses = await Promise.all([
  t.request('/api/leads', {
    method: 'POST',
    body: submission,
  }),
  t.request('/api/leads', {
    method: 'POST',
    body: submission,
  }),
]);

assert.ok(responses.every(res => [200, 201].includes(res.status)));
assert.equal(responses[0].body.id, responses[1].body.id);

    const leads = t.db.prepare(
      'SELECT COUNT(*) AS n FROM leads'
    ).get().n;

    const emails = t.db.prepare(
      'SELECT COUNT(*) AS n FROM outbox'
    ).get().n;

    assert.equal(leads, 1);
    assert.equal(emails, 1);
  } finally {
    await t.close();
  }
});