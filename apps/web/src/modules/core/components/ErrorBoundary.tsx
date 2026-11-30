import { Component, type ErrorInfo, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Icon } from './Icon';
import { EmptyState } from './EmptyState';
import { translate } from '@/modules/core/i18n/i18n';
import { reportError } from '@/modules/core/services/report-error';

type Variant = 'page' | 'block';

interface BoundaryProps {
  children: ReactNode;
  name: string;
  variant?: Variant;
  fallback?: (retry: () => void) => ReactNode;
}

interface InnerProps extends BoundaryProps {
  onReset: () => void;
}

interface State {
  failed: boolean;
}

function PageFallback({ retry }: { retry: () => void }) {
  return (
    <div role="alert">
      <EmptyState
        icon="cloud-off"
        title={translate('states.errorTitle')}
        text={translate('states.errorText')}
        action={
          <button className="btn btn-secondary" type="button" onClick={retry}>
            {translate('states.retry')}
          </button>
        }
      />
    </div>
  );
}

function BlockFallback({ retry }: { retry: () => void }) {
  return (
    <div className="block-error" role="alert">
      <Icon name="triangle-alert" size={16} />
      <div className="grow">
        <p className="block-error-title">{translate('errors.blockTitle')}</p>
        <p className="block-error-text">{translate('errors.blockText')}</p>
      </div>
      <button className="btn btn-secondary btn-sm" type="button" onClick={retry}>
        {translate('states.retry')}
      </button>
    </div>
  );
}

class Boundary extends Component<InnerProps, State> {
  override state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    reportError(error, { boundary: this.props.name, componentStack: info.componentStack });
  }

  private retry = () => {
    this.props.onReset();
    this.setState({ failed: false });
  };

  override render(): ReactNode {
    if (!this.state.failed) return this.props.children;
    if (this.props.fallback) return this.props.fallback(this.retry);
    return this.props.variant === 'block' ? <BlockFallback retry={this.retry} /> : <PageFallback retry={this.retry} />;
  }
}

export function ErrorBoundary(props: BoundaryProps) {
  const client = useQueryClient();
  return <Boundary {...props} onReset={() => void client.refetchQueries({ type: 'active' })} />;
}

export function SafeBlock({ name, children }: { name: string; children: ReactNode }) {
  return (
    <ErrorBoundary name={name} variant="block">
      {children}
    </ErrorBoundary>
  );
}
