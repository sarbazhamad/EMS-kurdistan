import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class FirestoreErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Unexpected database error',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div dir="rtl" className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
          <div className="max-w-md w-full rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-xs space-y-3">
            <h2 className="text-lg font-bold text-slate-900">
              کێشەیەک لە پەیوەندی بە بنکەی داتاوە ڕوویدا
            </h2>
            <p className="text-sm text-slate-600">
              تکایە پەڕەکە نوێ بکەرەوە و دووبارە هەوڵبدەرەوە.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#0f1e38] px-5 py-2 text-sm font-bold text-white cursor-pointer"
            >
              نوێکردنەوەی پەڕە
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
