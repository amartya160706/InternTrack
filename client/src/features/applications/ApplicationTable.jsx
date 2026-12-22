import { useState } from 'react';
import { ArrowUpRight, Building2, CalendarDays, Pencil, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../../lib/api.js';
import { formatApplicationDate, formatDate } from '../../lib/format.js';
import { getErrorMessage } from '../../lib/format.js';
import ConfirmDialog from '../../components/common/ConfirmDialog.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';

function ApplicationCard({ application, onEdit, onDelete }) {
  return <article className="application-card"><div className="application-card-head"><div className="company-monogram">{application.companyName?.slice(0, 1)?.toUpperCase() || 'C'}</div><div className="application-card-title"><Link to={`/applications/${application._id}`}>{application.companyName}</Link><span>{application.role}</span></div><StatusBadge status={application.status} /></div><div className="application-card-date"><CalendarDays size={15} /> Applied {formatApplicationDate(application.applicationDate)}</div><div className="application-card-actions"><Link className="button button-quiet button-small" to={`/applications/${application._id}`}><ArrowUpRight size={15} /> Details</Link><button className="button button-quiet button-small" type="button" onClick={() => onEdit(application)}><Pencil size={15} /> Edit</button><button className="icon-button danger-icon" type="button" aria-label={`Delete ${application.companyName} application`} onClick={() => onDelete(application)}><Trash2 size={16} /></button></div></article>;
}

export default function ApplicationTable({ applications, onDeleted, onEdit }) {
  const [pendingDelete, setPendingDelete] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function confirmDelete() {
    setBusy(true);
    setError('');
    try {
      await api.delete(`/applications/${pendingDelete._id}`);
      setPendingDelete(null);
      onDeleted(pendingDelete);
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not delete this application.'));
    } finally {
      setBusy(false);
    }
  }

  return <>
    {error && <div className="form-alert table-alert" role="alert">{error}</div>}
    <div className="application-table-wrap"><table className="application-table"><thead><tr><th>Company &amp; role</th><th>Status</th><th>Applied</th><th>Updated</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{applications.map((application) => <tr key={application._id}><td><div className="table-company"><div className="company-monogram"><Building2 size={17} /></div><div><Link to={`/applications/${application._id}`} className="company-name">{application.companyName}</Link><span>{application.role}</span></div></div></td><td><StatusBadge status={application.status} /></td><td>{formatApplicationDate(application.applicationDate)}</td><td>{formatDate(application.updatedAt)}</td><td><div className="row-actions"><Link className="icon-button" to={`/applications/${application._id}`} aria-label={`View ${application.companyName} details`}><ArrowUpRight size={16} /></Link><button className="icon-button" type="button" aria-label={`Edit ${application.companyName}`} onClick={() => onEdit(application)}><Pencil size={15} /></button><button className="icon-button danger-icon" type="button" aria-label={`Delete ${application.companyName}`} onClick={() => setPendingDelete(application)}><Trash2 size={15} /></button></div></td></tr>)}</tbody></table></div>
    <div className="application-card-list">{applications.map((application) => <ApplicationCard key={application._id} application={application} onEdit={onEdit} onDelete={setPendingDelete} />)}</div>
    {pendingDelete && <ConfirmDialog title="Delete this application?" message={`This will permanently remove the ${pendingDelete.role} application at ${pendingDelete.companyName}.`} busy={busy} onCancel={() => setPendingDelete(null)} onConfirm={confirmDelete} />}
  </>;
}
