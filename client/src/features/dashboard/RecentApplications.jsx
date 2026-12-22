import { ArrowRight, Building2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import { formatApplicationDate } from '../../lib/format.js';

export default function RecentApplications({ applications }) {
  return (
    <section className="surface-card recent-card">
      <div className="section-heading"><div><h2>Recent applications</h2><p>Your latest activity at a glance</p></div><Link className="subtle-link" to="/applications">View all <ArrowRight size={15} /></Link></div>
      {applications.length === 0 ? <div className="inline-empty"><span className="inline-empty-icon"><Building2 size={19} /></span><div><strong>No applications yet</strong><p>Add your first opportunity and keep your search in one place.</p></div><Link className="text-button" to="/applications/new">Add one</Link></div> : <div className="recent-list">{applications.map((application) => <Link to={`/applications/${application._id}`} className="recent-row" key={application._id}><div className="company-monogram">{application.companyName?.slice(0, 1)?.toUpperCase() || 'C'}</div><div className="recent-company"><strong>{application.companyName}</strong><span>{application.role}</span></div><StatusBadge status={application.status} /><time>{formatApplicationDate(application.applicationDate)}</time></Link>)}</div>}
    </section>
  );
}
