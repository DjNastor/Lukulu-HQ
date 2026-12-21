import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let displayMsg = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(displayMsg) as { error?: string; operationType?: string; path?: string | null };
      if (parsed?.error) {
        displayMsg = `${parsed.error}${parsed.path ? ` (${parsed.operationType || 'op'} on ${parsed.path})` : ''}`;
      }
    } catch {
      // Non-JSON error message
    }
    return { hasError: true, message: displayMsg };
  }

  componentDidCatch(error: Error) {
    console.error('Lukulu HQ ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#120d0a] px-6 text-center text-[#f4eae0]">
          <AlertTriangle className="h-10 w-10 text-[#e8863c]" />
          <h1 className="font-display text-lg font-bold tracking-wider">WORKSPACE ERROR</h1>
          <p className="max-w-md text-xs text-[#d6c2ae]">{this.state.message}</p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, message: '' })}
            className="inline-flex items-center gap-2 rounded-xl border border-[#c87a32]/50 bg-[#c87a32]/20 px-4 py-2 text-xs font-semibold text-[#f2aa6b] transition hover:bg-[#c87a32]/30"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Reload View
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
