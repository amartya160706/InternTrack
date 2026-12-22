import mongoose from 'mongoose';
import Application, { APPLICATION_STATUSES } from './application.model.js';

const SORT_COLLATION = { locale: 'en', strength: 2 };

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function createApplication(userId, input) {
  return Application.create({ ...input, userId });
}

export async function listApplications(userId, options) {
  const filter = { userId };
  if (options.status) filter.status = options.status;
  if (options.search) {
    const expression = new RegExp(escapeRegExp(options.search), 'i');
    filter.$or = [{ companyName: expression }, { role: expression }];
  }

  const direction = options.order === 'asc' ? 1 : -1;
  const sort = { [options.sortBy]: direction, _id: direction };
  const skip = (options.page - 1) * options.limit;
  const [applications, totalRecords] = await Promise.all([
    // Collation strength 2 makes sorting by company name case-insensitive ("apple" sorts next to "Apple").
    Application.find(filter).collation(SORT_COLLATION).sort(sort).skip(skip).limit(options.limit).lean(),
    Application.countDocuments(filter),
  ]);

  return {
    applications,
    pagination: {
      totalRecords,
      totalPages: Math.ceil(totalRecords / options.limit),
      currentPage: options.page,
      limit: options.limit,
    },
  };
}

export async function getApplication(userId, applicationId) {
  return Application.findOne({ _id: applicationId, userId }).lean();
}

export async function updateApplication(userId, applicationId, updates) {
  return Application.findOneAndUpdate(
    { _id: applicationId, userId },
    { $set: updates },
    { returnDocument: 'after', runValidators: true },
  ).lean();
}

export async function deleteApplication(userId, applicationId) {
  return Application.findOneAndDelete({ _id: applicationId, userId }).lean();
}

export async function getApplicationStats(userId) {
  const ownerId = new mongoose.Types.ObjectId(userId);
  const [result = {}] = await Application.aggregate([
    { $match: { userId: ownerId } },
    {
      $facet: {
        total: [{ $count: 'count' }],
        statuses: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
        recent: [
          { $sort: { applicationDate: -1, createdAt: -1, _id: -1 } },
          { $limit: 5 },
        ],
      },
    },
  ]);

  const statusCounts = Object.fromEntries(APPLICATION_STATUSES.map((status) => [status, 0]));
  for (const row of result.statuses ?? []) {
    if (Object.hasOwn(statusCounts, row._id)) statusCounts[row._id] = row.count;
  }

  return {
    totalApplications: result.total?.[0]?.count ?? 0,
    statusCounts,
    recentApplications: result.recent ?? [],
  };
}
