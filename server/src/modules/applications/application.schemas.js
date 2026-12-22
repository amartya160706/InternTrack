import { z } from 'zod';
import { APPLICATION_STATUSES } from './application.model.js';

const urlSchema = z.string().trim().max(2048).refine((value) => {
  if (!value) return true;
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}, 'Job URL must be a valid HTTP or HTTPS URL.');

const applicationFields = {
  companyName: z.string().trim().min(1, 'Company name is required.').max(160),
  role: z.string().trim().min(1, 'Role is required.').max(160),
  jobDescription: z.string().trim().max(20000),
  status: z.enum(APPLICATION_STATUSES),
  applicationDate: z.coerce.date(),
  jobUrl: urlSchema,
  notes: z.string().trim().max(10000),
};

export const createApplicationSchema = z.object({
  ...applicationFields,
  companyName: applicationFields.companyName,
  role: applicationFields.role,
}).strict().partial({
  jobDescription: true,
  status: true,
  applicationDate: true,
  jobUrl: true,
  notes: true,
});

export const updateApplicationSchema = z.object(applicationFields).strict().partial()
  .refine((value) => Object.keys(value).length > 0, 'At least one application field must be provided.');

export const listApplicationsQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  status: z.enum(APPLICATION_STATUSES).optional(),
  sortBy: z.enum(['applicationDate', 'companyName', 'updatedAt']).default('applicationDate'),
  order: z.enum(['asc', 'desc']).default('desc'),
  page: z.coerce.number().int().min(1).max(1000000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
}).strict();

export const applicationIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Application ID must be a valid MongoDB ObjectId.');
