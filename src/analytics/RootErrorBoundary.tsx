import { Component, type ReactNode } from 'react';
import { recordError } from './client';

type Props = { children: ReactNode };
type State = { failed: boolean };

export class RootErrorBoundary extends Component<Props, State> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    void recordError(error.message || 'render-error', error.stack);
  }

  render() {
    return this.props.children;
  }
}
