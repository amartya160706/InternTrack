import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterEach } from 'vitest';

afterEach(cleanup);

// Testing Library stops waiting for an element after one second by default. On a busy machine or a small CI
// runner a page can take longer than that to appear, which fails tests that have nothing wrong with them.
configure({ asyncUtilTimeout: 4000 });

// jsdom has no layout, so it does not implement scrolling.
window.scrollTo = () => {};
