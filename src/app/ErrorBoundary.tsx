'use client'

import React from 'react'

interface ErrorBoundaryProps {
  children: React.ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  override componentDidCatch(): void {
    // Do not log client request content
  }

  private handleReset = () => {
    this.setState({ hasError: false })
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="briefready-workspace flex min-h-[100svh] items-center justify-center px-6 py-16"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#111314]/20 bg-white p-8">
            <h1 className="text-2xl font-bold tracking-tight text-[#111314]">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm text-[#111314]/75">
              Your workspace hit an unexpected display error. Reset to start fresh.
            </p>
            <button
              type="button"
              onClick={this.handleReset}
              className="ws-btn-sweep mt-6 inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-full border-2 border-[#111314] px-6 py-2.5 text-sm font-semibold text-[#111314]"
            >
              Reset workspace
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
