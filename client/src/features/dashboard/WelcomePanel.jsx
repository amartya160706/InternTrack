import { Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { countOf, formatApplicationDate } from '../../lib/format.js';
import { describe, summarize } from './summary.js';

function Figure({ label, value, note }) {
  return (
    <div className="figure">
      <dt>{label}</dt>
      <dd className="figure-value">{value ?? <span className="skeleton" />}</dd>
      <dd className="figure-note">{note}</dd>
    </div>
  );
}

/** Greeting, quick actions and key figures. Until the statistics have loaded, or if they cannot, no figure is shown. */
export default function WelcomePanel({ name, stats, failed }) {
  const firstName = name.trim().split(/\s+/)[0];
  const summary = stats && summarize(stats);
  const latest = stats?.recentApplications?.[0]?.applicationDate;
  const missing = failed ? '–' : undefined;
  const waiting = failed ? 'Your numbers are not available right now.' : 'Getting your latest numbers…';
  return (
    <section className="welcome" aria-labelledby="welcome-title">
      <div className="welcome-intro">
        <div>
          <h1 id="welcome-title">{summary?.total === 0 ? 'Welcome' : 'Welcome back'}, {firstName}</h1>
          <p>{summary ? describe(summary) : waiting}</p>
        </div>
        <div className="welcome-actions">
          <Link className="button button-inverse" to="/applications/new"><Plus size={18} aria-hidden="true" />Add application</Link>
          <Link className="button button-inverse-quiet" to="/applications">View applications</Link>
        </div>
      </div>
      <dl className="figures">
        <Figure label="Total applications" value={summary?.total ?? missing} note={latest ? `Latest on ${formatApplicationDate(latest)}` : 'Every role you add'} />
        <Figure label="In progress" value={summary?.inProgress ?? missing} note="Applied, assessment or interview" />
        <Figure label="Heard back" value={summary ? (summary.heardBackShare === null ? '–' : `${summary.heardBackShare}%`) : missing} note={summary?.total ? `${summary.heardBack} of ${summary.total} moved past Applied` : 'Share that moved past Applied'} />
        <Figure label="Offers" value={summary?.offers ?? missing} note={summary?.offers ? `From ${countOf(summary.total, 'application')}` : 'None so far'} />
      </dl>
    </section>
  );
}
