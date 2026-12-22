import { Component } from 'react';
import EmptyState from './EmptyState.jsx';

/**
 * Catches rendering errors so a bug in one component shows a message instead of a blank page.
 * Both ways out load the page afresh on purpose: after a crash that is the safest way on.
 * `standalone` is for the boundary around the whole app, where no page frame is left to hold the message.
 */
export default class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    console.error('Unhandled interface error:', error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    const message = (
      <section className="card">
        <EmptyState
          title="Something went wrong"
          level="h1"
          role="alert"
          actions={<>
            <button className="button button-primary" type="button" onClick={() => window.location.reload()}>Reload the page</button>
            <a className="button button-secondary" href="/dashboard">Go to your dashboard</a>
          </>}
        >
          The page hit an unexpected problem. Reloading usually fixes it, and your saved applications are not affected.
        </EmptyState>
      </section>
    );
    return this.props.standalone ? <main className="page page-standalone">{message}</main> : message;
  }
}
