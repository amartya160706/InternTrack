import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import ApplicationForm from '../features/applications/ApplicationForm.jsx';
import { AuthProvider } from '../features/auth/AuthContext.jsx';
import LoginPage from '../pages/LoginPage.jsx';
import RegisterPage from '../pages/RegisterPage.jsx';

vi.mock('../lib/api.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
  readSessionToken: vi.fn(() => null),
  clearSessionToken: vi.fn(),
  SESSION_TOKEN_KEY: 'interntrack.token',
}));

const forms = [
  {
    name: 'sign-in', submit: 'Sign in', ui: <AuthProvider><LoginPage /></AuthProvider>,
    errors: { 'Email address': 'Enter a valid email address.', Password: 'Enter your password.' },
  },
  {
    name: 'registration', submit: 'Create account', ui: <AuthProvider><RegisterPage /></AuthProvider>,
    hints: { Password: 'At least 10 characters.' },
    errors: {
      'Full name': 'Enter your full name.', 'Email address': 'Enter a valid email address.',
      Password: 'Use at least 10 characters.', 'Confirm password': 'Confirm your password.',
    },
  },
  {
    name: 'application', submit: 'Save application', ui: <ApplicationForm onSubmit={vi.fn()} />,
    errors: { 'Company name *': 'Enter the company name.', 'Role *': 'Enter the position or role.' },
  },
];

describe.each(forms)('$name form errors', ({ ui, submit, errors, hints = {} }) => {
  it('reads each message together with its field, and only while there is an error', async () => {
    render(<MemoryRouter>{ui}</MemoryRouter>);
    const fields = Object.entries(errors).map(([label, message]) => ({ field: screen.getByLabelText(label), message, hint: hints[label] }));
    for (const { field, hint } of fields) {
      expect(field).toBeRequired();
      expect(field).toHaveAttribute('aria-invalid', 'false');
      if (hint) expect(field).toHaveAccessibleDescription(hint);
      else expect(field).not.toHaveAttribute('aria-describedby');
    }

    fireEvent.click(screen.getByRole('button', { name: submit }));
    await waitFor(() => expect(fields[0].field).toHaveAttribute('aria-invalid', 'true'));
    for (const { field, message } of fields) expect(field).toHaveAccessibleDescription(message);
    expect(fields[0].field).toHaveFocus();
  });
});
