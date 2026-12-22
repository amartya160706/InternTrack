import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App.jsx';
import api, { clearSessionToken, readSessionToken } from '../lib/api.js';

vi.mock('../lib/api.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
  readSessionToken: vi.fn(),
  clearSessionToken: vi.fn(),
  SESSION_TOKEN_KEY: 'interntrack.token',
}));

const user = { id: 'user-1', name: 'Maya Fernandes', email: 'maya@example.test', createdAt: '2026-12-01T10:00:00.000Z' };
const application = {
  _id: '65bb00000000000000000001', companyName: 'Northstar Labs', role: 'Developer Intern', status: 'Interview',
  applicationDate: '2026-04-02T00:00:00.000Z', jobDescription: '', jobUrl: '', notes: '',
  createdAt: '2026-04-02T00:00:00.000Z', updatedAt: '2026-04-03T00:00:00.000Z',
};
const stats = { totalApplications: 1, statusCounts: { Applied: 0, Assessment: 0, Interview: 1, Offered: 0, Rejected: 0 }, recentApplications: [application] };
const details = `/applications/${application._id}`;

/** Stands in for the browser around the app: shows the address and has a Back button. */
function BrowserFrame() {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  return <div data-testid="browser"><span>{pathname + search}</span><button type="button" onClick={() => navigate(-1)}>Browser back</button></div>;
}

/** `visited` is the browser history, oldest first. The app opens on the last entry. */
function openApp(...visited) {
  return render(<MemoryRouter initialEntries={visited}><BrowserFrame /><App /></MemoryRouter>);
}

const address = () => screen.getByTestId('browser').querySelector('span').textContent;
const browserBack = () => fireEvent.click(screen.getByRole('button', { name: 'Browser back' }));
const heading = (name) => screen.findByRole('heading', { level: 1, name });
const sidebar = () => screen.getByRole('complementary', { name: 'Sidebar' });
const breadcrumb = () => screen.getByRole('navigation', { name: 'Breadcrumb' });
const trail = () => within(breadcrumb()).getAllByRole('listitem').map((item) => item.textContent);
const accountButton = () => screen.getByRole('button', { name: 'Account: Maya Fernandes' });

let signedIn;

beforeEach(() => {
  vi.resetAllMocks();
  window.sessionStorage.clear();
  signedIn = true;
  readSessionToken.mockImplementation(() => (signedIn ? 'stored-token' : null));
  clearSessionToken.mockImplementation(() => { signedIn = false; });
  api.get.mockImplementation((path, { params } = {}) => {
    if (path === '/auth/me') return Promise.resolve({ data: { user } });
    if (path === '/applications/stats') return Promise.resolve({ data: stats });
    if (path === '/applications') return Promise.resolve({ data: { applications: [application], pagination: { totalRecords: 25, totalPages: 3, currentPage: params.page, limit: 10 } } });
    return Promise.resolve({ data: { application } });
  });
  api.post.mockImplementation((path) => {
    if (path !== '/auth/login') return Promise.resolve({ data: { application } });
    signedIn = true;
    return Promise.resolve({ data: { token: 'new-token', user } });
  });
  api.patch.mockResolvedValue({ data: { application } });
  api.delete.mockResolvedValue({ data: {} });
});

async function signIn() {
  fireEvent.change(await screen.findByLabelText('Email address'), { target: { value: 'maya@example.test' } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'a-long-enough-password' } });
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
}

