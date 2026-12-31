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
          <div className="error-boundary-something-went-wrong-card">
            <div className="error-boundary-icon-box">
              !
            </div>
            <h1 className="error-boundary-something-went-wrong-title">Something went wrong</h1>
            <p className="text-medium-secondary">
              {this.state.error?.message || 'An unexpected UI error occurred.'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="error-boundary-reload-application-button"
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
