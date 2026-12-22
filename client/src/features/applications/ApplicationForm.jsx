import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import Alert from '../../components/common/Alert.jsx';
import FormField from '../../components/common/FormField.jsx';
import SelectInput from '../../components/common/SelectInput.jsx';
import { APPLICATION_STATUSES } from '../../lib/constants.js';
import { applicationFormSchema, emptyApplicationValues } from './applicationValidation.js';

/** A titled group of fields: explanation on the left, fields on the right, stacked on small screens. */
function FormSection({ id, title, description, children }) {
  return (
    <div className="form-section" role="group" aria-labelledby={id}>
      <div className="form-section-intro"><h2 id={id}>{title}</h2><p>{description}</p></div>
      <div className="form-section-fields">{children}</div>
    </div>
  );
}

export default function ApplicationForm({ initialValues, onSubmit, busy = false, apiError = '', submitLabel = 'Save application', cancelTo = '/applications', cancelState }) {
  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    resolver: zodResolver(applicationFormSchema),
    defaultValues: initialValues ?? emptyApplicationValues(),
  });
  useEffect(() => { if (initialValues) reset(initialValues); }, [initialValues, reset]);

  return (
    <form className="card application-form" onSubmit={handleSubmit(onSubmit)} noValidate>
      <FormSection id="form-role" title="The role" description="What you applied for, and where.">
        <FormField id="application-company" label="Company name" required marked error={errors.companyName?.message}>
          {(field) => <input className="input" autoComplete="off" placeholder="e.g. Northstar Labs" {...field} {...register('companyName')} />}
        </FormField>
        <FormField id="application-role" label="Role" required marked error={errors.role?.message}>
          {(field) => <input className="input" autoComplete="off" placeholder="e.g. Software Developer Intern" {...field} {...register('role')} />}
        </FormField>
        <FormField id="application-url" label="Job URL" className="field-wide" error={errors.jobUrl?.message}>
          {(field) => <input className="input" type="url" autoComplete="off" placeholder="https://company.com/careers/role" {...field} {...register('jobUrl')} />}
        </FormField>
      </FormSection>
      <FormSection id="form-progress" title="Progress" description="Where it stands today.">
        <FormField id="application-status" label="Status" error={errors.status?.message}>
          {(field) => <SelectInput {...field} {...register('status')}>{APPLICATION_STATUSES.map((status) => <option key={status}>{status}</option>)}</SelectInput>}
        </FormField>
        <FormField id="application-date" label="Application date" error={errors.applicationDate?.message}>
          {(field) => <input className="input" type="date" {...field} {...register('applicationDate')} />}
        </FormField>
      </FormSection>
      <FormSection id="form-details" title="Details" description="Anything that helps you prepare.">
        <FormField id="application-notes" label="Notes" className="field-wide" error={errors.notes?.message}>
          {(field) => <textarea className="input" rows="4" placeholder="People to follow up with, interview prep, reminders" {...field} {...register('notes')} />}
        </FormField>
        <FormField id="application-description" label="Job description" className="field-wide" error={errors.jobDescription?.message}>
          {(field) => <textarea className="input" rows="5" placeholder="Paste the parts of the posting you want to keep" {...field} {...register('jobDescription')} />}
        </FormField>
      </FormSection>
      <div className="form-footer">
        {apiError && <Alert tone="error">{apiError}</Alert>}
        <div className="form-actions">
          <Link className="button button-secondary" to={cancelTo} state={cancelState}>Cancel</Link>
          <button className="button button-primary" type="submit" disabled={busy}>{busy ? <><span className="spinner" aria-hidden="true" />Saving…</> : submitLabel}</button>
        </div>
      </div>
    </form>
  );
}
