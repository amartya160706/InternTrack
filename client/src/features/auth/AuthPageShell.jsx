import { BriefcaseBusiness, CheckCircle2, Compass } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function AuthPageShell({ title, eyebrow, description, children, footer }) {
  return (
    <main className="auth-shell">
      <section className="auth-story">
        <Link className="brand auth-brand" to="/login"><span className="brand-mark"><BriefcaseBusiness size={19} /></span>InternTrack</Link>
        <div className="auth-story-copy">
          <div className="auth-story-icon"><Compass size={22} /></div>
          <p className="auth-story-kicker">A BETTER WAY TO MOVE FORWARD</p>
          <h1>Your internship journey, in one place.</h1>
          <p>Keep every application organized, know what needs your attention, and stay ready for what comes next.</p>
          <ul>
            <li><CheckCircle2 size={17} /> Track every opportunity</li>
            <li><CheckCircle2 size={17} /> Keep interviews and notes close</li>
            <li><CheckCircle2 size={17} /> See your progress clearly</li>
          </ul>
        </div>
        <span className="auth-side-foot">A focused search starts with a clear view.</span>
      </section>
      <section className="auth-form-area">
        <div className="auth-form-card">
          <div className="auth-mobile-brand"><span className="brand-mark"><BriefcaseBusiness size={19} /></span>InternTrack</div>
          <p className="form-eyebrow">{eyebrow}</p>
          <h2>{title}</h2>
          <p className="auth-description">{description}</p>
          {children}
          <div className="auth-switch">{footer}</div>
        </div>
        <p className="auth-legal">Keep your search organized. Keep your next step in view.</p>
      </section>
    </main>
  );
}
