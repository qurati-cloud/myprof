import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
import { academyIdentity, issueAcademyInvitation } from '../worker/src/academy-identity.js';
import { trialIsPublished, trialStatus } from '../worker/src/academy-trial.js';

test('invited member activates once, signs in, and sees current role and grants', async () => {
  const sqlite = new DatabaseSync(':memory:');
  try {
    for (const file of ['academy-migration.sql','academy-identity-migration.sql','academy-identity-migration.sql','academy-email-migration.sql']) {
      sqlite.exec(readFileSync(new URL('../worker/' + file, import.meta.url), 'utf8'));
    }
    const db = {
      prepare(sql) {
        return { all: async () => ({results:sqlite.prepare(sql).all()}), bind(...args) {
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
      trialPlan: { ...JSON.parse(readFileSync(new URL('./trial-plan.json', import.meta.url), 'utf8')), status:'draft' },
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

    const plan = JSON.parse(readFileSync(new URL('./trial-plan.json', import.meta.url), 'utf8'));
    assert.equal(trialIsPublished(plan, {...helpers.curriculum, unitAssessments:[]}),false);
    assert.equal(trialIsPublished(plan,helpers.curriculum),true);
    helpers.trialPlan = plan;
    assert.equal((await call('trial',{},cookie)).status, 409);
    sqlite.prepare("UPDATE academy_users SET role='student' WHERE id=?").run(userId);
    const time = Date.now();
    const started = await call('trial',{},cookie);
    assert.equal(started.status,201);
    const {trial} = await started.json();
    assert(trial.endsAt >= time + plan.days * 86400000);
    assert(trial.endsAt <= Date.now() + plan.days * 86400000);
    assert.equal((await call('trial',{},cookie)).status,409);
    const loggedIn = await (await call('me',undefined,cookie)).json();
    assert.equal(loggedIn.trial.state,'active');
    assert.equal(loggedIn.grants[0].level,1);
    assert.equal(loggedIn.grants[0].language,'ar');
    assert.equal((await trialStatus(db,{id:userId,role:'student'},trial.endsAt,plan,true)).state,'ended');
    assert.equal(sqlite.prepare("SELECT count(*) AS n FROM academy_audit WHERE action='startTrial'").get().n,1);
    assert.equal((await call('logout',{},cookie)).status, 200);
    assert.equal((await call('me',undefined,cookie)).status, 401);

    assert.deepEqual(await (await call('email-status')).json(), {enabled:false});
    const email = 'new-member@example.invalid';
    assert.equal((await call('register',{email})).status,503);
    const sent = [];
    Object.assign(env, {
      ACADEMY_RESEND_KEY:'mock-key',
      ACADEMY_EMAIL_FROM:'academy@example.invalid',
      ACADEMY_EMAIL_FETCH:async (_url, options) => {
        sent.push(JSON.parse(options.body));
        return new Response('{}',{status:200});
      },
    });
    assert.deepEqual(await (await call('email-status')).json(), {enabled:true});
    assert.equal((await call('register',{email},undefined,false)).status,403);
    assert.equal((await call('register',{email,role:'admin'})).status,202);
    assert.equal((await call('register',{email})).status,202);
    assert.equal(sent.length,1);
    assert.equal(sent[0].to[0],email);
    assert.equal(sqlite.prepare('SELECT id FROM academy_users WHERE id=?').get(email),undefined);
    const mailToken = () => new URL(sent.at(-1).text.split('\n')[1]).hash.slice(7);
    const registerToken = mailToken();
    assert.equal((await call('complete-email',{token:registerToken,password})).status,200);
    assert.equal((await call('complete-email',{token:registerToken,password})).status,404);
    const memberLogin = await call('login',{email,password});
    assert.equal(memberLogin.status,200);
    const session = memberLogin.headers.get('set-cookie').split(';')[0];
    assert.equal((await (await call('me',undefined,session)).json()).member.role,'student');
    assert.equal((await call('request-reset',{email:'missing@example.invalid'})).status,202);
    assert.equal(sent.length,1);
    assert.equal((await call('request-reset',{email})).status,202);
    assert.equal(sent.length,2);
    const newPassword = 'a different test password';
    assert.equal((await call('complete-email',{token:mailToken(),password:newPassword})).status,200);
    assert.equal((await call('me',undefined,session)).status,401);
    assert.equal((await call('login',{email,password})).status,401);
    assert.equal((await call('login',{email,password:newPassword})).status,200);
  } finally {
    sqlite.close();
  }
});
