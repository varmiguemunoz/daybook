import { useEffect } from 'react';
import { isRouteErrorResponse, useRouteError } from 'react-router-dom';
import { Icon } from '@/modules/core/components/Icon';
import { translate } from '@/modules/core/i18n/i18n';
import { reportError } from '@/modules/core/services/report-error';

function describe(error: unknown): string {
  if (isRouteErrorResponse(error)) return `${error.status} ${error.statusText}`;
  return error instanceof Error ? error.message : String(error);
}

export function RouteError() {
  const error = useRouteError();

  useEffect(() => {
    reportError(error, { boundary: 'route' });
  }, [error]);

  return (
    <main className="route-error sky" role="alert">
      <div className="route-error-card">
        <span className="route-error-glyph">
          <Icon name="triangle-alert" size={22} />
        </span>
        <h1 className="display">{translate('errors.pageTitle')}</h1>
        <p>{translate('errors.pageText')}</p>
        <div className="route-error-actions">
          <button className="btn btn-primary" type="button" onClick={() => window.location.reload()}>
            <Icon name="rotate-ccw" size={14} />
            {translate('errors.reload')}
          </button>
          <a className="btn btn-secondary" href="/">
            <Icon name="house" size={14} />
            {translate('errors.home')}
          </a>
        </div>
        <details className="route-error-details">
          <summary>{translate('errors.details')}</summary>
          <code>{describe(error)}</code>
        </details>
      </div>
    </main>
  );
}
