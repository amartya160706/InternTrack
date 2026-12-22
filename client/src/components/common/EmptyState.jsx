/** The brand's steps with a stretch still to go. */
function StepsArt() {
  return (
    <svg className="empty-state-art" viewBox="0 0 144 88" aria-hidden="true" focusable="false">
      <path className="steps-art-line" d="M6 82h34V62h20" />
      <path className="steps-art-gap" d="M60 62h16V42h34V22h22" />
      <circle className="steps-art-goal" cx="132" cy="11" r="7" />
    </svg>
  );
}

/** Says why there is nothing here and offers the next step. `level` keeps the heading order of the page correct. */
export default function EmptyState({ title, level: Heading = 'h2', role, children, actions }) {
  return (
    <div className="empty-state" role={role}>
      <StepsArt />
      <Heading>{title}</Heading>
      <p>{children}</p>
      {actions && <div className="empty-state-actions">{actions}</div>}
    </div>
  );
}
