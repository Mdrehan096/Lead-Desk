
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer } from './helpers.js';

test('daily digest includes leads submitted shortly after midnight IST', async () => {
  // Simulate the UTC timezone used by the production runtime.
  const previousTZ = process.env.TZ;
  process.env.TZ = 'UTC';

  const t = await startTestServer({
    // 9:00 AM IST on 22 December 2026.
    clock: () => new Date('2026-12-22T03:30:00.000Z'),
  });

  try {
    // This lead was submitted at 12:30 AM IST on 21 December.
    t.db.prepare(`
      INSERT INTO leads (name, email, message, created_at)
      VALUES (?, ?, ?, ?)
    `).run(
      'Late Night Lead',
      'late@mail.example',
      'Submitted after midnight',
      '2026-12-20T19:00:00.000Z'
    );

    const res = await t.request('/api/internal/digest', {
      method: 'POST',
    });

    assert.equal(res.status, 200);
    assert.equal(res.body.date, '2026-12-21');

    // The late-night lead must appear in yesterday's digest.
    assert.equal(res.body.count, 1);
  } finally {
    await t.close();

    if (previousTZ === undefined) {
      delete process.env.TZ;
    } else {
      process.env.TZ = previousTZ;
    }
  }
});
