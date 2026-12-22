import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import RecentApplications from './RecentApplications.jsx';

const rows = [
  { _id: 'a1', companyName: 'Northstar Labs', role: 'Backend Developer Intern', status: 'Interview', applicationDate: '2026-12-15T00:00:00.000Z' },
  { _id: 'a2', companyName: 'Harbor Cloud', role: 'Cloud Engineering Intern', status: 'Offered', applicationDate: '2026-11-28T00:00:00.000Z' },
];
const renderList = (applications) => render(<MemoryRouter><RecentApplications applications={applications} /></MemoryRouter>);
const shownAs = (year, month, day) => new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: 'numeric' }).format(new Date(year, month - 1, day));

describe('RecentApplications', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('links every row to its application and shows the role and status', () => {
    renderList(rows);
    const northstar = screen.getByRole('link', { name: /Northstar Labs/ });
    expect(northstar).toHaveAttribute('href', '/applications/a1');
    expect(northstar).toHaveTextContent('Backend Developer Intern');
    expect(northstar).toHaveTextContent('Interview');
    expect(screen.getByRole('link', { name: /Harbor Cloud/ })).toHaveAttribute('href', '/applications/a2');
    expect(screen.getByRole('link', { name: 'View all' })).toHaveAttribute('href', '/applications');
  });

  it('shows the application date that was entered, also in time zones behind UTC', () => {
    vi.stubEnv('TZ', 'America/Los_Angeles');
    expect(new Date(rows[0].applicationDate).getDate()).toBe(14); // proves the time zone is active
    renderList(rows);
    expect(screen.getByRole('link', { name: /Northstar Labs/ })).toHaveTextContent(shownAs(2026, 12, 15));
  });

  it('offers to add a first application when there are none', () => {
    renderList([]);
    expect(screen.getByText('No applications yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Add your first application' })).toHaveAttribute('href', '/applications/new');
    expect(screen.queryByRole('link', { name: 'View all' })).not.toBeInTheDocument();
  });
});
