import { Component } from 'react';

// catch render errors in the children, so one broken component does not blank the whole app;
// React supports this only with a class component (getDerivedStateFromError / componentDidCatch),
// there is no hook version
//
// props
// - fallback({ error, reset })  what to show instead of the broken part
// - children
//
// give the boundary a `key` (e.g. the current page), so it resets on navigation
export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    // log the error (later: send it to the backend or an error tracker)
    console.error('[Catslock] UI error:', error, info.componentStack);
  }

  reset = () => this.setState({ error: null });

  render() {
    const { error } = this.state;
    if (error) return this.props.fallback({ error, reset: this.reset });
    return this.props.children;
  }
}