describe('logging out', () => {
  it('works from the account menu in the top bar', async () => {
    openApp('/applications');
    await heading('Applications');
    fireEvent.click(accountButton());
    const menu = document.getElementById(accountButton().getAttribute('aria-controls'));
    expect(menu).toHaveTextContent('Maya Fernandes');
    expect(menu).toHaveTextContent('maya@example.test');
    expect(menu).toHaveTextContent('Member since December 2026');
    fireEvent.click(within(menu).getByRole('button', { name: 'Log out' }));
    await heading('Sign in to InternTrack');
    expect(address()).toBe('/login');
    expect(clearSessionToken).toHaveBeenCalled();
    expect(screen.getByRole('status')).toHaveTextContent('You’re signed out.');
  });

  it('works from the sidebar', async () => {
    openApp('/dashboard');
    await heading('Welcome back, Maya');
    expect(sidebar()).toHaveTextContent('maya@example.test');
    fireEvent.click(within(sidebar()).getByRole('button', { name: 'Log out' }));
    await heading('Sign in to InternTrack');
    expect(address()).toBe('/login');
    expect(clearSessionToken).toHaveBeenCalled();
  });

  it('keeps every signed-in page closed afterwards, also with the Back button', async () => {
    openApp('/dashboard');
    fireEvent.click(await screen.findByRole('link', { name: 'View applications' }));
    fireEvent.click((await screen.findAllByRole('link', { name: 'Northstar Labs' }))[0]);
    await heading('Northstar Labs');
    fireEvent.click(within(sidebar()).getByRole('button', { name: 'Log out' }));
    await heading('Sign in to InternTrack');
    api.get.mockClear();

    for (let step = 0; step < 2; step += 1) {
      browserBack();
      await waitFor(() => expect(address()).toBe('/login'));
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Sign in to InternTrack');
      expect(screen.queryByText('Northstar Labs')).not.toBeInTheDocument();
    }
    expect(api.get).not.toHaveBeenCalled();
  });

  it('closes a page that the browser brings back from memory after the session has ended', async () => {
    openApp('/dashboard');
    await heading('Welcome back, Maya');
    const pageShow = (persisted) => act(() => { window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted })); });
    pageShow(true); // still signed in: nothing changes
    expect(await heading('Welcome back, Maya')).toBeInTheDocument();
    signedIn = false; // logged out on another page of the same tab
    pageShow(true);
    await heading('Sign in to InternTrack');
  });

  it('starts the next sign-in on the dashboard, not on the page of the last person', async () => {
    openApp(details);
    await heading('Northstar Labs');
    fireEvent.click(within(sidebar()).getByRole('button', { name: 'Log out' }));
    await signIn();
    await heading('Welcome back, Maya');
    expect(address()).toBe('/dashboard');
  });
});

describe('signing in', () => {
  it('returns to the page that was asked for, with its filters', async () => {
    signedIn = false;
    openApp('/applications?status=Interview');
    await signIn();
    await heading('Applications');
    expect(address()).toBe('/applications?status=Interview');
  });

  it('does not show the sign-in form to someone who already has a session', async () => {
    openApp('/login');
    await heading('Welcome back, Maya');
    expect(address()).toBe('/dashboard');
  });
});

describe('main navigation', () => {
  it('leads to the dashboard from the logo', async () => {
    openApp('/applications');
    await heading('Applications');
    fireEvent.click(within(sidebar()).getByRole('link', { name: 'InternTrack, go to dashboard' }));
    await heading('Welcome back, Maya');
    expect(address()).toBe('/dashboard');
  });

  it('opens each section from the sidebar and marks only the open one', async () => {
    openApp('/dashboard');
    await heading('Welcome back, Maya');
    const marked = () => within(sidebar()).getAllByRole('link').filter((link) => link.hasAttribute('aria-current')).map((link) => link.textContent);
    expect(marked()).toEqual(['Dashboard']);
    fireEvent.click(within(sidebar()).getByRole('link', { name: 'Applications' }));
    await heading('Applications');
    expect(marked()).toEqual(['Applications']);
    fireEvent.click(within(sidebar()).getByRole('link', { name: 'Add application' }));
    await heading('Add an application');
    expect(marked()).toEqual(['Add application']);
    fireEvent.click(within(sidebar()).getByRole('link', { name: 'Dashboard' }));
    await heading('Welcome back, Maya');
    expect(marked()).toEqual(['Dashboard']);
  });

  it('keeps "Applications" marked on the pages of one application', async () => {
    openApp(details);
    await heading('Northstar Labs');
    expect(within(sidebar()).getByRole('link', { name: 'Applications' })).toHaveAttribute('aria-current', 'true');
  });

  it('moves focus to the new page, so keyboard and screen reader users start at its content', async () => {
    openApp('/dashboard');
    await heading('Welcome back, Maya');
    fireEvent.click(within(sidebar()).getByRole('link', { name: 'Applications' }));
    await heading('Applications');
    expect(screen.getByRole('main')).toHaveFocus();
  });
});

describe('breadcrumb', () => {
  it.each([
    ['/dashboard', 'Welcome back, Maya', ['Dashboard']],
    ['/applications', 'Applications', ['Dashboard', 'Applications']],
    ['/applications/new', 'Add an application', ['Dashboard', 'Applications', 'Add application']],
    [details, 'Northstar Labs', ['Dashboard', 'Applications', 'Application details']],
    [`${details}/edit`, 'Edit application', ['Dashboard', 'Applications', 'Application details', 'Edit']],
  ])('shows the way to %s', async (path, title, expected) => {
    openApp(path);
    await heading(title);
    expect(trail()).toEqual(expected);
    expect(within(breadcrumb()).getByText(expected.at(-1))).toHaveAttribute('aria-current', 'page');
    expect(within(breadcrumb()).queryAllByRole('link').map((link) => link.textContent)).toEqual(expected.slice(0, -1));
  });

  it('leads back step by step', async () => {
    openApp(`${details}/edit`);
    await heading('Edit application');
    fireEvent.click(within(breadcrumb()).getByRole('link', { name: 'Application details' }));
    await heading('Northstar Labs');
    fireEvent.click(within(breadcrumb()).getByRole('link', { name: 'Applications' }));
    await heading('Applications');
    fireEvent.click(within(breadcrumb()).getByRole('link', { name: 'Dashboard' }));
    await heading('Welcome back, Maya');
  });
});

