import Brand from '../../components/common/Brand.jsx';
import { STAGES } from '../../lib/constants.js';

/** Two halves: what InternTrack is about on the left, the form on the right. Small screens show only the form. */
export default function AuthPageShell({ title, description, children, footer }) {
  return (
    <div className="auth-shell">
      <aside className="auth-story" aria-label="About InternTrack">
        <Brand inverse />
        <div className="auth-story-copy">
          <p className="auth-story-title">Keep your internship search on track.</p>
          <p>One place for every application, from the day you apply to the day you hear back.</p>
        </div>
        <ol className="steps auth-steps" aria-label="The stages of an application">
          {STAGES.map((stage) => <li key={stage}>{stage}</li>)}
        </ol>
      </aside>
      <main className="auth-main">
        <div className="auth-panel">
          <div className="auth-panel-brand"><Brand /></div>
          <h1>{title}</h1>
          <p className="auth-description">{description}</p>
          {children}
          <p className="auth-switch">{footer}</p>
        </div>
      </main>
    </div>
  );
}
