import React from 'react';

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
    return {
      hasError: true,
      message: error?.message || 'An unexpected application error occurred.',
    };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F6F7F5] p-6 text-[#131A16] dark:bg-[#0B110E] dark:text-[#EAF0EC]">
          <div className="max-w-md rounded-2xl border border-[#E2E6E1] bg-white p-6 text-center dark:border-[#1F2B25] dark:bg-[#131B17]">
            <h1 className="font-display text-xl font-bold">حفظني — Something went wrong</h1>
            <p className="mt-2 text-sm text-[#4B554E] dark:text-[#98A69D]">
              Your local Quran study data remains safe on this device. Reload the page to continue.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex min-h-[44px] items-center rounded-xl bg-[#0B5D45] px-5 text-sm font-semibold text-white hover:bg-[#084734] dark:bg-[#22A87E] dark:text-[#07110D]"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
