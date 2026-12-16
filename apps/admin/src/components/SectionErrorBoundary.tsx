import { Component, type ReactNode } from 'react';
import { ErrorNote } from './ui';

interface SectionErrorBoundaryProps {
  title: string;
  children: ReactNode;
}

interface SectionErrorBoundaryState {
  hasError: boolean;
}

export default class SectionErrorBoundary extends Component<
  SectionErrorBoundaryProps,
  SectionErrorBoundaryState
> {
  state: SectionErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): SectionErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <ErrorNote onRetry={() => this.setState({ hasError: false })}>
          Could not load the {this.props.title} section.
        </ErrorNote>
      );
    }

    return this.props.children;
  }
}
