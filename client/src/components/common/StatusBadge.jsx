import StageGlyph from './StageGlyph.jsx';

export default function StatusBadge({ status = 'Applied' }) {
  return <span className="status-badge" data-status={status}><StageGlyph status={status} />{status}</span>;
}
