import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import useDocumentTitle from './useDocumentTitle.js';

function Page({ title }) {
  useDocumentTitle(title);
  return null;
}

describe('useDocumentTitle', () => {
  it('prefixes the page title and follows changes', () => {
    const { rerender } = render(<Page title="Dashboard" />);
    expect(document.title).toBe('Dashboard · InternTrack');
    rerender(<Page title="Applications" />);
    expect(document.title).toBe('Applications · InternTrack');
  });

  it('falls back to the product name', () => {
    render(<Page />);
    expect(document.title).toBe('InternTrack');
  });
});
