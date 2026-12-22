import { Component } from 'react';

/** Catches rendering errors so a bug in one component shows a message instead of a blank page. */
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
    return (
      <main className="page-content">
        <section className="surface-card empty-state" role="alert">
          <h1>Something went wrong</h1>
          <p>The page hit an unexpected problem. Reloading usually fixes it, and your saved applications are not affected.</p>
          <button className="button button-primary" type="button" onClick={() => window.location.reload()}>Reload the page</button>
        </section>
      </main>
    );
  }
}
