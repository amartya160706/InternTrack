import mongoose from 'mongoose';
import request from 'supertest';
import app from '../../src/app.js';
import Application from '../../src/modules/applications/application.model.js';
import { getTestUri, registerTestUser, sampleApplication, startTestDatabase, stopTestDatabase } from './helpers.js';

const STATUSES = ['Applied', 'Assessment', 'Interview', 'Offered', 'Rejected'];
const day = (n) => new Date(Date.UTC(2026, 0, n));
const sleep = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

describe('application API against a real MongoDB', () => {
  let alice;
  let bob;

  beforeAll(async () => {
    await startTestDatabase();
    alice = await registerTestUser({ name: 'Alice Rao' });
    bob = await registerTestUser({ name: 'Bob Iyer' });
  });
  afterAll(stopTestDatabase);
  beforeEach(() => Application.deleteMany({}));

  const create = (user, body = sampleApplication()) => request(app).post('/api/applications').set(user.auth).send(body);
  const seed = (user, rows) => Application.insertMany(rows.map((row) => ({ userId: user.user.id, ...row })));
  const list = (user, query = '') => request(app).get(`/api/applications${query}`).set(user.auth);

  describe('creating', () => {
    it('saves an application owned by the caller with every field intact', async () => {
      const response = await create(alice);
      expect(response.status).toBe(201);
      expect(response.body.application).toMatchObject({
        companyName: 'Northstar Labs', role: 'Backend Intern', status: 'Applied', userId: alice.user.id,
        jobUrl: 'https://jobs.example.test/northstar', notes: 'Referred by a friend.',
      });
      const stored = await Application.findById(response.body.application._id).lean();
      expect(String(stored.userId)).toBe(alice.user.id);
      expect(stored.applicationDate.toISOString()).toBe('2026-03-02T00:00:00.000Z');
      expect(stored.jobDescription).toBe('Build and maintain REST APIs.');
      expect(stored.createdAt).toBeInstanceOf(Date);
      expect(stored.updatedAt).toBeInstanceOf(Date);
    });

    it('applies defaults when only company and role are given', async () => {
      const response = await create(alice, { companyName: 'Bare Minimum Co', role: 'Intern' });
      expect(response.status).toBe(201);
      expect(response.body.application).toMatchObject({ status: 'Applied', jobUrl: '', notes: '', jobDescription: '' });
      expect(Math.abs(Date.now() - new Date(response.body.application.applicationDate).getTime())).toBeLessThan(60_000);
    });

    it('trims whitespace and accepts a full ISO timestamp with an offset', async () => {
      const response = await create(alice, { companyName: '  Spaced Out  ', role: ' Intern ', applicationDate: '2026-03-02T05:30:00+05:30' });
      expect(response.status).toBe(201);
      expect(response.body.application).toMatchObject({ companyName: 'Spaced Out', role: 'Intern' });
      expect(response.body.application.applicationDate).toBe('2026-03-02T00:00:00.000Z');
    });

    it.each([
      ['a missing company', { role: 'Intern' }],
      ['a blank role', { companyName: 'Acme', role: '   ' }],
      ['a company over 160 characters', { companyName: 'x'.repeat(161), role: 'Intern' }],
      ['an unknown status', { companyName: 'Acme', role: 'Intern', status: 'Pending' }],
      ['a javascript: job URL', { companyName: 'Acme', role: 'Intern', jobUrl: 'javascript:alert(1)' }],
      ['an ftp job URL', { companyName: 'Acme', role: 'Intern', jobUrl: 'ftp://files.example.test/job' }],
      ['an unparseable date', { companyName: 'Acme', role: 'Intern', applicationDate: 'tomorrow' }],
      ['an impossible calendar date', { companyName: 'Acme', role: 'Intern', applicationDate: '2026-13-45' }],
      ['a numeric date', { companyName: 'Acme', role: 'Intern', applicationDate: 123 }],
      ['a null date', { companyName: 'Acme', role: 'Intern', applicationDate: null }],
      ['notes over 10000 characters', { companyName: 'Acme', role: 'Intern', notes: 'n'.repeat(10001) }],
      ['an attempt to set another owner', { companyName: 'Acme', role: 'Intern', userId: '65aa00000000000000000009' }],
      ['an unknown field', { companyName: 'Acme', role: 'Intern', priority: 'high' }],
    ])('rejects %s and stores nothing', async (_label, body) => {
      const response = await create(alice, body);
      expect(response.status).toBe(400);
      expect(response.body.error.message).toBe('Request validation failed.');
      expect(await Application.countDocuments()).toBe(0);
    });
  });

  describe('listing, pagination and ordering', () => {
    beforeEach(async () => {
      const rows = Array.from({ length: 25 }, (_, index) => {
        const n = index + 1;
        return {
          companyName: `Company ${String(n).padStart(2, '0')}`, role: n % 2 ? 'Frontend Intern' : 'Backend Intern',
          status: STATUSES[n % 5], applicationDate: day(n),
        };
      });
      await seed(alice, rows);
      await seed(bob, [{ companyName: 'Bob Only Inc', role: 'Intern', status: 'Applied', applicationDate: day(30) }]);
    });

    it('returns only the caller’s applications, newest first, with pagination metadata', async () => {
      const response = await list(alice);
      expect(response.status).toBe(200);
      expect(response.body.pagination).toEqual({ totalRecords: 25, totalPages: 3, currentPage: 1, limit: 10 });
      expect(response.body.applications).toHaveLength(10);
      expect(response.body.applications[0].companyName).toBe('Company 25');
      expect(response.body.applications.every((row) => row.userId === alice.user.id)).toBe(true);
    });

    it('pages through every record exactly once', async () => {
      const seen = [];
      for (const page of [1, 2, 3]) {
        const response = await list(alice, `?page=${page}&limit=10`);
        seen.push(...response.body.applications.map((row) => row.companyName));
        expect(response.body.pagination.currentPage).toBe(page);
      }
      expect(seen).toHaveLength(25);
      expect(new Set(seen).size).toBe(25);
      expect(seen[0]).toBe('Company 25');
      expect(seen[24]).toBe('Company 01');
    });

    it('returns a short last page and an empty page beyond the end with the same totals', async () => {
      const last = await list(alice, '?page=3');
      expect(last.body.applications).toHaveLength(5);
      const beyond = await list(alice, '?page=4');
      expect(beyond.status).toBe(200);
      expect(beyond.body.applications).toEqual([]);
      expect(beyond.body.pagination).toMatchObject({ totalRecords: 25, totalPages: 3, currentPage: 4 });
    });

    it('honours a custom page size', async () => {
      const response = await list(alice, '?limit=7&page=4');
      expect(response.body.applications).toHaveLength(4);
      expect(response.body.pagination).toMatchObject({ totalPages: 4, limit: 7 });
    });

    it('filters by status', async () => {
      const response = await list(alice, '?status=Interview');
      expect(response.body.pagination.totalRecords).toBe(5);
      expect(response.body.applications.every((row) => row.status === 'Interview')).toBe(true);
    });

    it('combines status, search and sorting', async () => {
      const response = await list(alice, '?status=Interview&search=backend&sortBy=companyName&order=asc');
      const names = response.body.applications.map((row) => row.companyName);
      expect(names.length).toBeGreaterThan(0);
      expect(names).toEqual([...names].sort());
      expect(response.body.applications.every((row) => row.status === 'Interview' && /backend/i.test(row.role))).toBe(true);
    });

    it('returns oldest first when the order is ascending', async () => {
      const response = await list(alice, '?order=asc&limit=3');
      expect(response.body.applications.map((row) => row.companyName)).toEqual(['Company 01', 'Company 02', 'Company 03']);
    });

    it.each([
      ['page 0', '?page=0'],
      ['a limit above 100', '?limit=101'],
      ['an unknown status', '?status=Pending'],
      ['an unsupported sort field', '?sortBy=passwordHash'],
      ['an unknown parameter', '?foo=bar'],
      ['an operator injection attempt', '?search[$ne]=x'],
    ])('rejects %s', async (_label, query) => {
      expect((await list(alice, query)).status).toBe(400);
    });
  });

  describe('searching and sorting names', () => {
    beforeEach(() => seed(alice, [
      { companyName: 'Northstar Labs', role: 'Backend Intern', applicationDate: day(1) },
      { companyName: 'North Bay Systems', role: 'Data Intern', applicationDate: day(2) },
      { companyName: 'Lumen.Analytics', role: 'ML Intern', applicationDate: day(3) },
      { companyName: 'LumenXAnalytics', role: 'ML Intern', applicationDate: day(4) },
      { companyName: 'zeta labs', role: 'QA Intern', applicationDate: day(5) },
      { companyName: 'Alpha Corp', role: 'QA Intern', applicationDate: day(6) },
    ]));

    const names = (response) => response.body.applications.map((row) => row.companyName);

    it('matches company names case-insensitively', async () => {
      expect(names(await list(alice, '?search=northstar'))).toEqual(['Northstar Labs']);
      expect((await list(alice, '?search=NORTH')).body.pagination.totalRecords).toBe(2);
    });

    it('matches the role as well as the company', async () => {
      expect(names(await list(alice, '?search=backend'))).toEqual(['Northstar Labs']);
    });

    it('treats regular-expression characters in the search literally', async () => {
      expect(names(await list(alice, '?search=Lumen.'))).toEqual(['Lumen.Analytics']);
      expect((await list(alice, '?search=.*')).body.pagination.totalRecords).toBe(0);
      expect((await list(alice, `?search=${encodeURIComponent('(')}`)).status).toBe(200);
    });

    it('sorts company names alphabetically regardless of letter case', async () => {
      const ascending = names(await list(alice, '?sortBy=companyName&order=asc'));
      expect(ascending[0]).toBe('Alpha Corp');
      expect(ascending[ascending.length - 1]).toBe('zeta labs');
      expect(names(await list(alice, '?sortBy=companyName&order=desc'))[0]).toBe('zeta labs');
    });

    it('sorts by the most recently updated application', async () => {
      const target = await Application.findOne({ companyName: 'Northstar Labs' });
      await sleep(20);
      await request(app).patch(`/api/applications/${target._id}`).set(alice.auth).send({ notes: 'Touched last' });
      expect(names(await list(alice, '?sortBy=updatedAt&order=desc'))[0]).toBe('Northstar Labs');
    });
  });

  describe('reading, updating and deleting one application', () => {
    let id;
    beforeEach(async () => { id = (await create(alice)).body.application._id; });

    it('returns the application with the details page fields', async () => {
      const response = await request(app).get(`/api/applications/${id}`).set(alice.auth);
      expect(response.status).toBe(200);
      expect(response.body.application).toMatchObject({ _id: id, companyName: 'Northstar Labs', jobDescription: 'Build and maintain REST APIs.' });
    });

    it('answers 400 for a malformed id and 404 for an id that does not exist', async () => {
      expect((await request(app).get('/api/applications/not-an-id').set(alice.auth)).status).toBe(400);
      expect((await request(app).get(`/api/applications/${new mongoose.Types.ObjectId()}`).set(alice.auth)).status).toBe(404);
    });

    it('persists a partial update and advances updatedAt but not createdAt', async () => {
      const before = await Application.findById(id).lean();
      await sleep(20);
      const response = await request(app).patch(`/api/applications/${id}`).set(alice.auth)
        .send({ status: 'Interview', notes: 'Panel on Friday.', applicationDate: '2026-04-10' });
      expect(response.status).toBe(200);
      const after = await Application.findById(id).lean();
      expect(after).toMatchObject({ status: 'Interview', notes: 'Panel on Friday.', companyName: 'Northstar Labs' });
      expect(after.applicationDate.toISOString()).toBe('2026-04-10T00:00:00.000Z');
      expect(after.createdAt.getTime()).toBe(before.createdAt.getTime());
      expect(after.updatedAt.getTime()).toBeGreaterThan(before.updatedAt.getTime());
    });

    it('lets optional fields be cleared with empty strings', async () => {
      const response = await request(app).patch(`/api/applications/${id}`).set(alice.auth).send({ jobUrl: '', notes: '' });
      expect(response.status).toBe(200);
      expect(await Application.findById(id).lean()).toMatchObject({ jobUrl: '', notes: '' });
    });

    it.each([
      ['an empty body', {}],
      ['an invalid status', { status: 'Maybe' }],
      ['a blank company name', { companyName: ' ' }],
      ['an attempt to reassign the owner', { userId: '65aa00000000000000000009' }],
    ])('rejects an update with %s and leaves the record unchanged', async (_label, body) => {
      const before = await Application.findById(id).lean();
      const response = await request(app).patch(`/api/applications/${id}`).set(alice.auth).send(body);
      expect(response.status).toBe(400);
      expect(await Application.findById(id).lean()).toEqual(before);
    });

    it('deletes the application, then reports it as gone', async () => {
      const other = (await create(alice, sampleApplication({ companyName: 'Survivor Inc' }))).body.application._id;
      const deleted = await request(app).delete(`/api/applications/${id}`).set(alice.auth);
      expect(deleted.status).toBe(200);
      expect(deleted.body).toEqual({ message: 'Application deleted.', deletedId: id });
      expect(await Application.findById(id)).toBeNull();
      expect((await request(app).get(`/api/applications/${id}`).set(alice.auth)).status).toBe(404);
      expect((await request(app).delete(`/api/applications/${id}`).set(alice.auth)).status).toBe(404);
      expect(await Application.findById(other)).not.toBeNull();
    });
  });

  describe('ownership isolation between users', () => {
    let id;
    beforeEach(async () => { id = (await create(alice)).body.application._id; });

    it('hides another user’s application from read, update and delete and leaves it untouched', async () => {
      const before = await Application.findById(id).lean();
      const read = await request(app).get(`/api/applications/${id}`).set(bob.auth);
      const update = await request(app).patch(`/api/applications/${id}`).set(bob.auth).send({ status: 'Rejected' });
      const remove = await request(app).delete(`/api/applications/${id}`).set(bob.auth);
      expect([read.status, update.status, remove.status]).toEqual([404, 404, 404]);
      expect(await Application.findById(id).lean()).toEqual(before);
    });

    it('keeps the application out of the other user’s list, search and statistics', async () => {
      const listing = await list(bob);
      expect(listing.body.applications).toEqual([]);
      expect((await list(bob, '?search=Northstar')).body.pagination.totalRecords).toBe(0);
      const stats = await request(app).get('/api/applications/stats').set(bob.auth);
      expect(stats.body).toEqual({
        totalApplications: 0,
        statusCounts: { Applied: 0, Assessment: 0, Interview: 0, Offered: 0, Rejected: 0 },
        recentApplications: [],
      });
    });
  });

  describe('dashboard statistics', () => {
    it('counts applications per status and returns the five most recent', async () => {
      await seed(alice, [
        { companyName: 'A1', role: 'r', status: 'Applied', applicationDate: day(1) },
        { companyName: 'A2', role: 'r', status: 'Applied', applicationDate: day(2) },
        { companyName: 'I1', role: 'r', status: 'Interview', applicationDate: day(3) },
        { companyName: 'I2', role: 'r', status: 'Interview', applicationDate: day(4) },
        { companyName: 'I3', role: 'r', status: 'Interview', applicationDate: day(5) },
        { companyName: 'O1', role: 'r', status: 'Offered', applicationDate: day(6) },
        { companyName: 'R1', role: 'r', status: 'Rejected', applicationDate: day(7) },
      ]);
      await seed(bob, [{ companyName: 'Not Mine', role: 'r', status: 'Offered', applicationDate: day(20) }]);

      const response = await request(app).get('/api/applications/stats').set(alice.auth);
      expect(response.status).toBe(200);
      expect(response.body.totalApplications).toBe(7);
      expect(response.body.statusCounts).toEqual({ Applied: 2, Assessment: 0, Interview: 3, Offered: 1, Rejected: 1 });
      expect(response.body.recentApplications.map((row) => row.companyName)).toEqual(['R1', 'O1', 'I3', 'I2', 'I1']);
    });

    it('reflects creates, status changes and deletes immediately', async () => {
      const first = (await create(alice)).body.application._id;
      await create(alice, sampleApplication({ companyName: 'Second Co' }));
      await request(app).patch(`/api/applications/${first}`).set(alice.auth).send({ status: 'Offered' });
      let stats = (await request(app).get('/api/applications/stats').set(alice.auth)).body;
      expect(stats).toMatchObject({ totalApplications: 2, statusCounts: { Applied: 1, Offered: 1 } });
      await request(app).delete(`/api/applications/${first}`).set(alice.auth);
      stats = (await request(app).get('/api/applications/stats').set(alice.auth)).body;
      expect(stats).toMatchObject({ totalApplications: 1, statusCounts: { Applied: 1, Offered: 0 } });
    });
  });

  describe('data persistence', () => {
    it('creates the compound index used by the list query', async () => {
      const indexes = await Application.collection.indexes();
      expect(indexes.some((index) => index.key.userId === 1 && index.key.applicationDate === -1)).toBe(true);
    });

    it('still serves the data after the database connection is closed and reopened', async () => {
      const id = (await create(alice, sampleApplication({ companyName: 'Survives Restart' }))).body.application._id;
      await mongoose.disconnect();
      await mongoose.connect(getTestUri());
      const response = await request(app).get(`/api/applications/${id}`).set(alice.auth);
      expect(response.status).toBe(200);
      expect(response.body.application.companyName).toBe('Survives Restart');
    });
  });
});
