import { STAGES } from '../../lib/constants.js';

/**
 * The four stages as rising steps with the current one marked. Only the current status is stored, so earlier
 * steps mean "behind this stage", not "completed". A rejected application has left the track: no step is marked.
 */
export default function StageTrack({ status }) {
  const current = STAGES.indexOf(status);
  return (
    <ol className="steps stage-track" aria-label="Application stages">
      {STAGES.map((stage, index) => (
        <li key={stage} data-status={stage} data-reached={index < current} aria-current={index === current ? 'step' : undefined}>{stage}</li>
      ))}
    </ol>
  );
}
