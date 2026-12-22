import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App.jsx';
import ApplicationDetailsPage from '../pages/ApplicationDetailsPage.jsx';
import ApplicationsPage from '../pages/ApplicationsPage.jsx';
import api from '../lib/api.js';

vi.mock('../lib/api.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
  readSessionToken: vi.fn(() => null),
  clearSessionToken: vi.fn(),
  SESSION_TOKEN_KEY: 'interntrack.token',
}));

const application = {
  _id: '65bb00000000000000000001',
  companyName: 'Northstar Labs',
  role: 'Developer Intern',
  status: 'Interview',
  applicationDate: '2026-04-02T00:00:00.000Z',
  jobDescription: 'Build tools for students.',
  jobUrl: 'https://jobs.example.test/1',
  notes: 'Follow up next week.',
};

describe('frontend workflows', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.sessionStorage.clear();
  });

  it('renders application details and opens its edit route', async () => {
    api.get.mockResolvedValue({ data: { application } });
    render(<MemoryRouter initialEntries={[`/applications/${application._id}`]}><Routes>
      <Route path="/applications/:id" element={<ApplicationDetailsPage />} />
      <Route path="/applications/:id/edit" element={<h1>Edit application form</h1>} />
    </Routes></MemoryRouter>);
    expect(await screen.findByRole('heading', { name: 'Northstar Labs' })).toBeInTheDocument();
    expect(screen.getByText('Build tools for students.')).toBeInTheDocument();
    expect(screen.getByText('Follow up next week.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('link', { name: 'Edit' }));
    expect(await screen.findByRole('heading', { name: 'Edit application form' })).toBeInTheDocument();
  });

  it('requires delete confirmation before deleting an application', async () => {
    api.get.mockResolvedValue({ data: { application } });
    api.delete.mockResolvedValue({ data: { message: 'Application deleted.' } });
    render(<MemoryRouter initialEntries={[`/applications/${application._id}`]}><Routes>
      <Route path="/applications/:id" element={<ApplicationDetailsPage />} />
      <Route path="/applications" element={<h1>Applications list</h1>} />
    </Routes></MemoryRouter>);
    await screen.findByRole('heading', { name: 'Northstar Labs' });
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    expect(api.delete).not.toHaveBeenCalled();
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Delete application' }));
    expect(await screen.findByRole('heading', { name: 'Applications list' })).toBeInTheDocument();
    expect(api.delete).toHaveBeenCalledWith(`/applications/${application._id}`);
  });

  it('requests the next application page when pagination is used', async () => {
    api.get.mockImplementation((_path, { params }) => Promise.resolve({ data: {
      applications: [{ _id: `application-${params.page}`, companyName: 'Northstar Labs', role: 'Developer Intern', status: 'Applied', applicationDate: '2026-04-02T00:00:00.000Z' }],
      pagination: { totalRecords: 25, totalPages: 3, currentPage: params.page, limit: 10 },
    } }));
    render(<MemoryRouter><ApplicationsPage /></MemoryRouter>);
    expect(await screen.findByText('25 applications found')).toBeInTheDocument();
    fireEvent.click(await screen.findByRole('button', { name: /Next/ }));
    await waitFor(() => expect(api.get).toHaveBeenLastCalledWith('/applications', expect.objectContaining({
      params: expect.objectContaining({ page: 2 }),
    })));
  });

  it('logs out and returns the user to the login page', async () => {
    api.post.mockResolvedValue({ data: { token: 'test-session-token', user: { id: 'test-user', name: 'Morgan Student', email: 'morgan@example.com' } } });
    api.get.mockResolvedValue({ data: { totalApplications: 1, statusCounts: { Applied: 0, Assessment: 0, Interview: 1, Offered: 0, Rejected: 0 }, recentApplications: [application] } });
    render(<MemoryRouter initialEntries={['/login']}><App /></MemoryRouter>);
    fireEvent.change(await screen.findByLabelText('Email address'), { target: { value: 'morgan@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'correct-length-password' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('heading', { name: 'Welcome back, Morgan' })).toBeInTheDocument();
    fireEvent.click((await screen.findAllByRole('button', { name: 'Log out' }))[0]);
    expect(await screen.findByLabelText('Email address')).toBeInTheDocument();
  });
});
