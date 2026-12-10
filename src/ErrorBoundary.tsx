import React from 'react'

type State = { failed: boolean }
export class ErrorBoundary extends React.Component<React.PropsWithChildren<{ fallback?: React.ReactNode }>, State> {
  state: State = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(error: Error) { console.error('ORBIT UI error:', error) }
  render() {
    if (this.state.failed) return this.props.fallback ?? <main className="fatal-error"><b>Ilova vaqtincha to‘xtadi</b><span>Sahifani qayta oching. Muammo davom etsa, internetni tekshiring.</span><button onClick={() => location.reload()}>Qayta yuklash</button></main>
    return this.props.children
  }
}

