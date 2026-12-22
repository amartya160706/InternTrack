import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, ExternalLink, FileText, History, Pencil, StickyNote, Trash2 } from 'lucide-react';
import api from '../lib/api.js';
import { formatApplicationDate, formatDate, getErrorMessage } from '../lib/format.js';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';
import LoadingState from '../components/common/LoadingState.jsx';
import StatusBadge from '../components/common/StatusBadge.jsx';
import { APPLICATION_STATUSES } from '../lib/constants.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

export default function ApplicationDetailsPage() {
  const { id } = useParams();
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [statusBusy, setStatusBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const location = useLocation();
  const navigate = useNavigate();
  useDocumentTitle(application ? `${application.companyName} · ${application.role}` : 'Application details');

  useEffect(() => {
    if (location.state?.notice) {
      setNotice(location.state.notice);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  useEffect(() => {
    const controller = new AbortController();
    api.get(`/applications/${id}`, { signal: controller.signal })
      .then(({ data }) => setApplication(data.application))
      .catch((requestError) => { if (requestError.code !== 'ERR_CANCELED') setError(getErrorMessage(requestError, 'Could not load this application.')); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [id]);

  // Moving an application along (Applied -> Interview -> Offered) is the most common edit, so it gets a one-step control.
  async function changeStatus(event) {
    const nextStatus = event.target.value;
    if (nextStatus === application.status) return;
    setStatusBusy(true);
    setError('');
    try {
      const { data } = await api.patch(`/applications/${id}`, { status: nextStatus });
      setApplication(data.application);
      setNotice(`Status updated to ${nextStatus}.`);
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not update the status.'));
    } finally {
      setStatusBusy(false);
    }
  }

  async function removeApplication() {
    setBusy(true);
    setError('');
    try {
      await api.delete(`/applications/${id}`);
      navigate('/applications', { replace: true, state: { notice: `${application.companyName} application deleted.` } });
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not delete this application.'));
      setConfirming(false);
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <div className="page-content"><LoadingState label="Loading application details…" /></div>;
  if (error && !application) return <div className="page-content"><div className="form-alert" role="alert">{error}</div><Link className="button button-quiet" to="/applications"><ArrowLeft size={16} /> Back to applications</Link></div>;

  return <div className="page-content detail-page-content">
    {notice && <div className="success-alert" role="status">{notice}<button type="button" aria-label="Dismiss notification" onClick={() => setNotice('')}>×</button></div>}
    {error && <div className="form-alert" role="alert">{error}</div>}
    <Link className="back-link" to="/applications"><ArrowLeft size={16} /> All applications</Link>
    <section className="surface-card detail-hero"><div className="detail-company-icon">{application.companyName?.slice(0, 1)?.toUpperCase()}</div><div className="detail-title"><p className="welcome-eyebrow">APPLICATION</p><h2>{application.companyName}</h2><p>{application.role}</p><div className="detail-meta"><StatusBadge status={application.status} /><span><CalendarDays size={15} /> Applied {formatApplicationDate(application.applicationDate)}</span></div></div><div className="detail-actions"><label className="status-update"><span className="sr-only">Update status</span><select value={application.status} onChange={changeStatus} disabled={statusBusy} title="Update status">{APPLICATION_STATUSES.map((status) => <option key={status}>{status}</option>)}</select></label><Link className="button button-quiet" to={`/applications/${id}/edit`}><Pencil size={16} /> Edit</Link><button className="button button-danger-quiet" type="button" onClick={() => setConfirming(true)}><Trash2 size={16} /> Delete</button></div></section>
    <div className="detail-grid"><section className="surface-card detail-section"><div className="detail-section-heading"><FileText size={17} /><h3>Job description</h3></div>{application.jobDescription ? <p className="detail-copy">{application.jobDescription}</p> : <p className="detail-muted">No description added.</p>}</section><section className="surface-card detail-section"><div className="detail-section-heading"><StickyNote size={17} /><h3>Notes</h3></div>{application.notes ? <p className="detail-copy">{application.notes}</p> : <p className="detail-muted">No notes yet.</p>}</section><section className="surface-card detail-section"><div className="detail-section-heading"><ExternalLink size={17} /><h3>Job posting</h3></div>{application.jobUrl ? <a className="job-link" href={application.jobUrl} target="_blank" rel="noreferrer noopener">Open job posting <ExternalLink size={15} /></a> : <p className="detail-muted">No job URL added.</p>}</section><section className="surface-card detail-section detail-timestamps"><div className="detail-section-heading"><History size={17} /><h3>Record</h3></div><div className="detail-timestamp-rows"><div><span>Created</span><strong>{formatDate(application.createdAt)}</strong></div><div><span>Last updated</span><strong>{formatDate(application.updatedAt)}</strong></div></div></section></div>
    {confirming && <ConfirmDialog title="Delete this application?" message={`This will permanently remove the ${application.role} application at ${application.companyName}.`} busy={busy} onCancel={() => setConfirming(false)} onConfirm={removeApplication} />}
  </div>;
}
