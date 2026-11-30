import { Component, type ErrorInfo, type ReactNode } from 'react';
import { EmptyState } from './EmptyState';
import { translate } from '@/modules/core/i18n/i18n';

interface Props {
  children: ReactNode;
}

interface State {
  failed: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  override state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('UI error', error, info);
  }

  override render(): ReactNode {
    if (!this.state.failed) return this.props.children;

    return (
      <div role="alert">
        <EmptyState
          icon="cloud-off"
          title={translate('states.errorTitle')}
          text={translate('states.errorText')}
          action={
            <button className="btn btn-secondary" type="button" onClick={() => this.setState({ failed: false })}>
              {translate('states.retry')}
            </button>
          }
        />
      </div>
    );
  }
}
