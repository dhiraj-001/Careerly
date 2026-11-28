import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { before, describe, it } from 'node:test';
import { createWorkerApp } from '../src/index.js';

function createD1Mock(sqlite) {
  return {
    prepare(sql) {
      let boundParams = [];
      const stmt = sqlite.prepare(sql);
      return {
        bind(...params) {
          boundParams = params;
          return this;
        },
        async first() {
          return stmt.get(...boundParams) ?? null;
        },
        async all() {
          return { results: stmt.all(...boundParams) };
        },
        async run() {
          const info = stmt.run(...boundParams);
          return { meta: { changes: info.changes } };
        },
      };
    },
    async batch(statements) {
      for (const s of statements) {
        await s.run();
      }
    },
  };
}

describe('Careerly Cloudflare Worker API', () => {
  let app;
  let env;

  before(() => {
    const sqlite = new DatabaseSync(':memory:');
    const schemaSql = fs.readFileSync(
      path.resolve(process.cwd(), 'migrations/0001_init.sql'),
      'utf8'
    );
    sqlite.exec(schemaSql);

    env = {
      DB: createD1Mock(sqlite),
      JWT_ACCESS_SECRET: 'test_worker_access_secret_32_chars',
      JWT_REFRESH_SECRET: 'test_worker_refresh_secret_32_chars',
      JWT_ACCESS_EXPIRES_IN: '15m',
      JWT_REFRESH_EXPIRES_IN: '7d',
      DEFAULT_TIMEZONE: 'Asia/Kolkata',
      CLIENT_ORIGINS: 'http://localhost:3000',
    };
    app = createWorkerApp();
  });

  async function req(method, pathUrl, { body, token } = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await app.request(
      pathUrl,
      {
        method,
        headers,
        ...(body ? { body: JSON.stringify(body) } : {}),
      },
      env
    );
    return { status: res.status, json: await res.json() };
  }

  it('supports health, auth, opportunities, applications, exams, vault, reminders, watches, and dashboard', async () => {
    const health = await req('GET', '/health');
    assert.equal(health.status, 200);
    assert.equal(health.json.data.runtime, 'cloudflare-workers');
    assert.equal(health.json.data.database, 'connected');

    const reg = await req('POST', '/api/v1/auth/register', {
      body: { name: 'Dhiraj', email: 'dhiraj@example.com', password: 'Password123' },
    });
    assert.equal(reg.status, 201);
    const token = reg.json.data.tokens.accessToken;
    const refreshToken = reg.json.data.tokens.refreshToken;

    const refresh = await req('POST', '/api/v1/auth/refresh', { body: { refreshToken } });
    assert.equal(refresh.status, 200);
    assert.ok(refresh.json.data.tokens.accessToken);

    const opp = await req('POST', '/api/v1/opportunities', {
      token,
      body: { title: 'Backend Intern', companyName: 'Acme', deadline: '2027-02-15' },
    });
    assert.equal(opp.status, 201);
    assert.equal(opp.json.data.status, 'SAVED');

    const appRes = await req('POST', '/api/v1/applications', {
      token,
      body: { opportunity: opp.json.data._id },
    });
    assert.equal(appRes.status, 201);

    const exam = await req('POST', '/api/v1/exams', {
      token,
      body: { examName: 'GATE CS', examDate: '2027-02-07', syllabusTopics: ['OS', 'DBMS'] },
    });
    assert.equal(exam.status, 201);

    const vault = await req('POST', '/api/v1/vault', {
      token,
      body: { title: 'GitHub', category: 'PROFILE', url: 'https://github.com/dhiraj', isPinned: true },
    });
    assert.equal(vault.status, 201);

    const rem = await req('POST', '/api/v1/reminders', {
      token,
      body: { title: 'Check ABC', remindAt: new Date(Date.now() + 86400000).toISOString() },
    });
    assert.equal(rem.status, 201);

    const watch = await req('POST', '/api/v1/watches', {
      token,
      body: { companyName: 'ABC Company', expectedAdDate: '2027-12-15' },
    });
    assert.equal(watch.status, 201);

    const dash = await req('GET', '/api/v1/dashboard/summary', { token });
    assert.equal(dash.status, 200);
    assert.equal(dash.json.data.counts.totalSavedOpportunities, 1);
    assert.equal(dash.json.data.counts.totalApplications, 1);
    assert.equal(dash.json.data.counts.upcomingExams, 1);
    assert.equal(dash.json.data.counts.activeCompanyWatches, 1);
  });
});
