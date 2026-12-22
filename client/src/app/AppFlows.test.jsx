import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App.jsx';
import ApplicationDetailsPage from '../pages/ApplicationDetailsPage.jsx';
import ApplicationFormPage from '../pages/ApplicationFormPage.jsx';
import ApplicationsPage from '../pages/ApplicationsPage.jsx';
import NotFoundPage from '../pages/NotFoundPage.jsx';
import api, { readSessionToken } from '../lib/api.js';

vi.mock('../lib/api.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
  readSessionToken: vi.fn(() => null),
  clearSessionToken: vi.fn(),
  SESSION_TOKEN_KEY: 'interntrack.token',
}));

const user = { id: 'user-1', name: 'Maya Fernandes', email: 'maya@example.test' };
const emptyStats = { totalApplications: 0, statusCounts: { Applied: 0, Assessment: 0, Interview: 0, Offered: 0, Rejected: 0 }, recentApplications: [] };
const application = {
  _id: '65bb00000000000000000001', companyName: 'Northstar Labs', role: 'Developer Intern', status: 'Interview',
  applicationDate: '2026-04-02T00:00:00.000Z', jobDescription: '', jobUrl: '', notes: '',
  createdAt: '2026-04-02T00:00:00.000Z', updatedAt: '2026-04-03T00:00:00.000Z',
};
const oneInterview = { totalApplications: 1, statusCounts: { ...emptyStats.statusCounts, Interview: 1 }, recentApplications: [application] };
const page = (rows, totals = {}) => ({ data: { applications: rows, pagination: { totalRecords: rows.length, totalPages: 1, currentPage: 1, limit: 10, ...totals } } });

function routesFor(path) {
  return (
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/applications" element={<ApplicationsPage />} />
        <Route path="/applications/new" element={<ApplicationFormPage />} />
        <Route path="/applications/:id" element={<ApplicationDetailsPage />} />
        <Route path="/applications/:id/edit" element={<ApplicationFormPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  readSessionToken.mockReturnValue(null);
  window.sessionStorage.clear();
});

describe('authentication flows', () => {
  it('registers an account, stores the session token and opens the dashboard', async () => {
    api.post.mockResolvedValue({ data: { token: 'new-session-token', user } });
    api.get.mockResolvedValue({ data: emptyStats });
    render(<MemoryRouter initialEntries={['/register']}><App /></MemoryRouter>);
    fireEvent.change(await screen.findByLabelText('Full name'), { target: { value: 'Maya Fernandes' } });
    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'maya@example.test' } });
    fireEvent.change(screen.getByLabelText('Password', { exact: true }), { target: { value: 'a-long-enough-password' } });
    fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: 'a-long-enough-password' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByRole('heading', { name: 'Welcome, Maya' })).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledWith('/auth/register', { name: 'Maya Fernandes', email: 'maya@example.test', password: 'a-long-enough-password' });
    expect(window.sessionStorage.getItem('interntrack.token')).toBe('new-session-token');
  });

  it('shows the server message when the email is already registered', async () => {
    api.post.mockRejectedValue({ response: { status: 409, data: { error: { message: 'An account with this email already exists.' } } } });
    render(<MemoryRouter initialEntries={['/register']}><App /></MemoryRouter>);
    fireEvent.change(await screen.findByLabelText('Full name'), { target: { value: 'Maya' } });
    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'maya@example.test' } });
    fireEvent.change(screen.getByLabelText('Password', { exact: true }), { target: { value: 'a-long-enough-password' } });
    fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: 'a-long-enough-password' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('An account with this email already exists.');
  });

  it('restores an existing session from the stored token', async () => {
    readSessionToken.mockReturnValue('stored-token');
    api.get.mockImplementation((path) => Promise.resolve({ data: path === '/auth/me' ? { user } : oneInterview }));
    render(<MemoryRouter initialEntries={['/dashboard']}><App /></MemoryRouter>);
    expect(await screen.findByRole('heading', { name: 'Welcome back, Maya' })).toBeInTheDocument();
    expect(screen.getAllByText('Maya Fernandes').length).toBeGreaterThan(0);
  });

  it('sends the user to the login page when the stored token is rejected', async () => {
    readSessionToken.mockReturnValue('expired-token');
    api.get.mockRejectedValue({ response: { status: 401 } });
    render(<MemoryRouter initialEntries={['/applications']}><App /></MemoryRouter>);
    expect(await screen.findByRole('heading', { name: 'Sign in to InternTrack' })).toBeInTheDocument();
  });

  it('signs the user out when the API reports the session has expired mid-use', async () => {
    readSessionToken.mockReturnValue('stored-token');
    api.get.mockImplementation((path) => Promise.resolve({ data: path === '/auth/me' ? { user } : oneInterview }));
    render(<MemoryRouter initialEntries={['/dashboard']}><App /></MemoryRouter>);
    await screen.findByRole('heading', { name: 'Welcome back, Maya' });
    act(() => { window.dispatchEvent(new Event('interntrack:unauthorized')); });
    expect(await screen.findByRole('heading', { name: 'Sign in to InternTrack' })).toBeInTheDocument();
  });
});

