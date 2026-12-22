import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../lib/api.js';
import { getErrorMessage } from '../lib/format.js';
import Alert from '../components/common/Alert.jsx';
import BackLink from '../components/common/BackLink.jsx';
import LoadingState from '../components/common/LoadingState.jsx';
import PageHeader from '../components/common/PageHeader.jsx';
import ApplicationForm from '../features/applications/ApplicationForm.jsx';
import { applicationToFormValues } from '../features/applications/applicationValidation.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import useListPath from '../hooks/useListPath.js';

/** Adds an application, or edits one when the address contains its id. */
export default function ApplicationFormPage() {
  const { id } = useParams();
  const editing = Boolean(id);
  useDocumentTitle(editing ? 'Edit application' : 'Add application');
  const navigate = useNavigate();
  const listPath = useListPath();
  const [application, setApplication] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    if (!editing) return undefined;
    const controller = new AbortController();
    api.get(`/applications/${id}`, { signal: controller.signal })
      .then(({ data }) => setApplication(data.application))
      .catch((requestError) => { if (requestError.code !== 'ERR_CANCELED') setLoadError(getErrorMessage(requestError, 'Could not load this application.')); });
    return () => controller.abort();
  }, [editing, id]);

  const initialValues = useMemo(() => (application ? applicationToFormValues(application) : undefined), [application]);

  async function submit(values) {
    setBusy(true);
    setSaveError('');
    try {
      const { data } = editing
        ? await api.patch(`/applications/${id}`, values)
        : await api.post('/applications', values);
      const notice = editing ? 'Application updated.' : 'Application added.';
      navigate(`/applications/${data.application._id}`, { replace: true, state: { notice, list: listPath } });
    } catch (requestError) {
      setSaveError(getErrorMessage(requestError, 'Could not save this application.'));
      setBusy(false);
    }
  }

  let content;
  if (loadError) content = <Alert tone="error">{loadError}</Alert>;
  else if (editing && !application) content = <LoadingState label="Loading application…" />;
  else {
    content = <ApplicationForm
      initialValues={initialValues}
      onSubmit={submit}
      busy={busy}
      apiError={saveError}
      submitLabel={editing ? 'Save changes' : 'Save application'}
      cancelTo={editing ? `/applications/${id}` : listPath}
      cancelState={editing ? { list: listPath } : undefined}
    />;
  }

  return (
    <div className="page-narrow">
      <BackLink to={listPath}>Back to applications</BackLink>
      <PageHeader
        title={editing ? 'Edit application' : 'Add an application'}
        description={editing && application ? `${application.role} at ${application.companyName}` : !editing && 'Save the role now and update its status as you hear back.'}
      >
        <p className="required-note"><span className="field-required" aria-hidden="true">*</span> Required field</p>
      </PageHeader>
      {content}
    </div>
  );
}
