export default function LoadingState({ label = 'Loading…', fullScreen = false }) {
  return <div className={`loading-state${fullScreen ? ' loading-screen' : ''}`} role="status"><span className="spinner" />{label}</div>;
}
