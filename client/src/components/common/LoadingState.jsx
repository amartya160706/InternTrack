/** Announces that something is loading. `skeleton` replaces the spinner with a preview of the layout to come. */
export default function LoadingState({ label = 'Loading…', fullScreen = false, skeleton }) {
  if (skeleton) return <div role="status"><span className="sr-only">{label}</span><div aria-hidden="true">{skeleton}</div></div>;
  return <div className={`loading-state${fullScreen ? ' loading-screen' : ''}`} role="status"><span className="spinner" />{label}</div>;
}
