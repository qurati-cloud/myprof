import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { academyAdmin } from '../worker/src/academy-admin.js';

test('Worker grants and revokes free access with a durable audit trail', async () => {
  const db = new DatabaseSync(':memory:');
  try {
    db.exec(readFileSync(new URL('../worker/schema.sql', import.meta.url), 'utf8'));
    const migration = readFileSync(new URL('../worker/academy-migration.sql', import.meta.url), 'utf8');
    db.exec(migration);
    db.exec(migration);
    db.exec("INSERT INTO academy_users (id, role) VALUES ('student', 'student'), ('owner', 'owner')");

    const env = {
      DB: {
        prepare(sql) {
          return {
            bind(...args) {
              return () => ({ meta: db.prepare(sql).run(...args) });
            },
          };
        },
        async batch(statements) {
          db.exec('BEGIN');
          try {
            const results = statements.map(statement => statement());
            db.exec('COMMIT');
            return results;
          } catch (error) {
            db.exec('ROLLBACK');
            throw error;
          }
        },
      },
    };
    const send = (path, body, actor = { id: 'site-admin' }, firstParty = true) => {
      const request = new Request('https://myprof.example/api/admin/academy/' + path, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      return academyAdmin(request, env, actor, (_request, _env, data, status) =>
        Response.json(data, { status }), req => req.json(), () => firstParty);
    };
    const body = { userId: 'student', scope: { language: 'ar', level: 1, endsAt: null } };
    assert.equal((await send('free-grants', body, null)).status, 401);
    assert.equal((await send('free-grants', body, undefined, false)).status, 403);
    assert.equal((await send('free-grants', { ...body, userId: 'owner' })).status, 404);
    const created = await send('free-grants', body);
    assert.equal(created.status, 201);
    const { id } = await created.json();
    assert.deepEqual({ ...db.prepare('SELECT language, level, status FROM academy_grants WHERE id=?').get(id) },
      { language: 'ar', level: 1, status: 'active' });
    assert.equal((await send('revoke-free', { grantId: id })).status, 200);
    assert.equal((await send('revoke-free', { grantId: id })).status, 404);
    assert.equal(db.prepare('SELECT status FROM academy_grants WHERE id=?').get(id).status, 'revoked');
    assert.deepEqual(db.prepare('SELECT action FROM academy_audit WHERE grant_id=? ORDER BY rowid')
      .all(id).map(row => row.action), ['grantFree', 'revokeFree']);
  } finally {
    db.close();
  }
});
