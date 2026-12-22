import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import StatusChart from './StatusChart.jsx';

const counts = { Applied: 4, Assessment: 1, Interview: 2, Offered: 1, Rejected: 0 };

describe('StatusChart', () => {
  it('gives every status and its count as text, so the drawn chart is not the only source of the numbers', () => {
    render(<StatusChart statusCounts={counts} />);
    const legend = screen.getByRole('list', { name: 'Applications by status' });
    expect(within(legend).getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Applied4', 'Assessment1', 'Interview2', 'Offered1', 'Rejected0',
    ]);
    expect(screen.getByText('8')).toBeInTheDocument();
    expect(screen.getByText('tracked')).toBeInTheDocument();
  });

  it('hides the drawn donut from assistive technology and keeps it out of the Tab order', () => {
    const { container } = render(<StatusChart statusCounts={counts} />);
    const graphic = container.querySelector('.donut-graphic');
    expect(graphic).toHaveAttribute('aria-hidden', 'true');
    expect(graphic.querySelectorAll('[tabindex="0"]')).toHaveLength(0);
    expect(graphic.querySelectorAll('.recharts-pie-sector').length).toBeGreaterThan(0);
  });

  it('invites the user to add a first application instead of drawing an empty ring', () => {
    const { container } = render(<StatusChart statusCounts={{ Applied: 0, Assessment: 0, Interview: 0, Offered: 0, Rejected: 0 }} />);
    expect(screen.getByText('Add your first application to see your progress.')).toBeInTheDocument();
    expect(container.querySelector('.donut-graphic')).toBeNull();
  });
});
