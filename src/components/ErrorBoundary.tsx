import { Component, type ReactNode } from 'react';

/** Keeps one broken screen from taking down the whole app; offers a retry. */
export class ErrorBoundary extends Component<{ children: ReactNode; name: string }, { err: Error | null }> {
  state = { err: null as Error | null };
  static getDerivedStateFromError(err: Error) { return { err }; }
  componentDidCatch(err: Error) { console.error(`[AUFish] ${this.props.name}`, err); }
  render() {
    if (!this.state.err) return this.props.children;
    return (
      <div className="card">
        <h2>Bu bölüm yüklenemedi</h2>
        <p className="muted small">{this.state.err.message}</p>
        <button className="btn" onClick={() => this.setState({ err: null })}>Tekrar dene</button>
      </div>
    );
  }
}
