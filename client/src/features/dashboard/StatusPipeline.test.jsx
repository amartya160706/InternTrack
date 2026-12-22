import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import StatusPipeline from './StatusPipeline.jsx';

const counts = { Applied: 4, Assessment: 1, Interview: 2, Offered: 1, Rejected: 0 };
const renderPipeline = (statusCounts) => render(<MemoryRouter><StatusPipeline statusCounts={statusCounts} /></MemoryRouter>);
const parts = (container) => [...container.querySelectorAll('.pipeline-bar > span')];

describe('StatusPipeline', () => {
  it('gives every status, its count and its share as text, so the bar is not the only source of the numbers', () => {
    renderPipeline(counts);
    const list = screen.getByRole('list', { name: 'Applications by status' });
    expect(within(list).getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Applied 4 50%', 'Assessment 1 13%', 'Interview 2 25%', 'Offered 1 13%', 'Rejected 0 0%',
    ]);
  });

  it('opens the matching applications from every row', () => {
    renderPipeline(counts);
    const links = within(screen.getByRole('list', { name: 'Applications by status' })).getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['Applied', 'Assessment', 'Interview', 'Offered', 'Rejected'].map((status) => `/applications?status=${status}`));
  });

  it('draws one part per status that has applications, sized by its count and hidden from assistive technology', () => {
    const { container } = renderPipeline(counts);
    expect(container.querySelector('.pipeline-bar')).toHaveAttribute('aria-hidden', 'true');
    expect(parts(container).map((part) => [part.dataset.status, part.style.flexGrow])).toEqual([['Applied', '4'], ['Assessment', '1'], ['Interview', '2'], ['Offered', '1']]);
  });

  it('picks out the matching part of the bar while a row has focus', () => {
    const { container } = renderPipeline(counts);
    const row = screen.getByRole('link', { name: /Interview/ });
    fireEvent.focus(row);
    expect(parts(container).filter((part) => part.dataset.faded === 'false').map((part) => part.dataset.status)).toEqual(['Interview']);
    fireEvent.blur(row);
    expect(parts(container).every((part) => part.dataset.faded === 'false')).toBe(true);
  });

  it('invites the user to add a first application while there is nothing to draw', () => {
    const { container } = renderPipeline({ Applied: 0, Assessment: 0, Interview: 0, Offered: 0, Rejected: 0 });
    expect(screen.getByText('Add your first application to see your progress.')).toBeInTheDocument();
    expect(parts(container)).toHaveLength(0);
  });
});
