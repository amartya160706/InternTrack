import { useState } from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import ConfirmDialog from './ConfirmDialog.jsx';

function Harness(props) {
  return <><button type="button">Open dialog</button><ConfirmDialog title="Delete this application?" message="This cannot be undone." confirmLabel="Delete application" busyLabel="Deleting…" onConfirm={vi.fn()} onCancel={vi.fn()} {...props} /></>;
}

describe('ConfirmDialog', () => {
  it('announces itself as an alert dialog and starts focus on the safe choice', () => {
    render(<Harness />);
    const dialog = screen.getByRole('alertdialog', { name: 'Delete this application?' });
    expect(dialog).toHaveAccessibleDescription('This cannot be undone.');
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
  });

  it('cancels on Escape unless a deletion is already in progress', () => {
    const onCancel = vi.fn();
    const { rerender } = render(<Harness onCancel={onCancel} />);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onCancel).toHaveBeenCalledTimes(1);
    rerender(<Harness onCancel={onCancel} busy />);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('keeps Tab and Shift+Tab inside the dialog', () => {
    render(<Harness />);
    const cancel = screen.getByRole('button', { name: 'Cancel' });
    const confirm = screen.getByRole('button', { name: 'Delete application' });
    confirm.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(cancel).toHaveFocus();
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(confirm).toHaveFocus();
  });

  it('cancels when the backdrop is clicked but not when the dialog itself is clicked', () => {
    const onCancel = vi.fn();
    render(<Harness onCancel={onCancel} />);
    fireEvent.mouseDown(screen.getByRole('alertdialog'));
    expect(onCancel).not.toHaveBeenCalled();
    fireEvent.mouseDown(screen.getByRole('presentation'));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('shows a failure inside the dialog and leaves both choices available', () => {
    render(<Harness error="Could not delete this application." />);
    expect(within(screen.getByRole('alertdialog')).getByRole('alert')).toHaveTextContent('Could not delete this application.');
    expect(screen.getByRole('button', { name: 'Delete application' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeEnabled();
  });

  it('returns focus to the control that opened it', () => {
    function Page() {
      const [open, setOpen] = useState(false);
      return <><button type="button" onClick={() => setOpen(true)}>Delete</button>{open && <ConfirmDialog title="Sure?" message="m" onConfirm={() => {}} onCancel={() => setOpen(false)} />}</>;
    }
    render(<Page />);
    const opener = screen.getByRole('button', { name: 'Delete' });
    opener.focus();
    fireEvent.click(opener);
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(opener).toHaveFocus();
  });
});
