import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { ArrowLeft, BriefcaseBusiness, CalendarDays, Link2, Save } from 'lucide-react';
import { Link } from 'react-router-dom';
import { applicationFormSchema, todayInputValue } from './applicationValidation.js';
import { APPLICATION_STATUSES } from '../../lib/constants.js';

const initialDefaults = {
  companyName: '', role: '', jobDescription: '', status: 'Applied',
  applicationDate: todayInputValue(), jobUrl: '', notes: '',
};

function FieldError({ children }) {
  return children ? <p className="field-error">{children}</p> : null;
}

export default function ApplicationForm({ initialValues = initialDefaults, onSubmit, busy = false, apiError = '', editing = false }) {
  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    resolver: zodResolver(applicationFormSchema),
    defaultValues: initialValues,
  });
  useEffect(() => reset(initialValues), [initialValues, reset]);

  return <form className="application-form" onSubmit={handleSubmit(onSubmit)} noValidate>
    {apiError && <div className="form-alert" role="alert">{apiError}</div>}
    <div className="form-section-heading"><span className="form-section-icon"><BriefcaseBusiness size={18} /></span><div><h2>Opportunity details</h2><p>Capture the information you’ll want at hand.</p></div></div>
    <div className="form-grid">
      <div className="form-field"><label className="field-label" htmlFor="application-company">Company name <span aria-hidden="true">*</span></label><input id="application-company" className="text-input" placeholder="e.g. Northstar Labs" aria-invalid={Boolean(errors.companyName)} {...register('companyName')} /><FieldError>{errors.companyName?.message}</FieldError></div>
      <div className="form-field"><label className="field-label" htmlFor="application-role">Role <span aria-hidden="true">*</span></label><input id="application-role" className="text-input" placeholder="e.g. Software Developer Intern" aria-invalid={Boolean(errors.role)} {...register('role')} /><FieldError>{errors.role?.message}</FieldError></div>
      <div className="form-field"><label className="field-label" htmlFor="application-status">Status</label><select id="application-status" className="text-input" {...register('status')}>{APPLICATION_STATUSES.map((status) => <option key={status}>{status}</option>)}</select><FieldError>{errors.status?.message}</FieldError></div>
      <div className="form-field"><label className="field-label" htmlFor="application-date">Application date</label><div className="input-wrap form-input-wrap"><CalendarDays size={17} /><input id="application-date" type="date" aria-invalid={Boolean(errors.applicationDate)} {...register('applicationDate')} /></div><FieldError>{errors.applicationDate?.message}</FieldError></div>
      <div className="form-field form-field-wide"><label className="field-label" htmlFor="application-url">Job URL</label><div className="input-wrap form-input-wrap"><Link2 size={17} /><input id="application-url" type="url" placeholder="https://company.com/careers/role" aria-invalid={Boolean(errors.jobUrl)} {...register('jobUrl')} /></div><FieldError>{errors.jobUrl?.message}</FieldError></div>
      <div className="form-field form-field-wide"><label className="field-label" htmlFor="application-description">Job description</label><textarea id="application-description" className="text-input text-area" rows="5" placeholder="What stands out about this opportunity?" aria-invalid={Boolean(errors.jobDescription)} {...register('jobDescription')} /><FieldError>{errors.jobDescription?.message}</FieldError></div>
      <div className="form-field form-field-wide"><label className="field-label" htmlFor="application-notes">Notes</label><textarea id="application-notes" className="text-input text-area" rows="4" placeholder="People to follow up with, interview prep, or reminders…" aria-invalid={Boolean(errors.notes)} {...register('notes')} /><FieldError>{errors.notes?.message}</FieldError></div>
    </div>
    <div className="form-actions"><Link className="button button-quiet" to={editing ? '..' : '/applications'}><ArrowLeft size={16} /> Cancel</Link><button className="button button-primary" type="submit" disabled={busy}>{busy ? <><span className="spinner spinner-light" /> Saving…</> : <><Save size={16} /> {editing ? 'Save changes' : 'Save application'}</>}</button></div>
  </form>;
}
