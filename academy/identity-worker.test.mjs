import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
import { academyIdentity, issueAcademyInvitation } from '../worker/src/academy-identity.js';
import { startAcademyTrial, trialIsPublished, trialStatus } from '../worker/src/academy-trial.js';

test('invited member activates once, signs in, and sees current role and grants', async () => {
  const sqlite = new DatabaseSync(':memory:');
  try {
    for (const file of ['academy-migration.sql','academy-identity-migration.sql','academy-identity-migration.sql']) {
      sqlite.exec(readFileSync(new URL('../worker/' + file, import.meta.url), 'utf8'));
    }
    const db = {
      prepare(sql) {
        return { bind(...args) {
          return {
            first: async () => sqlite.prepare(sql).get(...args),
            all: async () => ({results:sqlite.prepare(sql).all(...args)}),
            run: () => ({meta:sqlite.prepare(sql).run(...args)})
          };
        }};
      },
      async batch(statements) {
        sqlite.exec('BEGIN');
        try {
          const results = statements.map(statement => statement.run());
          sqlite.exec('COMMIT');
          return results;
        } catch (error) {
          sqlite.exec('ROLLBACK');
          throw error;
        }
      }
    };
    const userId = 'member@example.invalid';
    sqlite.prepare("INSERT INTO academy_users (id,role) VALUES (?,'student')").run(userId);
    const origin = 'https://academy.example.invalid';
    const sha256 = value => createHash('sha256').update(value).digest('hex');
    const helpers = {
      trialPlan: JSON.parse(readFileSync(new URL('./trial-plan.json', import.meta.url), 'utf8')),
      curriculum: JSON.parse(readFileSync(new URL('./curriculum.json', import.meta.url), 'utf8')),
      json: (_request, _env, data, status, headers) => Response.json(data, {status, headers}),
      readJson: request => request.json(),
      isFirstParty: request => request.headers.get('Origin') === origin,
      sha256,
      getCookie: request => request.headers.get('Cookie')?.split('=')[1],
      randomToken: (() => { let n = 0; return () => String(++n).padStart(43, 'a'); })(),
      hashPassword: async (password, salt = 'f'.repeat(32)) => ({salt, hash:sha256(salt + password)})
    };
    const makeRequest = (path, data, cookie, firstParty = true) => new Request(origin + path, {
      method:data === undefined ? 'GET' : 'POST',
      headers:{...(firstParty ? {Origin:origin} : {}), ...(cookie ? {Cookie:cookie} : {})},
      body:data === undefined ? undefined : JSON.stringify(data)
    });
    const env = {DB:db};
    const call = (path, data, cookie, firstParty) => academyIdentity(makeRequest('/api/academy/' + path, data, cookie, firstParty), env, helpers);
    const invite = () => issueAcademyInvitation(makeRequest('/api/admin/academy/invitations', {id:userId}), env, {id:'site-admin'}, helpers);
    const first = new URL((await (await invite()).json()).url).hash.slice(1);
    const second = new URL((await (await invite()).json()).url).hash.slice(1);
    const password = 'test password 123';
    assert.equal((await call('activate',{token:first,password})).status, 404);
    assert.equal((await call('activate',{token:second,password}, null, false)).status, 403);
    assert.equal((await call('activate',{token:second,password})).status, 201);
    assert.equal((await call('activate',{token:second,password})).status, 404);
    assert.equal((await invite()).status, 409);
    assert.equal((await call('login',{email:userId,password:'wrong'})).status, 401);
    const login = await call('login',{email:userId,password});
    assert.equal(login.status, 200);
    assert.match(login.headers.get('set-cookie'), /HttpOnly; Secure; SameSite=Strict/);
    const cookie = login.headers.get('set-cookie').split(';')[0];
    assert.equal((await call('me')).status, 401);
    sqlite.prepare("UPDATE academy_users SET role='teacher' WHERE id=?").run(userId);
    sqlite.prepare("INSERT INTO academy_grants VALUES ('grant',?,'free','active',0,NULL,'ar',1,NULL)").run(userId);
    const account = await (await call('me',undefined,cookie)).json();
    assert.equal(account.member.role, 'teacher');
    assert.equal(account.grants[0].language, 'ar');
    sqlite.prepare("UPDATE academy_grants SET status='revoked' WHERE id='grant'").run();
    assert.deepEqual((await (await call('me',undefined,cookie)).json()).grants, []);
    assert.equal((await call('trial',{},cookie)).status, 409);
    assert.equal((await call('trial',{})).status, 401);
    assert.equal((await call('trial',{},cookie,false)).status, 403);
    assert.equal(account.trial.state, 'unavailable');

    const plan = {status:'approved', tracks:['adult','child'], targetLanguage:'ar', days:3};
    const approved = {reviewStatus:'approved',published:true,trialEligible:true,level:1};
    assert.equal(trialIsPublished(plan,{lessons:[{...approved,track:'adult'}]}),false);
    assert.equal(trialIsPublished(plan,{lessons:[{...approved,track:'adult'},{...approved,track:'child'}]}),true);
    const sessionHash = sha256(cookie.split('=')[1]);
    const now = Date.now();
    assert.equal(await startAcademyTrial(db,sessionHash,now,plan),null);
    sqlite.prepare("UPDATE academy_users SET role='student' WHERE id=?").run(userId);
    const trial = await startAcademyTrial(db,sessionHash,now,plan);
    assert.equal(trial.endsAt,now + 3 * 86400000);
    assert.equal(await startAcademyTrial(db,sessionHash,now + 1,plan),null);
    const loggedIn = await (await call('me',undefined,cookie)).json();
    assert.equal(loggedIn.trial.state,'active');
    assert.equal(loggedIn.grants[0].level,1);
    assert.equal(loggedIn.grants[0].language,'ar');
    assert.equal((await trialStatus(db,{id:userId,role:'student'},trial.endsAt,plan,true)).state,'ended');
    assert.equal(sqlite.prepare("SELECT count(*) AS n FROM academy_audit WHERE action='startTrial'").get().n,1);
    assert.equal((await call('logout',{},cookie)).status, 200);
    assert.equal((await call('me',undefined,cookie)).status, 401);
  } finally {
    sqlite.close();
  }
});