describe('layout and navigation', () => {
  beforeEach(() => {
    readSessionToken.mockReturnValue('stored-token');
    api.get.mockImplementation((path) => Promise.resolve({ data: path === '/auth/me' ? { user } : oneInterview }));
  });

  it('offers a skip link and titles the tab after the page', async () => {
    render(<MemoryRouter initialEntries={['/dashboard']}><App /></MemoryRouter>);
    await screen.findByRole('heading', { name: 'Welcome back, Maya' });
    const skipLink = screen.getByRole('link', { name: 'Skip to main content' });
    expect(skipLink).toHaveAttribute('href', '#main-content');
    fireEvent.click(skipLink);
    expect(screen.getByRole('main')).toHaveFocus();
    expect(document.title).toBe('Dashboard · InternTrack');
  });

  it('hides the off-screen mobile menu from keyboards and screen readers until it is opened', async () => {
    const { container } = render(<MemoryRouter initialEntries={['/dashboard']}><App /></MemoryRouter>);
    await screen.findByRole('heading', { name: 'Welcome back, Maya' });
    const drawer = container.querySelector('.mobile-drawer');
    expect(drawer).toHaveAttribute('aria-hidden', 'true');
    expect(drawer).toHaveAttribute('inert');
    fireEvent.click(screen.getByRole('button', { name: 'Open navigation' }));
    expect(drawer).toHaveAttribute('aria-hidden', 'false');
    expect(drawer).not.toHaveAttribute('inert');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(drawer).toHaveAttribute('aria-hidden', 'true');
  });

  it('puts the top bar in a header outside <main>, so it is a banner landmark and no content sits outside a landmark', async () => {
    const { container } = render(<MemoryRouter initialEntries={['/dashboard']}><App /></MemoryRouter>);
    await screen.findByRole('heading', { name: 'Welcome back, Maya' });
    const topbar = container.querySelector('.topbar');
    expect(topbar.tagName).toBe('HEADER');
    expect(topbar.closest('main')).toBeNull();
    expect(screen.getByRole('main')).toBeInTheDocument();
  });

  it('answers unknown addresses with a page that leads back to the dashboard', () => {
    render(routesFor('/no/such/page'));
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to your dashboard' })).toHaveAttribute('href', '/dashboard');
  });
});

