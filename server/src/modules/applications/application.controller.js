import {
  applicationIdSchema,
  createApplicationSchema,
  listApplicationsQuerySchema,
  updateApplicationSchema,
} from './application.schemas.js';
import {
  createApplication,
  deleteApplication,
  getApplication,
  getApplicationStats,
  listApplications,
  updateApplication,
} from './application.service.js';

function parseId(value) {
  return applicationIdSchema.parse(value);
}

function notFound(res) {
  return res.status(404).json({ error: { message: 'Application not found.' } });
}

export async function create(req, res, next) {
  try {
    const input = createApplicationSchema.parse(req.body);
    const application = await createApplication(req.user.id, input);
    return res.status(201).json({ application });
  } catch (error) {
    return next(error);
  }
}

export async function list(req, res, next) {
  try {
    const options = listApplicationsQuerySchema.parse(req.query);
    const result = await listApplications(req.user.id, options);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

export async function getOne(req, res, next) {
  try {
    const application = await getApplication(req.user.id, parseId(req.params.id));
    if (!application) return notFound(res);
    return res.status(200).json({ application });
  } catch (error) {
    return next(error);
  }
}

export async function update(req, res, next) {
  try {
    const applicationId = parseId(req.params.id);
    const input = updateApplicationSchema.parse(req.body);
    const application = await updateApplication(req.user.id, applicationId, input);
    if (!application) return notFound(res);
    return res.status(200).json({ application });
  } catch (error) {
    return next(error);
  }
}

export async function remove(req, res, next) {
  try {
    const application = await deleteApplication(req.user.id, parseId(req.params.id));
    if (!application) return notFound(res);
    return res.status(200).json({ message: 'Application deleted.', deletedId: String(application._id) });
  } catch (error) {
    return next(error);
  }
}

export async function stats(req, res, next) {
  try {
    const result = await getApplicationStats(req.user.id);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}