describe('back navigation', () => {
  const filtered = '/applications?status=Interview&page=2';

  it('returns from the details to the list with the same filters and page', async () => {
    openApp(filtered);
    fireEvent.click((await screen.findAllByRole('link', { name: 'Northstar Labs' }))[0]);
    await heading('Northstar Labs');
    fireEvent.click(screen.getByRole('link', { name: 'Back to applications' }));
    await heading('Applications');
    expect(address()).toBe(filtered);
    expect(screen.getByLabelText('Filter by status')).toHaveValue('Interview');
  });

  it('returns with the Back button to the place in the list where the person was, once the list has loaded', async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    openApp('/applications');
    const [link] = await screen.findAllByRole('link', { name: 'Northstar Labs' });
    window.scrollY = 640; // set by hand, because jsdom has no layout
    fireEvent.scroll(window);
    fireEvent.click(link);
    await heading('Northstar Labs');
    await waitFor(() => expect(scrollTo).toHaveBeenLastCalledWith(0, 0));
    scrollTo.mockClear();
    browserBack();
    await screen.findAllByRole('link', { name: 'Northstar Labs' });
    expect(scrollTo.mock.calls).toEqual([[0, 640]]);
    window.scrollY = 0;
    scrollTo.mockRestore();
  });

  it('remembers the list through editing and saving', async () => {
    openApp(filtered);
    fireEvent.click((await screen.findAllByRole('link', { name: 'Edit Northstar Labs' }))[0]);
    await screen.findByLabelText(/Company name/);
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    await heading('Northstar Labs');
    expect(await screen.findByText('Application updated.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('link', { name: 'Back to applications' }));
    await heading('Applications');
    expect(address()).toBe(filtered);
  });

  it('leads to the plain list when the application was opened from somewhere else', async () => {
    openApp('/dashboard');
    fireEvent.click(await screen.findByRole('link', { name: /Northstar Labs/ }));
    await heading('Northstar Labs');
    expect(screen.getByRole('link', { name: 'Back to applications' })).toHaveAttribute('href', '/applications');
  });

  it('cancels editing to the application, and adding to the list', async () => {
    openApp(`${details}/edit`);
    fireEvent.click(await screen.findByRole('link', { name: 'Cancel' }));
    await heading('Northstar Labs');
    expect(address()).toBe(details);
    fireEvent.click(within(sidebar()).getByRole('link', { name: 'Add application' }));
    await heading('Add an application');
    expect(screen.getByRole('link', { name: 'Back to applications' })).toHaveAttribute('href', '/applications');
    fireEvent.click(screen.getByRole('link', { name: 'Cancel' }));
    await heading('Applications');
    expect(address()).toBe('/applications');
  });

  it('offers a way back when an application cannot be loaded', async () => {
    api.get.mockImplementation((path) => (path === '/auth/me' ? Promise.resolve({ data: { user } }) : Promise.reject({ response: { status: 404, data: { error: { message: 'Application not found.' } } } })));
    openApp(`${details}/edit`);
    expect(await screen.findByRole('alert')).toHaveTextContent('Application not found.');
    expect(screen.getByRole('link', { name: 'Back to applications' })).toHaveAttribute('href', '/applications');
  });

  it('keeps the navigation on the not-found page and offers "Go back" only when there is a page to go back to', async () => {
    const direct = openApp('/no/such/page');
    await heading('Page not found');
    expect(sidebar()).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Go back' })).not.toBeInTheDocument();
    direct.unmount();

    openApp('/applications', '/no/such/page');
    await heading('Page not found');
    fireEvent.click(screen.getByRole('button', { name: 'Go back' }));
    await heading('Applications');
  });

  it('shows visitors without a session the not-found message alone', async () => {
    signedIn = false;
    openApp('/no/such/page');
    await heading('Page not found');
    expect(screen.queryByRole('complementary', { name: 'Sidebar' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to your dashboard' })).toHaveAttribute('href', '/dashboard');
  });
});

describe('account menu', () => {
  it('opens with the Down key on "Log out", and Escape returns to the button', async () => {
    openApp('/dashboard');
    await heading('Welcome back, Maya');
    accountButton().focus();
    expect(accountButton()).toHaveAttribute('aria-expanded', 'false');
    fireEvent.keyDown(accountButton(), { key: 'ArrowDown' });
    expect(accountButton()).toHaveAttribute('aria-expanded', 'true');
    const menu = document.getElementById(accountButton().getAttribute('aria-controls'));
    expect(within(menu).getByRole('button', { name: 'Log out' })).toHaveFocus();
    fireEvent.keyDown(document.activeElement, { key: 'Escape' });
    expect(accountButton()).toHaveAttribute('aria-expanded', 'false');
    expect(accountButton()).toHaveFocus();
  });

  it('closes when something else is clicked, receives focus or is opened', async () => {
    openApp('/dashboard');
    await heading('Welcome back, Maya');
    const expanded = () => accountButton().getAttribute('aria-expanded');
    fireEvent.click(accountButton());
    fireEvent.pointerDown(screen.getByRole('main'));
    expect(expanded()).toBe('false');

    fireEvent.click(accountButton());
    fireEvent.blur(accountButton(), { relatedTarget: screen.getByRole('main') });
    expect(expanded()).toBe('false');

    fireEvent.click(accountButton());
    fireEvent.click(within(sidebar()).getByRole('link', { name: 'Applications' }));
    await heading('Applications');
    expect(expanded()).toBe('false');
  });
});

describe('mobile navigation', () => {
  const openMenu = () => screen.getByRole('button', { name: 'Open navigation' });
  const drawer = () => screen.getByRole('dialog', { name: 'Navigation' });

  it('moves focus into the drawer, keeps the page behind it out of reach, and returns focus on Escape', async () => {
    const { container } = openApp('/dashboard');
    await heading('Welcome back, Maya');
    const menuButton = openMenu();
    menuButton.focus();
    fireEvent.click(menuButton);
    expect(within(drawer()).getByRole('button', { name: 'Close navigation' })).toHaveFocus();
    expect(container.querySelector('.app-body')).toHaveAttribute('inert');
    expect(container.querySelector('.skip-link')).toHaveAttribute('inert');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'Navigation' })).not.toBeInTheDocument();
    expect(container.querySelector('.app-body')).not.toHaveAttribute('inert');
    expect(menuButton).toHaveFocus();
  });

  it('opens a page and closes itself', async () => {
    openApp('/dashboard');
    await heading('Welcome back, Maya');
    fireEvent.click(openMenu());
    fireEvent.click(within(drawer()).getByRole('link', { name: 'Applications' }));
    await heading('Applications');
    expect(screen.queryByRole('dialog', { name: 'Navigation' })).not.toBeInTheDocument();
  });

  it('closes from its own button and from the backdrop', async () => {
    const { container } = openApp('/dashboard');
    await heading('Welcome back, Maya');
    fireEvent.click(openMenu());
    fireEvent.click(screen.getByRole('button', { name: 'Close navigation' }));
    expect(screen.queryByRole('dialog', { name: 'Navigation' })).not.toBeInTheDocument();
    fireEvent.click(openMenu());
    fireEvent.click(container.querySelector('.drawer-backdrop'));
    expect(screen.queryByRole('dialog', { name: 'Navigation' })).not.toBeInTheDocument();
  });

  it('offers log out in the drawer as well', async () => {
    openApp('/applications');
    await heading('Applications');
    fireEvent.click(openMenu());
    fireEvent.click(within(drawer()).getByRole('button', { name: 'Log out' }));
    await heading('Sign in to InternTrack');
  });

  it('closes when the screen becomes wide enough for the sidebar', async () => {
    let onWiden;
    window.matchMedia = vi.fn(() => ({ addEventListener: (_type, listener) => { onWiden = listener; }, removeEventListener: vi.fn() }));
    openApp('/dashboard');
    await heading('Welcome back, Maya');
    fireEvent.click(openMenu());
    act(() => onWiden({ matches: true }));
    expect(screen.queryByRole('dialog', { name: 'Navigation' })).not.toBeInTheDocument();
    delete window.matchMedia;
  });
});

describe('actions on an application in the list', () => {
  const rowAction = async (role, name) => (await screen.findAllByRole(role, { name }))[0];

  it('opens the details and the edit form', async () => {
    openApp('/applications');
    fireEvent.click(await rowAction('link', 'View Northstar Labs details'));
    await heading('Northstar Labs');
    browserBack();
    await heading('Applications');
    fireEvent.click(await rowAction('link', 'Edit Northstar Labs'));
    await heading('Edit application');
    expect(await screen.findByLabelText(/Company name/)).toHaveValue('Northstar Labs');
  });

  it('shows a failed deletion inside the dialog and lets the user try again', async () => {
    api.delete.mockRejectedValueOnce({ response: { data: { error: { message: 'Could not delete right now.' } } } });
    openApp('/applications');
    fireEvent.click(await rowAction('button', 'Delete Northstar Labs'));
    const dialog = screen.getByRole('alertdialog');
    expect(dialog).toHaveAccessibleDescription(/Developer Intern application at Northstar Labs/);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete application' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Could not delete right now.');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete application' }));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
    expect(screen.getByRole('status')).toHaveTextContent('Northstar Labs application deleted.');
    expect(api.delete).toHaveBeenCalledTimes(2);
  });

  it('deletes from the details page and returns to the list it came from', async () => {
    openApp('/applications?status=Interview');
    fireEvent.click(await rowAction('link', 'Northstar Labs'));
    await heading('Northstar Labs');
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Delete application' }));
    await heading('Applications');
    expect(address()).toBe('/applications?status=Interview');
    expect(await screen.findByText('Northstar Labs application deleted.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss notification' }));
    expect(screen.queryByText('Northstar Labs application deleted.')).not.toBeInTheDocument();
  });
});

