import { useEffect, useRef } from 'react';
import { translate } from '@/modules/core/i18n/i18n';

interface Props {
  hasMore: boolean;
  loading: boolean;
  onLoad: () => void;
}

export function LoadMore({ hasMore, loading, onLoad }: Props) {
  const sentinel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = sentinel.current;
    if (!node || !hasMore || loading) return;
    const observer = new IntersectionObserver(([entry]) => entry?.isIntersecting && onLoad(), { rootMargin: '480px 0px' });
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, loading, onLoad]);

  if (!hasMore) return <p className="feed-end">{translate('activity.end')}</p>;

  return (
    <div ref={sentinel} className="feed-more">
      <button type="button" className="btn btn-secondary btn-sm" onClick={onLoad} disabled={loading} aria-busy={loading}>
        {loading ? translate('activity.loadingMore') : translate('activity.loadMore')}
      </button>
    </div>
  );
}