describe('application list behaviour', () => {
  it('keeps the current rows on screen while a new search loads', async () => {
    let resolveSearch;
    api.get.mockResolvedValueOnce(page([application]));
    api.get.mockImplementationOnce(() => new Promise((resolve) => { resolveSearch = resolve; }));
    render(routesFor('/applications'));
    expect((await screen.findAllByRole('link', { name: 'Northstar Labs' })).length).toBeGreaterThan(0);
    fireEvent.change(screen.getByLabelText('Search company or role'), { target: { value: 'north' } });
    expect(await screen.findByText('Updating your list…')).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Northstar Labs' }).length).toBeGreaterThan(0);
    await act(async () => { resolveSearch(page([application])); });
    expect(await screen.findByText('1 application found')).toBeInTheDocument();
  });

  it('names the sort-order button after the text it shows and says what pressing it will do', async () => {
    api.get.mockResolvedValue(page([application]));
    render(routesFor('/applications'));
    await screen.findAllByRole('link', { name: 'Northstar Labs' });
    const newestFirst = screen.getByRole('button', { name: 'Newest first, switch to Oldest first' });
    expect(newestFirst).toHaveTextContent('Newest first');
    fireEvent.click(newestFirst);
    const oldestFirst = await screen.findByRole('button', { name: 'Oldest first, switch to Newest first' });
    expect(oldestFirst).toHaveTextContent('Oldest first');
    await waitFor(() => expect(api.get).toHaveBeenLastCalledWith('/applications', expect.objectContaining({ params: expect.objectContaining({ order: 'asc' }) })));
  });

  it('goes back one page when the only row on the last page is deleted', async () => {
    api.get.mockImplementation((_path, { params }) => Promise.resolve(params.page === 2
      ? page([application], { totalRecords: 11, totalPages: 2, currentPage: 2 })
      : page([{ ...application, _id: 'other' }], { totalRecords: 10, totalPages: 1, currentPage: 1 })));
    api.delete.mockResolvedValue({ data: {} });
    render(routesFor('/applications'));
    await screen.findByText('10 applications found');
    // Move to page 2 by pretending the list has more pages.
    api.get.mockImplementation((_path, { params }) => Promise.resolve(page(
      [{ ...application, _id: `row-${params.page}` }], { totalRecords: 11, totalPages: 2, currentPage: params.page },
    )));
    fireEvent.change(screen.getByLabelText('Search company or role'), { target: { value: 'x' } });
    await screen.findByText('Page 1 of 2');
    fireEvent.click(screen.getByRole('button', { name: /Next/ }));
    await screen.findByText('Page 2 of 2');
    fireEvent.click(screen.getAllByRole('button', { name: 'Delete Northstar Labs' })[0]);
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Delete application' }));
    await waitFor(() => expect(api.get).toHaveBeenLastCalledWith('/applications', expect.objectContaining({ params: expect.objectContaining({ page: 1 }) })));
    expect(await screen.findByRole('status')).toHaveTextContent('Northstar Labs application deleted.');
  });

  it('shows an error with a retry button when the list cannot be loaded', async () => {
    api.get.mockRejectedValueOnce({ response: { data: { error: { message: 'Database unavailable.' } } } });
    api.get.mockResolvedValueOnce(page([application]));
    render(routesFor('/applications'));
    expect(await screen.findByRole('alert')).toHaveTextContent('Database unavailable.');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect((await screen.findAllByRole('link', { name: 'Northstar Labs' })).length).toBeGreaterThan(0);
  });

  it('shows a first-run message with a link to add an application, and no search or filters yet', async () => {
    api.get.mockResolvedValue(page([], { totalPages: 0 }));
    render(routesFor('/applications'));
    expect(await screen.findByRole('heading', { name: 'Your list is ready' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Add an application' })).toHaveAttribute('href', '/applications/new');
    expect(screen.queryByRole('search')).not.toBeInTheDocument();
  });

  it('offers to clear filters when a search matches nothing, and brings the list back', async () => {
    let showAll;
    api.get.mockResolvedValueOnce(page([application]));
    api.get.mockResolvedValueOnce(page([], { totalPages: 0 }));
    api.get.mockImplementationOnce(() => new Promise((resolve) => { showAll = resolve; }));
    render(routesFor('/applications'));
    await screen.findByText('1 application found');
    fireEvent.change(screen.getByLabelText('Search company or role'), { target: { value: 'zzz' } });
    expect(await screen.findByRole('heading', { name: 'No matching applications' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(await screen.findByText('Updating your list…')).toBeInTheDocument();
    // The list is on its way, so the page must not claim for a moment that there are no applications.
    expect(screen.queryByRole('heading', { name: 'Your list is ready' })).not.toBeInTheDocument();
    await act(async () => { showAll(page([application])); });
    expect(await screen.findByText('1 application found')).toBeInTheDocument();
  });
});

describe('creating, editing and updating an application', () => {
  it('creates an application from the form and opens its details page', async () => {
    api.post.mockResolvedValue({ data: { application } });
    api.get.mockResolvedValue({ data: { application } });
    render(routesFor('/applications/new'));
    fireEvent.change(await screen.findByLabelText(/Company name/), { target: { value: 'Northstar Labs' } });
    fireEvent.change(screen.getByLabelText(/^Role/), { target: { value: 'Developer Intern' } });
    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'Assessment' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save application' }));
    expect(await screen.findByRole('heading', { name: 'Northstar Labs' })).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledWith('/applications', expect.objectContaining({ companyName: 'Northstar Labs', role: 'Developer Intern', status: 'Assessment' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Application added.');
  });

  it('keeps the user on the form and shows the message when saving fails', async () => {
    api.post.mockRejectedValue({ response: { data: { error: { message: 'Request validation failed.' } } } });
    render(routesFor('/applications/new'));
    fireEvent.change(await screen.findByLabelText(/Company name/), { target: { value: 'Northstar Labs' } });
    fireEvent.change(screen.getByLabelText(/^Role/), { target: { value: 'Developer Intern' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save application' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Request validation failed.');
    expect(screen.getByRole('button', { name: 'Save application' })).toBeEnabled();
  });

  it('shows client-side validation errors before sending anything', async () => {
    render(routesFor('/applications/new'));
    fireEvent.change(await screen.findByLabelText('Job URL'), { target: { value: 'javascript:alert(1)' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save application' }));
    expect(await screen.findByText('Enter the company name.')).toBeInTheDocument();
    expect(screen.getByText('Enter the position or role.')).toBeInTheDocument();
    expect(screen.getByText('Enter a full link that starts with https:// or http://.')).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
  });

  it('loads an application into the edit form and saves only through PATCH', async () => {
    api.get.mockResolvedValue({ data: { application } });
    api.patch.mockResolvedValue({ data: { application: { ...application, role: 'Senior Intern' } } });
    render(routesFor(`/applications/${application._id}/edit`));
    const role = await screen.findByLabelText(/^Role/);
    expect(role).toHaveValue('Developer Intern');
    expect(screen.getByLabelText('Application date')).toHaveValue('2026-04-02');
    fireEvent.change(role, { target: { value: 'Senior Intern' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(api.patch).toHaveBeenCalledWith(`/applications/${application._id}`, expect.objectContaining({ role: 'Senior Intern' })));
    expect(api.post).not.toHaveBeenCalled();
  });

  it('moves an application to a new status in one step from the details page', async () => {
    api.get.mockResolvedValue({ data: { application } });
    api.patch.mockResolvedValue({ data: { application: { ...application, status: 'Offered' } } });
    render(routesFor(`/applications/${application._id}`));
    await screen.findByRole('heading', { name: 'Northstar Labs' });
    fireEvent.change(screen.getByRole('combobox', { name: 'Update status' }), { target: { value: 'Offered' } });
    expect(await screen.findByRole('status')).toHaveTextContent('Status updated to Offered.');
    expect(api.patch).toHaveBeenCalledWith(`/applications/${application._id}`, { status: 'Offered' });
    expect(screen.getByRole('combobox', { name: 'Update status' })).toHaveValue('Offered');
  });

  it('keeps the old status and explains the problem when the status update fails', async () => {
    api.get.mockResolvedValue({ data: { application } });
    api.patch.mockRejectedValue({ response: { data: { error: { message: 'Could not save right now.' } } } });
    render(routesFor(`/applications/${application._id}`));
    await screen.findByRole('heading', { name: 'Northstar Labs' });
    fireEvent.change(screen.getByRole('combobox', { name: 'Update status' }), { target: { value: 'Rejected' } });
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not save right now.');
    expect(screen.getByRole('combobox', { name: 'Update status' })).toHaveValue('Interview');
  });

  it('shows an error page for an application that does not exist', async () => {
    api.get.mockRejectedValue({ response: { status: 404, data: { error: { message: 'Application not found.' } } } });
    render(routesFor(`/applications/${application._id}`));
    expect(await screen.findByRole('alert')).toHaveTextContent('Application not found.');
    expect(screen.getByRole('link', { name: /Back to applications/ })).toBeInTheDocument();
  });
});
