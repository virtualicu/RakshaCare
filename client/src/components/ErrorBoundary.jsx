import React from 'react';

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null, errorInfo: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true };
    }

    componentDidCatch(error, errorInfo) {
        console.error("Uncaught error:", error, errorInfo);
        this.state.error = error;
        this.state.errorInfo = errorInfo;
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="p-6 bg-red-50 border border-red-200 rounded-xl text-red-800">
                    <h2 className="text-xl font-bold mb-2">Something went wrong.</h2>
                    <div className="bg-white p-4 rounded border border-red-100 mb-4 overflow-auto max-h-60 text-xs font-mono text-left">
                        <p className="font-bold text-red-600 mb-2">
                            {this.state.error && (this.state.error.message || JSON.stringify(this.state.error, null, 2) || this.state.error.toString())}
                        </p>
                        <pre className="text-slate-500">
                            {this.state.errorInfo && this.state.errorInfo.componentStack}
                        </pre>
                    </div>
                    <details className="hidden">          </details>
                    <button
                        onClick={() => window.location.reload()}
                        className="mt-4 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
                    >
                        Reload Page
                    </button>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
