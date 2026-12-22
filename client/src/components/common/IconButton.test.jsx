import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import IconButton from './IconButton.jsx';

describe('IconButton', () => {
  it('is a button that cannot submit a form by accident, named by its label and not by its tooltip', () => {
    const onClick = vi.fn();
    render(<IconButton label="Delete Northstar Labs" tooltip="Delete" onClick={onClick}><svg /></IconButton>);
    const button = screen.getByRole('button', { name: 'Delete Northstar Labs' });
    expect(button).toHaveAttribute('type', 'button');
    expect(screen.getByText('Delete')).toHaveAttribute('aria-hidden', 'true');
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('is a link when it leads somewhere', () => {
    render(<MemoryRouter><IconButton to="/applications/1" label="View Northstar Labs details" tooltip="View"><svg /></IconButton></MemoryRouter>);
    expect(screen.getByRole('link', { name: 'View Northstar Labs details' })).toHaveAttribute('href', '/applications/1');
  });

  it('hides its tooltip on Escape until the pointer or the focus has left', () => {
    render(<IconButton label="Edit Northstar Labs" tooltip="Edit"><svg /></IconButton>);
    const button = screen.getByRole('button');
    fireEvent.keyDown(button, { key: 'Escape' });
    expect(button).toHaveAttribute('data-tooltip-dismissed');
    fireEvent.blur(button);
    expect(button).not.toHaveAttribute('data-tooltip-dismissed');
  });
});
