import { Component } from 'react'

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-boundary-something-went-wrong-row">
          <div className="stack-md card-p-6 full-width text-center max-w-112">
            <div className="row text-xl rounded-full text-semibold bg-danger-50 error-boundary-icon-box">
              !
            </div>
            <h1 className="text-xl text-semibold text-strong-2">Something went wrong</h1>
            <p className="text-body text-secondary">
              {this.state.error?.message || 'An unexpected UI error occurred.'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn btn-primary btn-md"
            >
              Reload Application
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
