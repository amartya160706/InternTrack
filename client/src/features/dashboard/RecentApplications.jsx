import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import EmptyState from '../../components/common/EmptyState.jsx';
import Monogram from '../../components/common/Monogram.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import { formatApplicationDate } from '../../lib/format.js';

export default function RecentApplications({ applications }) {
  return (
    <section className="card recent" aria-labelledby="recent-title">
      <div className="card-header">
        <div>
          <h2 id="recent-title">Recent applications</h2>
          <p>Newest first, by application date</p>
        </div>
        {applications.length > 0 && <Link className="link-arrow" to="/applications">View all<ArrowRight size={16} aria-hidden="true" /></Link>}
      </div>
      {applications.length === 0 ? (
        <EmptyState title="No applications yet" level="h3" actions={<Link className="button button-primary" to="/applications/new">Add your first application</Link>}>
          The roles you apply for show up here, with their status and date.
        </EmptyState>
      ) : (
        <ul className="recent-list">
          {applications.map((application) => (
            <li key={application._id}>
              <Link to={`/applications/${application._id}`}>
                <Monogram name={application.companyName} />
                <span className="company-role"><strong>{application.companyName}</strong><span>{application.role}</span></span>
                <StatusBadge status={application.status} />
                <span className="recent-date">{formatApplicationDate(application.applicationDate)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
