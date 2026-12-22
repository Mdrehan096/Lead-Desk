
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, addUser } from './helpers.js';

test('leads list does not execute separate owner and notes queries for every lead', async () => {
  const t = await startTestServer();

  try {
    addUser(t.db, { id: 1, role: 'admin', team: 'sales' });

    // Create three leads.
    for (let i = 1; i <= 3; i++) {
      t.db.prepare(`
        INSERT INTO leads (name, email, message, owner_id)
        VALUES (?, ?, ?, ?)
      `).run(`Lead ${i}`, `lead${i}@mail.example`, 'Hello', 1);
    }

    // Add a note to the first lead.
    t.db.prepare(`
      INSERT INTO notes (lead_id, author_id, body, content)
      VALUES (?, ?, ?, ?)
    `).run(1, 1, 'Follow up', 'Follow up');

    // Count separate owner and notes queries during the API request.
    const originalPrepare = t.db.prepare.bind(t.db);
    let extraQueries = 0;

    t.db.prepare = (sql) => {
      if (
        sql.includes('SELECT name FROM users WHERE id = ?') ||
        sql.includes('SELECT COUNT(*) AS count FROM notes WHERE lead_id = ?')
      ) {
        extraQueries++;
      }

      return originalPrepare(sql);
    };

    const res = await t.request('/api/leads', { userId: 1 });

    assert.equal(res.status, 200);
    assert.equal(res.body.length, 3);
    assert.equal(res.body[0].owner_name, 'User 1');
    assert.equal(res.body.find((lead) => lead.id === 1).notes_count, 1);

    // The optimized endpoint should not run per-lead queries.
    assert.equal(extraQueries, 0);
  } finally {
    await t.close();
  }
});
