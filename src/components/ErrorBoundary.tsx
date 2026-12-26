import { Component, type ErrorInfo, type ReactNode } from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('UI ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#07050F] text-white flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#121020] border border-[#FF416C]/40 rounded-2xl p-6 space-y-4 shadow-[0_0_40px_rgba(255,65,108,0.18)]">
            <h1 className="font-display text-xl font-bold text-white">Произошла ошибка интерфейса</h1>
            <p className="text-sm text-[#B9B5CC] break-words">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="neon-btn-primary px-5 py-2.5 text-sm font-semibold rounded-lg"
            >
              Перезагрузить страницу
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
