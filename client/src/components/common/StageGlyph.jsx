import { STAGES } from '../../lib/constants.js';

const BARS = [4, 7, 10, 13];

/** Status icon: rising bars filled up to the current stage, or a cross when the application is closed. */
export default function StageGlyph({ status }) {
  const reached = STAGES.indexOf(status) + 1;
  return (
    <svg className="stage-glyph" data-status={status} viewBox="0 0 15 13" aria-hidden="true" focusable="false">
      {status === 'Rejected'
        ? <path d="M3 2l9 9M12 2l-9 9" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        : BARS.map((height, index) => (
          <rect key={height} data-reached={index < reached} x={index * 4} y={13 - height} width="3" height={height} rx="0.75" />
        ))}
    </svg>
  );
}
