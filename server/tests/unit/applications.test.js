import { jest } from '@jest/globals';
import jwt from 'jsonwebtoken';

const statuses = ['Applied', 'Assessment', 'Interview', 'Offered', 'Rejected'];
const mockApplication = {
  create: jest.fn(),
  find: jest.fn(),
  countDocuments: jest.fn(),
  findOne: jest.fn(),
  findOneAndUpdate: jest.fn(),
  findOneAndDelete: jest.fn(),
  aggregate: jest.fn(),
};
const mockUser = { exists: jest.fn() };

jest.unstable_mockModule('../../src/modules/applications/application.model.js', () => ({
  default: mockApplication,
  APPLICATION_STATUSES: statuses,
}));
jest.unstable_mockModule('../../src/modules/users/user.model.js', () => ({ default: mockUser }));

const { default: app } = await import('../../src/app.js');
const request = (await import('supertest')).default;

const userA = '65aa00000000000000000001';
const userB = '65aa00000000000000000002';
const applicationId = '65bb00000000000000000001';
const baseApplication = {
  _id: applicationId,
  userId: userA,
  companyName: 'Northstar Labs',
  role: 'Software Developer Intern',
  status: 'Applied',
  applicationDate: new Date('2026-02-01T00:00:00.000Z'),
  createdAt: new Date('2026-02-01T00:00:00.000Z'),
  updatedAt: new Date('2026-02-01T00:00:00.000Z'),
};
const serializedBaseApplication = JSON.parse(JSON.stringify(baseApplication));

function tokenFor(userId = userA) {
  return jwt.sign({}, process.env.JWT_SECRET, {
    algorithm: 'HS256', subject: userId, expiresIn: '1h',
  });
}

function authorized(method, path, userId = userA) {
  return request(app)[method](path).set('Authorization', `Bearer ${tokenFor(userId)}`);
}

function makeListQuery(rows = []) {
  const query = {
    collation: jest.fn().mockReturnThis(),
    sort: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    lean: jest.fn().mockResolvedValue(rows),
  };
  mockApplication.find.mockReturnValue(query);
  return query;
}

