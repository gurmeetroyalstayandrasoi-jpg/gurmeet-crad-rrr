import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Component, ErrorInfo, ReactNode } from 'react';
import { RoyalCrest } from './RoyalCrest';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
  isQuotaError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
    isQuotaError: false,
  };

  public static getDerivedStateFromError(error: Error): State {
    const raw = error?.message || 'An unexpected error occurred.';
    let readable = raw;
    let isQuotaError = raw.toLowerCase().includes('quota exceeded');

    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.error === 'string') {
        readable = `${parsed.error}${parsed.path ? ` (Path: ${parsed.path})` : ''}`;
        if (parsed.error.toLowerCase().includes('quota exceeded')) {
          isQuotaError = true;
        }
      }
    } catch {
      // Not a JSON-encoded FirestoreErrorInfo
    }

    return {
      hasError: true,
      errorMessage: readable,
      isQuotaError,
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('Application ErrorBoundary caught error:', error, errorInfo);
  }

  public render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen bg-[#0A0A0A] text-[#F8F5EE] flex items-center justify-center p-6">
        <div className="royal-card max-w-lg w-full rounded-2xl p-8 text-center space-y-5">
          <div className="flex justify-center">
            <RoyalCrest className="w-14 h-14" />
          </div>

          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-amber-400 text-xs font-semibold">
              <AlertTriangle className="w-4 h-4" />
              Application Recovery
            </div>
            <h1 className="font-royal text-2xl font-bold text-gold-gradient">
              Gurmeet Royal Stay &amp; Rasoi
            </h1>
            <p className="text-sm text-[#F8F5EE]/80 leading-relaxed">
              {this.state.isQuotaError
                ? 'Firebase Firestore daily free-tier quota was exceeded. Quota resets daily at midnight Pacific.'
                : 'A cloud sync or permission error occurred while communicating with Firebase.'}
            </p>
          </div>

          <div className="rounded-xl bg-[#0D0D0D] border border-red-500/30 p-3.5 text-left text-xs font-mono text-red-200 break-words">
            {this.state.errorMessage}
          </div>

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-gold-gradient text-[#0A0A0A] cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            Reload Portal
          </button>
        </div>
      </div>
    );
  }
}
