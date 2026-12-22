import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import ErrorBoundary from './ErrorBoundary.jsx';

function Broken() {
  throw new Error('render failure');
}

describe('ErrorBoundary', () => {
  it('shows a recovery message instead of a blank page when a component crashes', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    // jsdom also reports the thrown error on window; swallow it so the test output stays clean.
    const swallow = (event) => event.preventDefault();
    window.addEventListener('error', swallow);
    render(<ErrorBoundary><Broken /></ErrorBoundary>);
    window.removeEventListener('error', swallow);
    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong');
    expect(screen.getByRole('button', { name: 'Reload the page' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to your dashboard' })).toHaveAttribute('href', '/dashboard');
    log.mockRestore();
  });

  it('renders its children when nothing fails', () => {
    render(<ErrorBoundary><p>All good</p></ErrorBoundary>);
    expect(screen.getByText('All good')).toBeInTheDocument();
  });
});
