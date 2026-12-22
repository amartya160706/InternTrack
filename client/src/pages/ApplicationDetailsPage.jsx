import { useEffect, useState } from 'react';
import { ExternalLink, Pencil, Trash2 } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../lib/api.js';
import { APPLICATION_STATUSES } from '../lib/constants.js';
import { applicationDay, formatApplicationDate, formatDate, formatDaysAgo, getErrorMessage } from '../lib/format.js';
import Alert from '../components/common/Alert.jsx';
import BackLink from '../components/common/BackLink.jsx';
import LoadingState from '../components/common/LoadingState.jsx';
import Monogram from '../components/common/Monogram.jsx';
import SelectInput from '../components/common/SelectInput.jsx';
import StatusBadge from '../components/common/StatusBadge.jsx';
import DeleteApplicationDialog from '../features/applications/DeleteApplicationDialog.jsx';
import StageTrack from '../features/applications/StageTrack.jsx';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import useListPath from '../hooks/useListPath.js';
import useRouteNotice from '../hooks/useRouteNotice.js';

function Fact({ label, children }) {
  return <div><dt>{label}</dt><dd>{children}</dd></div>;
}

function LongText({ id, title, text, empty }) {
  return (
    <section className="card detail-text" aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      {text ? <p>{text}</p> : <p className="detail-empty">{empty}</p>}
    </section>
  );
}

export default function ApplicationDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const listPath = useListPath();
  const [application, setApplication] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [statusBusy, setStatusBusy] = useState(false);
  const [statusError, setStatusError] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [notice, setNotice] = useRouteNotice();
  useDocumentTitle(application ? `${application.companyName} · ${application.role}` : 'Application details');

  useEffect(() => {
    const controller = new AbortController();
    api.get(`/applications/${id}`, { signal: controller.signal })
      .then(({ data }) => setApplication(data.application))
      .catch((requestError) => { if (requestError.code !== 'ERR_CANCELED') setLoadError(getErrorMessage(requestError, 'Could not load this application.')); });
    return () => controller.abort();
  }, [id]);

  // Moving an application along (Applied, Interview, Offered) is the most common edit, so it takes one step here.
  async function changeStatus(event) {
    const status = event.target.value;
    setStatusBusy(true);
    setStatusError('');
    setNotice('');
    try {
      const { data } = await api.patch(`/applications/${id}`, { status });
      setApplication(data.application);
      setNotice(`Status updated to ${status}.`);
    } catch (requestError) {
      setStatusError(getErrorMessage(requestError, 'Could not update the status.'));
    } finally {
      setStatusBusy(false);
    }
  }

  const back = <BackLink to={listPath}>Back to applications</BackLink>;
  if (loadError) return <>{back}<Alert tone="error">{loadError}</Alert></>;
  if (!application) return <>{back}<LoadingState label="Loading application details…" /></>;

  const { companyName, role, status, applicationDate, jobDescription, notes, jobUrl, createdAt, updatedAt } = application;
  return (
    <>
      {back}
      <header className="detail-header">
        <Monogram name={companyName} large />
        <div className="detail-heading">
          <h1>{companyName}</h1>
          <p>{role}</p>
        </div>
        <div className="detail-actions">
          <Link className="button button-secondary" to={`/applications/${id}/edit`} state={{ list: listPath }}><Pencil size={16} aria-hidden="true" />Edit</Link>
          <button className="button button-danger-quiet" type="button" onClick={() => setConfirming(true)}><Trash2 size={16} aria-hidden="true" />Delete</button>
        </div>
      </header>
      {notice && <Alert tone="success" className="page-alert" onDismiss={() => setNotice('')}>{notice}</Alert>}
      <section className="card detail-progress" aria-labelledby="progress-title">
        <div className="detail-status">
          <h2 id="progress-title">Status</h2>
          <StatusBadge status={status} />
          <label className="filter">
            <span>Change to</span>
            <SelectInput aria-label="Update status" value={status} onChange={changeStatus} disabled={statusBusy}>
              {APPLICATION_STATUSES.map((item) => <option key={item}>{item}</option>)}
            </SelectInput>
          </label>
        </div>
        {statusError && <Alert tone="error">{statusError}</Alert>}
        <StageTrack status={status} />
      </section>
      <div className="detail-grid">
        <section className="card detail-facts" aria-labelledby="facts-title">
          <h2 id="facts-title">Key facts</h2>
          <dl>
            <Fact label="Applied on">{formatApplicationDate(applicationDate)}<span className="date-age">{formatDaysAgo(applicationDay(applicationDate))}</span></Fact>
            <Fact label="Last updated">{formatDate(updatedAt)}<span className="date-age">{formatDaysAgo(updatedAt)}</span></Fact>
            <Fact label="Added to InternTrack">{formatDate(createdAt)}</Fact>
            <Fact label="Job posting">{jobUrl ? <a className="link detail-link" href={jobUrl} target="_blank" rel="noreferrer noopener">Open posting<ExternalLink size={14} aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span></a> : 'No link saved'}</Fact>
          </dl>
        </section>
        <div className="detail-main">
          <LongText id="notes-title" title="Notes" text={notes} empty="No notes yet. Edit this application to add some." />
          <LongText id="description-title" title="Job description" text={jobDescription} empty="No description saved." />
        </div>
      </div>
      {confirming && (
        <DeleteApplicationDialog
          application={application}
          onCancel={() => setConfirming(false)}
          onDeleted={() => navigate(listPath, { replace: true, state: { notice: `${companyName} application deleted.` } })}
        />
      )}
    </>
  );
}
