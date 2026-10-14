import { Component } from 'react';

/** Catches render errors so one broken view doesn't blank the whole app. */
export class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('UI error', error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="state state--error" role="alert" style={{ minHeight: '60vh', justifyContent: 'center' }}>
        <p className="state__title">Something went wrong on this page</p>
        <p>Please reload the page. If the problem continues, contact the academy.</p>
        <div className="row" style={{ marginTop: 12, justifyContent: 'center' }}>
          <button type="button" className="btn btn--primary" onClick={() => window.location.reload()}>Reload</button>
          <a className="btn btn--outline" href="/">Go to home</a>
        </div>
      </div>
    );
  }
}
