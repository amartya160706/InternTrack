import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import StageGlyph from '../../components/common/StageGlyph.jsx';
import { APPLICATION_STATUSES } from '../../lib/constants.js';
import { countOf } from '../../lib/format.js';

/**
 * How the applications spread over the statuses: one bar split into parts, and a list with the exact numbers.
 * The bar is hidden from assistive technology because the list says the same in text. Each row opens the
 * matching applications and, while pointed at, picks out its part of the bar.
 */
export default function StatusPipeline({ statusCounts }) {
  const [highlighted, setHighlighted] = useState(null);
  const rows = APPLICATION_STATUSES.map((status) => ({ status, count: statusCounts?.[status] ?? 0 }));
  const total = rows.reduce((sum, { count }) => sum + count, 0);

  return (
    <section className="card pipeline" aria-labelledby="pipeline-title">
      <div className="card-header">
        <div>
          <h2 id="pipeline-title">Pipeline</h2>
          <p>{total ? 'Where your applications stand' : 'Add your first application to see your progress.'}</p>
        </div>
      </div>
      <div className="pipeline-bar" aria-hidden="true">
        {rows.filter(({ count }) => count > 0).map(({ status, count }) => (
          <span key={status} data-status={status} data-faded={highlighted !== null && highlighted !== status} style={{ flexGrow: count }} title={`${status}: ${countOf(count, 'application')}`} />
        ))}
      </div>
      <ul className="pipeline-list" aria-label="Applications by status" onMouseLeave={() => setHighlighted(null)}>
        {rows.map(({ status, count }) => (
          <li key={status}>
            <Link to={`/applications?status=${status}`} onMouseEnter={() => setHighlighted(count ? status : null)} onFocus={() => setHighlighted(count ? status : null)} onBlur={() => setHighlighted(null)}>
              <StageGlyph status={status} />
              <span className="pipeline-name">{status}</span>{' '}
              <strong>{count}</strong>{' '}
              <span className="pipeline-share">{total ? Math.round((count / total) * 100) : 0}%</span>
              <ChevronRight size={16} aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