describe('list filters in the address', () => {
  const lastRequest = () => api.get.mock.calls.filter(([path]) => path === '/applications').at(-1)[1].params;

  it('opens a filtered, sorted page straight from its address', async () => {
    openApp('/applications?search=north&status=Interview&sortBy=companyName&page=2');
    await screen.findByText('25 applications found');
    expect(lastRequest()).toEqual({ search: 'north', status: 'Interview', sortBy: 'companyName', order: 'asc', page: 2, limit: 10 });
    expect(screen.getByLabelText('Search company or role')).toHaveValue('north');
    expect(screen.getByRole('button', { name: 'A to Z, switch to Z to A' })).toBeInTheDocument();
  });

  it('writes every change to the address and goes back to page 1', async () => {
    openApp('/applications?page=2');
    await screen.findByText('Page 2 of 3');
    fireEvent.change(screen.getByLabelText('Search company or role'), { target: { value: ' north ' } });
    await waitFor(() => expect(address()).toBe('/applications?search=north'));
    fireEvent.change(screen.getByLabelText('Filter by status'), { target: { value: 'Offered' } });
    await waitFor(() => expect(address()).toBe('/applications?search=north&status=Offered'));
    fireEvent.change(screen.getByLabelText('Sort by'), { target: { value: 'updatedAt' } });
    await waitFor(() => expect(address()).toBe('/applications?search=north&status=Offered&sortBy=updatedAt'));
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    await waitFor(() => expect(address()).toBe('/applications'));
    expect(screen.getByLabelText('Search company or role')).toHaveValue('');
  });

  it('clears the search with the button inside the field and keeps the cursor there', async () => {
    openApp('/applications?search=north');
    await screen.findByText('25 applications found');
    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    await waitFor(() => expect(address()).toBe('/applications'));
    expect(screen.getByLabelText('Search company or role')).toHaveFocus();
  });

  it('sorts by a column heading: first in its usual direction, then turned around', async () => {
    openApp('/applications');
    await screen.findByText('25 applications found');
    const column = (name) => screen.getByRole('columnheader', { name });
    expect(column('Applied on')).toHaveAttribute('aria-sort', 'descending');
    fireEvent.click(within(column('Company and role')).getByRole('button'));
    await waitFor(() => expect(column('Company and role')).toHaveAttribute('aria-sort', 'ascending'));
    expect(column('Applied on')).not.toHaveAttribute('aria-sort');
    fireEvent.click(within(column('Company and role')).getByRole('button'));
    await waitFor(() => expect(column('Company and role')).toHaveAttribute('aria-sort', 'descending'));
    expect(address()).toBe('/applications?sortBy=companyName&order=desc');
  });

  it('goes back to the previous page of results with the Back button', async () => {
    openApp('/applications');
    fireEvent.click(await screen.findByRole('button', { name: 'Next' }));
    await screen.findByText('Page 2 of 3');
    expect(screen.getByText('Showing 11–20 of 25')).toBeInTheDocument();
    browserBack();
    await screen.findByText('Page 1 of 3');
  });

  it('shows the last page when the address points past it', async () => {
    openApp('/applications?page=99');
    await screen.findByText('Page 3 of 3');
    expect(address()).toBe('/applications?page=3');
  });
});
