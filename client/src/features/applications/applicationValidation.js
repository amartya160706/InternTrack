import { z } from 'zod';
import { applicationDateInputValue } from '../../lib/format.js';
import { APPLICATION_STATUSES } from '../../lib/constants.js';

export const applicationFormSchema = z.object({
  companyName: z.string().trim().min(1, 'Enter the company name.').max(160, 'Company name must be 160 characters or fewer.'),
  role: z.string().trim().min(1, 'Enter the position or role.').max(160, 'Role must be 160 characters or fewer.'),
  jobDescription: z.string().max(20000, 'Job description is too long.'),
  status: z.enum(APPLICATION_STATUSES),
  applicationDate: z.string().min(1, 'Choose the application date.').refine((value) => !Number.isNaN(new Date(value).valueOf()), 'Enter a valid date.'),
  jobUrl: z.string().trim().max(2048, 'URL is too long.').refine((value) => {
    if (!value) return true;
    try { return ['http:', 'https:'].includes(new URL(value).protocol); } catch { return false; }
  }, 'Enter a full link that starts with https:// or http://.'),
  notes: z.string().max(10000, 'Notes are too long.'),
});

export function todayInputValue() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

/** A new application starts as "Applied" today. */
export function emptyApplicationValues() {
  return { companyName: '', role: '', jobDescription: '', status: 'Applied', applicationDate: todayInputValue(), jobUrl: '', notes: '' };
}

export function applicationToFormValues(application) {
  return {
    companyName: application.companyName || '',
    role: application.role || '',
    jobDescription: application.jobDescription || '',
    status: application.status || 'Applied',
    applicationDate: applicationDateInputValue(application.applicationDate) || todayInputValue(),
    jobUrl: application.jobUrl || '',
    notes: application.notes || '',
  };
}
