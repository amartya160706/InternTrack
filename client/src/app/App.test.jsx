import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App.jsx';
import { AuthProvider } from '../features/auth/AuthContext.jsx';
import ProtectedRoute from '../features/auth/ProtectedRoute.jsx';
import ApplicationsPage from '../pages/ApplicationsPage.jsx';
import ApplicationForm from '../features/applications/ApplicationForm.jsx';
import api, { readSessionToken } from '../lib/api.js';
import LoginPage from '../pages/LoginPage.jsx';
import RegisterPage from '../pages/RegisterPage.jsx';

vi.mock('../lib/api.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
  readSessionToken: vi.fn(() => null),
  clearSessionToken: vi.fn(),
  SESSION_TOKEN_KEY: 'interntrack.token',
}));

function renderInRouter(ui, initialEntries = ['/']) {
  return render(<MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>);
}

describe('InternTrack frontend', () => {
  beforeEach(() => vi.clearAllMocks());

  it('shows login form validation messages', async () => {
    renderInRouter(<AuthProvider><LoginPage /></AuthProvider>, ['/login']);
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Enter a valid email address.')).toBeInTheDocument();
    expect(screen.getByText('Enter your password.')).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
  });

  it('validates registration fields and matching passwords', async () => {
    renderInRouter(<AuthProvider><RegisterPage /></AuthProvider>, ['/register']);
    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Morgan Student' } });
    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'morgan@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'valid-password-one' } });
    fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: 'valid-password-two' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByText('Passwords do not match.')).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
  });

  it('redirects protected routes to login when there is no session', async () => {
    renderInRouter(<AuthProvider><Routes><Route element={<ProtectedRoute />}><Route path="/dashboard" element={<h1>Private dashboard</h1>} /></Route><Route path="/login" element={<h1>Sign in to InternTrack</h1>} /></Routes></AuthProvider>, ['/dashboard']);
    expect(await screen.findByRole('heading', { name: 'Sign in to InternTrack' })).toBeInTheDocument();
    expect(screen.queryByText('Private dashboard')).not.toBeInTheDocument();
  });

  it('renders dashboard statistics from the API response', async () => {
    readSessionToken.mockReturnValue('stored-token');
    const stats = {
      totalApplications: 7,
      statusCounts: { Applied: 2, Assessment: 1, Interview: 2, Offered: 1, Rejected: 1 },
      recentApplications: [],
    };
    api.get.mockImplementation((path) => Promise.resolve({ data: path === '/auth/me' ? { user: { name: 'Morgan Student', email: 'morgan@example.com' } } : stats }));
    renderInRouter(<App />, ['/dashboard']);
    expect(await screen.findByText('You’re tracking 7 applications. 5 are in progress and 1 has an offer.')).toBeInTheDocument();
    const figure = (label) => within(screen.getByText(label, { selector: 'dt' }).parentElement);
    expect(figure('Total applications').getByText('7')).toBeInTheDocument();
    expect(figure('In progress').getByText('5')).toBeInTheDocument();
    expect(figure('Heard back').getByText('71%')).toBeInTheDocument();
    expect(figure('Offers').getByText('1')).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith('/applications/stats', expect.objectContaining({ signal: expect.any(AbortSignal) }));
    readSessionToken.mockReturnValue(null);
  });

  it('says so when the statistics cannot be loaded, shows no numbers, and loads them on the next try', async () => {
    readSessionToken.mockReturnValue('stored-token');
    let available = false;
    api.get.mockImplementation((path) => {
      if (path === '/auth/me') return Promise.resolve({ data: { user: { name: 'Morgan Student', email: 'morgan@example.com' } } });
      if (!available) return Promise.reject({ response: { data: { error: { message: 'Database unavailable.' } } } });
      return Promise.resolve({ data: { totalApplications: 2, statusCounts: { Applied: 2 }, recentApplications: [] } });
    });
    const { container } = renderInRouter(<App />, ['/dashboard']);
    expect(await screen.findByRole('alert')).toHaveTextContent('Database unavailable.');
    expect(screen.getByText('Your numbers are not available right now.')).toBeInTheDocument();
    expect([...container.querySelectorAll('.figure-value')].map((figure) => figure.textContent)).toEqual(['–', '–', '–', '–']);
    available = true;
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('You’re tracking 2 applications. 2 are in progress.')).toBeInTheDocument();
    readSessionToken.mockReturnValue(null);
  });

  it('renders the application list returned by the API', async () => {
    api.get.mockResolvedValue({ data: {
      applications: [{
        _id: 'application-1', companyName: 'Northstar Labs', role: 'Developer Intern',
        status: 'Interview', applicationDate: '2026-04-02T00:00:00.000Z', updatedAt: '2026-04-03T00:00:00.000Z',
      }],
      pagination: { totalRecords: 1, totalPages: 1, currentPage: 1, limit: 10 },
    } });
    renderInRouter(<ApplicationsPage />);
    expect((await screen.findAllByRole('link', { name: 'Northstar Labs' })).length).toBeGreaterThan(0);
    expect(screen.getAllByText('Developer Intern').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Interview').length).toBeGreaterThan(0);
  });

  it('sends search and status filters to the applications API', async () => {
    api.get.mockResolvedValue({ data: {
      applications: [], pagination: { totalRecords: 0, totalPages: 0, currentPage: 1, limit: 10 },
    } });
    renderInRouter(<ApplicationsPage />);
    fireEvent.change(screen.getByLabelText('Search company or role'), { target: { value: 'Northstar' } });
    fireEvent.change(screen.getByLabelText('Filter by status'), { target: { value: 'Interview' } });
    await waitFor(() => expect(api.get).toHaveBeenLastCalledWith('/applications', expect.objectContaining({
      params: expect.objectContaining({ search: 'Northstar', status: 'Interview', page: 1 }),
    })));
  });

  it('submits a validated application form', async () => {
    const onSubmit = vi.fn();
    renderInRouter(<ApplicationForm onSubmit={onSubmit} />);
    fireEvent.change(screen.getByLabelText(/Company name/), { target: { value: 'Northstar Labs' } });
    fireEvent.change(screen.getByLabelText(/^Role/), { target: { value: 'Developer Intern' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save application' }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      companyName: 'Northstar Labs', role: 'Developer Intern', status: 'Applied',
    }), expect.anything()));
  });

  it('surfaces API authentication errors to the user', async () => {
    api.post.mockRejectedValue({ response: { status: 401, data: { error: { message: 'Invalid email or password.' } } } });
    renderInRouter(<AuthProvider><LoginPage /></AuthProvider>, ['/login']);
    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'morgan@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'correct-length-password' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password.');
  });
});
