import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import api from '../lib/api.js';
import { getErrorMessage } from '../lib/format.js';
import ApplicationForm from '../features/applications/ApplicationForm.jsx';
import { applicationToFormValues, todayInputValue } from '../features/applications/applicationValidation.js';
import LoadingState from '../components/common/LoadingState.jsx';

export default function ApplicationFormPage() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(editing);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!editing) return undefined;
    const controller = new AbortController();
    api.get(`/applications/${id}`, { signal: controller.signal })
      .then(({ data }) => setApplication(data.application))
      .catch((requestError) => { if (requestError.code !== 'ERR_CANCELED') setError(getErrorMessage(requestError, 'Could not load this application.')); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [editing, id]);

  const initialValues = useMemo(() => application ? applicationToFormValues(application) : {
    companyName: '', role: '', jobDescription: '', status: 'Applied', applicationDate: todayInputValue(), jobUrl: '', notes: '',
  }, [application]);

  async function submit(values) {
    setBusy(true);
    setError('');
    const payload = values;
    try {
      const { data } = editing
        ? await api.patch(`/applications/${id}`, payload)
        : await api.post('/applications', payload);
      const saved = data.application;
      navigate(`/applications/${saved._id}`, { replace: true, state: { notice: editing ? 'Application updated.' : 'Application added.' } });
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not save this application.'));
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <div className="page-content"><LoadingState label="Loading application…" /></div>;
  if (error && editing && !application) return <div className="page-content"><div className="form-alert" role="alert">{error}</div><Link className="button button-quiet" to="/applications"><ArrowLeft size={16} /> Back to applications</Link></div>;

  return <div className="page-content form-page-content"><div className="form-page-intro"><Link className="back-link" to={editing ? `/applications/${id}` : '/applications'}><ArrowLeft size={16} /> Back</Link><p className="welcome-eyebrow">{editing ? 'KEEP IT CURRENT' : 'SAVE THE OPPORTUNITY'}</p><h2>{editing ? 'Update application' : 'Add an application'}</h2><p>{editing ? 'Keep the details and next steps up to date.' : 'Add the details now. You can update the status as things move forward.'}</p></div><section className="surface-card form-card"><ApplicationForm initialValues={initialValues} onSubmit={submit} busy={busy} apiError={error} editing={editing} /></section></div>;
}
