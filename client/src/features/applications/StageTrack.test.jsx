import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import StageTrack from './StageTrack.jsx';

const steps = () => screen.getAllByRole('listitem').map((item) => [item.textContent, item.dataset.reached, item.getAttribute('aria-current')]);

describe('StageTrack', () => {
  it('marks the current stage and the ones behind it', () => {
    render(<StageTrack status="Interview" />);
    expect(steps()).toEqual([['Applied', 'true', null], ['Assessment', 'true', null], ['Interview', 'false', 'step'], ['Offered', 'false', null]]);
  });

  it('marks nothing for a rejected application, because its last stage is not recorded', () => {
    render(<StageTrack status="Rejected" />);
    expect(steps()).toEqual(['Applied', 'Assessment', 'Interview', 'Offered'].map((stage) => [stage, 'false', null]));
  });
});
