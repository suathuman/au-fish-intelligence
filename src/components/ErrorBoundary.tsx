import { Component, type ReactNode } from 'react';
import { useI18n } from '../i18n';

function Fallback({ msg, retry }: { msg: string; retry: () => void }) {
  const { t } = useI18n();
  return (
    <div className="card">
      <h2>{t('err.section')}</h2>
      <p className="muted small">{msg}</p>
      <button className="btn" onClick={retry}>{t('err.retry')}</button>
    </div>
  );
}

/** Keeps one broken screen from taking down the whole app; offers a retry. */
export class ErrorBoundary extends Component<{ children: ReactNode; name: string }, { err: Error | null }> {
  state = { err: null as Error | null };
  static getDerivedStateFromError(err: Error) { return { err }; }
  componentDidCatch(err: Error) { console.error(`[AUFish] ${this.props.name}`, err); }
  render() {
    return this.state.err ? <Fallback msg={this.state.err.message} retry={() => this.setState({ err: null })} /> : this.props.children;
  }
}
