import React, { Component, lazy, Suspense, type ReactNode } from 'react';

const LazyErrorView = lazy(() =>
  import('./ErrorView').then((m) => ({ default: m.ErrorView })),
);

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class GlobalErrorBoundary extends Component<Props, State> {
  public override state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public override componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    console.error('[GlobalErrorBoundary caught rendering exception]:', error, errorInfo);
  }

  private handleReset = (): void => {
    this.setState({ hasError: false, error: null });
  };

  public override render(): ReactNode {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="flex min-h-screen w-full items-center justify-center bg-paper/60 p-4">
          <div className="w-full max-w-2xl">
            <Suspense
              fallback={
                <div className="rounded-2xl border border-hairline bg-[#0d0f14] p-8 text-center text-sm text-zinc-300">
                  Something went wrong. Please reload the page.
                </div>
              }
            >
              <LazyErrorView
                status={500}
                error={this.state.error}
                onRetry={this.handleReset}
                backUrl="/"
                backLabel="Return Home"
              />
            </Suspense>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

