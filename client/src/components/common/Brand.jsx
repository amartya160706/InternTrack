import { Link } from 'react-router-dom';

/** The InternTrack mark: steps that lead up to a goal. StageGlyph and StageTrack repeat the same shape. */
function BrandMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <path className="brand-steps" d="M3 28h8v-7h8v-7h8v-3" />
      <circle className="brand-goal" cx="27" cy="4.5" r="3.5" />
    </svg>
  );
}

/** Logo and name. With `to` it is a link (the way home); without it, plain branding. */
export default function Brand({ to, inverse = false, onClick }) {
  const className = `brand${inverse ? ' brand-inverse' : ''}`;
  const content = <><BrandMark />InternTrack</>;
  if (!to) return <span className={className}>{content}</span>;
  return <Link to={to} className={className} onClick={onClick} aria-label="InternTrack, go to dashboard">{content}</Link>;
}