describe('internship application API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUser.exists.mockResolvedValue({ _id: userA });
  });

  it('creates an application owned by the authenticated user', async () => {
    mockApplication.create.mockResolvedValue({ ...baseApplication, status: 'Applied' });
    const response = await authorized('post', '/api/applications').send({
      companyName: ' Northstar Labs ',
      role: ' Software Developer Intern ',
      jobUrl: 'https://jobs.example.test/123',
    });
    expect(response.status).toBe(201);
    expect(mockApplication.create).toHaveBeenCalledWith({
      companyName: 'Northstar Labs',
      role: 'Software Developer Intern',
      jobUrl: 'https://jobs.example.test/123',
      userId: userA,
    });
    expect(response.body.application).toMatchObject({ companyName: 'Northstar Labs', status: 'Applied' });
  });

  it('rejects missing fields, invalid status, invalid URL, and attempts to supply userId', async () => {
    const missing = await authorized('post', '/api/applications').send({ role: 'Intern' });
    const invalidStatus = await authorized('post', '/api/applications').send({
      companyName: 'Northstar', role: 'Intern', status: 'Pending',
    });
    const invalidUrl = await authorized('post', '/api/applications').send({
      companyName: 'Northstar', role: 'Intern', jobUrl: 'javascript:alert(1)',
    });
    const injectedOwner = await authorized('post', '/api/applications').send({
      companyName: 'Northstar', role: 'Intern', userId: userB,
    });
    expect([missing.status, invalidStatus.status, invalidUrl.status, injectedOwner.status]).toEqual([400, 400, 400, 400]);
    expect(mockApplication.create).not.toHaveBeenCalled();
  });

  it('lists only the user’s applications with stable pagination metadata', async () => {
    const query = makeListQuery([baseApplication]);
    mockApplication.countDocuments.mockResolvedValue(5);
    const response = await authorized('get', '/api/applications?page=2&limit=2&sortBy=companyName&order=asc');
    expect(response.status).toBe(200);
    expect(mockApplication.find).toHaveBeenCalledWith({ userId: userA });
    expect(query.sort).toHaveBeenCalledWith({ companyName: 1, _id: 1 });
    expect(query.collation).toHaveBeenCalledWith({ locale: 'en', strength: 2 });
    expect(query.skip).toHaveBeenCalledWith(2);
    expect(query.limit).toHaveBeenCalledWith(2);
    expect(response.body).toMatchObject({
      applications: [serializedBaseApplication],
      pagination: { totalRecords: 5, totalPages: 3, currentPage: 2, limit: 2 },
    });
  });

  it('searches company and role while applying a status filter safely', async () => {
    makeListQuery([]);
    mockApplication.countDocuments.mockResolvedValue(0);
    const response = await authorized('get', '/api/applications?search=Northstar&status=Interview');
    expect(response.status).toBe(200);
    const filter = mockApplication.find.mock.calls[0][0];
    expect(filter.userId).toBe(userA);
    expect(filter.status).toBe('Interview');
    expect(filter.$or).toHaveLength(2);
    expect(filter.$or[0].companyName).toBeInstanceOf(RegExp);
    expect(filter.$or[1].role).toBeInstanceOf(RegExp);
  });

  it('rejects arbitrary list query parameters', async () => {
    const response = await authorized('get', '/api/applications?sortBy=passwordHash&filter[$where]=true');
    expect(response.status).toBe(400);
    expect(mockApplication.find).not.toHaveBeenCalled();
  });

  it.each([
    ['applicationDate', 'asc', { applicationDate: 1, _id: 1 }],
    ['companyName', 'desc', { companyName: -1, _id: -1 }],
    ['updatedAt', 'desc', { updatedAt: -1, _id: -1 }],
  ])('supports sort %s %s', async (sortBy, order, expectedSort) => {
    const query = makeListQuery([]);
    mockApplication.countDocuments.mockResolvedValue(0);
    const response = await authorized('get', `/api/applications?sortBy=${sortBy}&order=${order}`);
    expect(response.status).toBe(200);
    expect(query.sort).toHaveBeenCalledWith(expectedSort);
  });

  it('retrieves a single application scoped to its owner', async () => {
    mockApplication.findOne.mockReturnValue({ lean: jest.fn().mockResolvedValue(baseApplication) });
    const response = await authorized('get', `/api/applications/${applicationId}`);
    expect(response.status).toBe(200);
    expect(mockApplication.findOne).toHaveBeenCalledWith({ _id: applicationId, userId: userA });
    expect(response.body.application).toMatchObject({ _id: applicationId, companyName: 'Northstar Labs' });
  });

  it('returns 404 for another user’s application and validates ids before querying', async () => {
    mockApplication.findOne.mockReturnValue({ lean: jest.fn().mockResolvedValue(null) });
    const inaccessible = await authorized('get', `/api/applications/${applicationId}`);
    const invalidId = await authorized('get', '/api/applications/not-an-object-id');
    expect(inaccessible.status).toBe(404);
    expect(invalidId.status).toBe(400);
    expect(mockApplication.findOne).toHaveBeenCalledTimes(1);
    expect(mockApplication.findOne).toHaveBeenCalledWith({ _id: applicationId, userId: userA });
  });

  it('updates allowed fields with an ownership-scoped atomic update', async () => {
    const updated = { ...baseApplication, status: 'Interview' };
    mockApplication.findOneAndUpdate.mockReturnValue({ lean: jest.fn().mockResolvedValue(updated) });
    const response = await authorized('patch', `/api/applications/${applicationId}`).send({ status: 'Interview', notes: 'Panel next week.' });
    expect(response.status).toBe(200);
    expect(mockApplication.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: applicationId, userId: userA },
      { $set: { status: 'Interview', notes: 'Panel next week.' } },
      { returnDocument: 'after', runValidators: true },
    );
    expect(response.body.application.status).toBe('Interview');
  });

  it('rejects empty or privileged updates and returns 404 for inaccessible updates', async () => {
    const empty = await authorized('patch', `/api/applications/${applicationId}`).send({});
    const privileged = await authorized('patch', `/api/applications/${applicationId}`).send({ userId: userB, status: 'Offered' });
    mockApplication.findOneAndUpdate.mockReturnValue({ lean: jest.fn().mockResolvedValue(null) });
    const inaccessible = await authorized('patch', `/api/applications/${applicationId}`).send({ status: 'Offered' });
    expect([empty.status, privileged.status, inaccessible.status]).toEqual([400, 400, 404]);
    expect(mockApplication.findOneAndUpdate).toHaveBeenCalledTimes(1);
    expect(mockApplication.findOneAndUpdate.mock.calls[0][0]).toEqual({ _id: applicationId, userId: userA });
  });

  it('deletes only an owned application and returns 404 for inaccessible records', async () => {
    mockApplication.findOneAndDelete.mockReturnValue({ lean: jest.fn().mockResolvedValue(baseApplication) });
    const deleted = await authorized('delete', `/api/applications/${applicationId}`);
    mockApplication.findOneAndDelete.mockReturnValue({ lean: jest.fn().mockResolvedValue(null) });
    const inaccessible = await authorized('delete', `/api/applications/${applicationId}`, userB);
    expect(deleted.status).toBe(200);
    expect(deleted.body).toEqual({ message: 'Application deleted.', deletedId: applicationId });
    expect(inaccessible.status).toBe(404);
    expect(mockApplication.findOneAndDelete).toHaveBeenNthCalledWith(1, { _id: applicationId, userId: userA });
    expect(mockApplication.findOneAndDelete).toHaveBeenNthCalledWith(2, { _id: applicationId, userId: userB });
  });

  it('returns per-user status totals and recent applications from one aggregation', async () => {
    mockApplication.aggregate.mockResolvedValue([{
      total: [{ count: 6 }],
      statuses: [{ _id: 'Applied', count: 2 }, { _id: 'Interview', count: 3 }, { _id: 'Offered', count: 1 }],
      recent: [baseApplication],
    }]);
    const response = await authorized('get', '/api/applications/stats');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      totalApplications: 6,
      statusCounts: { Applied: 2, Assessment: 0, Interview: 3, Offered: 1, Rejected: 0 },
      recentApplications: [serializedBaseApplication],
    });
    const pipeline = mockApplication.aggregate.mock.calls[0][0];
    expect(pipeline[0].$match.userId.toString()).toBe(userA);
    expect(pipeline[1].$facet.recent).toContainEqual({ $limit: 5 });
  });

  it('requires a valid bearer token for every application route', async () => {
    const responses = await Promise.all([
      request(app).post('/api/applications').send({ companyName: 'Northstar', role: 'Intern' }),
      request(app).get('/api/applications'),
      request(app).get('/api/applications/stats'),
      request(app).get(`/api/applications/${applicationId}`),
      request(app).patch(`/api/applications/${applicationId}`).send({ status: 'Offered' }),
      request(app).delete(`/api/applications/${applicationId}`),
    ]);
    expect(responses.map(({ status }) => status)).toEqual([401, 401, 401, 401, 401, 401]);
    expect(mockApplication.create).not.toHaveBeenCalled();
    expect(mockApplication.find).not.toHaveBeenCalled();
    expect(mockApplication.aggregate).not.toHaveBeenCalled();
  });

  it('rejects tokens whose subject is not a MongoDB user id', async () => {
    const malformedSubject = jwt.sign({}, process.env.JWT_SECRET, {
      algorithm: 'HS256', subject: 'not-an-object-id', expiresIn: '1h',
    });
    const response = await request(app).get('/api/applications/stats')
      .set('Authorization', `Bearer ${malformedSubject}`);
    expect(response.status).toBe(401);
    expect(mockApplication.aggregate).not.toHaveBeenCalled();
  });

  it('rejects a valid token when its user account no longer exists', async () => {
    mockUser.exists.mockResolvedValueOnce(null);
    const response = await authorized('get', '/api/applications');
    expect(response.status).toBe(401);
    expect(mockApplication.find).not.toHaveBeenCalled();
  });
});
