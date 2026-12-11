import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error('UI ErrorBoundary caught an error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="wrap narrow center">
          <div className="card">
            <h1>Something went wrong</h1>
            <p>An unexpected error occurred while displaying this page.</p>
            <button
              type="button"
              className="btn"
              onClick={() => {
                this.setState({ hasError: false });
                window.location.assign('/');
              }}
            >
              Return to home
            </button>
          </div>
        </main>
      );
    }
    return this.props.children;
  }
}
