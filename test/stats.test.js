
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer } from './helpers.js';

test('today leads count is correct after a server instance starts', async () => {
  const t = await startTestServer({
    // 9:00 AM IST on 22 December 2026.
    clock: () => new Date('2026-12-22T03:30:00.000Z'),
  });

  try {
    // A lead already exists in the shared database.
    t.db.prepare(`
      INSERT INTO leads (name, email, message, created_at)
      VALUES (?, ?, ?, ?)
    `).run(
      'Existing Lead',
      'existing@mail.example',
      'Already submitted',
      '2026-12-21T19:00:00.000Z'
    );

    const res = await t.request('/api/stats');

    assert.equal(res.status, 200);
    assert.equal(res.body.leadsToday, 1);
  } finally {
    await t.close();
  }
});


test('today leads count increases when a new lead is submitted', async () => {
  const t = await startTestServer({
    clock: () => new Date('2026-12-22T03:30:00.000Z'),
  });

  try {
    const before = await t.request('/api/stats');
    assert.equal(before.body.leadsToday, 0);

    const res = await t.request('/api/leads', {
      method: 'POST',
      body: {
        name: 'New Lead',
        email: 'new@mail.example',
        message: 'Interested in your service',
      },
    });

    assert.equal(res.status, 201);

    const after = await t.request('/api/stats');
    assert.equal(after.body.leadsToday, 1);
  } finally {
    await t.close();
  }
});
