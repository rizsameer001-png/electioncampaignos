import React, { Component } from 'react';
import { AlertTriangle, RefreshCw, Home, Copy, Check, ChevronDown, ChevronUp } from 'lucide-react';

/**
 * Global Enterprise Error Boundary
 * Catches JavaScript errors anywhere in child component tree,
 * logs them, and displays a resilient fallback UI instead of crashing.
 */
export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      showDetails: false,
      copied: false
    };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    this.setState({ errorInfo });
    console.error('Captured by Application ErrorBoundary:', error, errorInfo);
    if (this.props.onError) {
      try {
        this.props.onError(error, errorInfo);
      } catch (_) {}
    }
  }

  handleReset = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      showDetails: false,
      copied: false
    });
  };

  handleReload = () => {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  handleGoHome = () => {
    if (typeof window !== 'undefined') {
      try {
        sessionStorage.setItem('campaign_os_active_view', 'public-landing');
      } catch (_) {}
      window.location.href = '/';
    }
  };

  handleCopyDetails = () => {
    const details = [
      `Error: ${this.state.error?.message || this.state.error?.toString() || 'Unknown Error'}`,
      `Stack: ${this.state.error?.stack || 'No stack trace'}`,
      `Component Stack: ${this.state.errorInfo?.componentStack || 'No component stack'}`
    ].join('\n\n');

    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(details).then(() => {
        this.setState({ copied: true });
        setTimeout(() => this.setState({ copied: false }), 2000);
      }).catch(() => {});
    }
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      const errorMessage = this.state.error?.message || (typeof this.state.error === 'string' ? this.state.error : 'An unexpected exception occurred');

      return (
        <div className="min-h-screen bg-slate-900 text-slate-100 flex items-center justify-center p-4">
          <div className="max-w-2xl w-full bg-slate-800 border border-slate-700 rounded-2xl p-8 shadow-2xl">
            <div className="flex items-center space-x-4 mb-6">
              <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0">
                <AlertTriangle className="w-7 h-7" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white tracking-tight">Campaign OS Runtime Guard</h1>
                <p className="text-sm text-slate-400 mt-1">An unexpected error occurred while displaying this module.</p>
              </div>
            </div>

            <div className="p-4 bg-slate-900/80 border border-slate-700/60 rounded-xl mb-6 text-sm text-slate-300 font-mono break-all leading-relaxed">
              <span className="text-rose-400 font-semibold">Error: </span>
              {errorMessage}
            </div>

            <div className="flex flex-wrap items-center gap-3 mb-6">
              <button
                type="button"
                onClick={this.handleReset}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-medium text-sm transition-all shadow-md shadow-blue-600/20 flex items-center space-x-2"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Try Recovering View</span>
              </button>

              <button
                type="button"
                onClick={this.handleReload}
                className="px-5 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-white font-medium text-sm transition-all flex items-center space-x-2"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Reload Application</span>
              </button>

              <button
                type="button"
                onClick={this.handleGoHome}
                className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 font-medium text-sm transition-all flex items-center space-x-2"
              >
                <Home className="w-4 h-4" />
                <span>Return to Home</span>
              </button>
            </div>

            <div className="border-t border-slate-700/80 pt-4">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => this.setState(prev => ({ showDetails: !prev.showDetails }))}
                  className="text-xs font-semibold uppercase tracking-wider text-slate-400 hover:text-slate-200 flex items-center space-x-1.5 transition-colors"
                >
                  <span>Technical Diagnostics</span>
                  {this.state.showDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>

                {this.state.showDetails && (
                  <button
                    type="button"
                    onClick={this.handleCopyDetails}
                    className="text-xs text-blue-400 hover:text-blue-300 flex items-center space-x-1 transition-colors"
                  >
                    {this.state.copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Diagnostics</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {this.state.showDetails && (
                <div className="mt-3 p-4 bg-slate-950 border border-slate-800 rounded-xl max-h-60 overflow-y-auto text-xs font-mono text-slate-400 space-y-2">
                  <div>
                    <div className="text-slate-200 font-semibold mb-1">Stack Trace:</div>
                    <pre className="whitespace-pre-wrap leading-relaxed">{this.state.error?.stack || 'No stack trace available'}</pre>
                  </div>
                  {this.state.errorInfo?.componentStack && (
                    <div className="pt-2 border-t border-slate-800">
                      <div className="text-slate-200 font-semibold mb-1">Component Stack:</div>
                      <pre className="whitespace-pre-wrap leading-relaxed">{this.state.errorInfo.componentStack}</pre>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
