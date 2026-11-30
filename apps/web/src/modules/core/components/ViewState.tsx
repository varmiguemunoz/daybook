import { useEffect, useState, type ReactElement } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useT } from '@/modules/core/i18n/i18n';
import { EmptyState } from './EmptyState';

const SKELETON_DELAY_MS = 150;

export type SkeletonVariant = 'list' | 'board' | 'table' | 'calendar' | 'feed' | 'page';

function useDelayedVisible(delay: number): boolean {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), delay);
    return () => clearTimeout(timer);
  }, [delay]);

  return visible;
}

function Bar({ width, height = 12 }: { width: string | number; height?: number }) {
  return <span className="skel" style={{ width, height }} />;
}

function ListSkeleton() {
  return (
    <div className="vskel vskel-list">
      {Array.from({ length: 8 }, (_, index) => (
        <div key={index} className="vskel-row">
          <Bar width={16} height={16} />
          <Bar width={44} height={10} />
          <Bar width={`${38 + ((index * 17) % 30)}%`} />
          <span className="sp" />
          <Bar width={84} />
          <Bar width={96} />
          <Bar width={64} />
        </div>
      ))}
    </div>
  );
}

function BoardSkeleton() {
  return (
    <div className="vskel vskel-board">
      {[3, 4, 2, 1].map((cards, column) => (
        <div key={column} className="vskel-col">
          <Bar width="45%" />
          {Array.from({ length: cards }, (_, index) => (
            <div key={index} className="vskel-card">
              <Bar width={56} height={16} />
              <Bar width="88%" />
              <Bar width="60%" height={10} />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function CalendarSkeleton() {
  return (
    <div className="vskel vskel-cal">
      {Array.from({ length: 35 }, (_, index) => (
        <div key={index} className="vskel-day">
          <Bar width={18} height={14} />
          {index % 4 === 1 && <Bar width="80%" height={16} />}
        </div>
      ))}
    </div>
  );
}

function FeedSkeleton() {
  return (
    <div className="vskel vskel-feed">
      {Array.from({ length: 7 }, (_, index) => (
        <div key={index} className="vskel-entry">
          <Bar width={40} height={14} />
          <Bar width={22} height={22} />
          <Bar width={`${44 + ((index * 13) % 36)}%`} />
        </div>
      ))}
    </div>
  );
}

function PageSkeleton() {
  return (
    <div className="vskel vskel-page">
      <Bar width={260} height={30} />
      <Bar width={360} height={12} />
      <div className="vskel-blocks">
        <span className="skel" />
        <span className="skel" />
        <span className="skel" />
      </div>
    </div>
  );
}

const VARIANTS: Record<SkeletonVariant, () => ReactElement> = {
  list: ListSkeleton,
  table: ListSkeleton,
  board: BoardSkeleton,
  calendar: CalendarSkeleton,
  feed: FeedSkeleton,
  page: PageSkeleton,
};

/** A placeholder shaped like the view it stands in for. It waits 150ms so fast loads never flash. */
export function ViewSkeleton({ variant }: { variant: SkeletonVariant }) {
  const t = useT();
  const visible = useDelayedVisible(SKELETON_DELAY_MS);
  const Shape = VARIANTS[variant];

  return (
    <div role="status" aria-busy="true" aria-label={t('states.loading')}>
      {visible && <Shape />}
    </div>
  );
}

export function ErrorState({ onRetry }: { onRetry?: () => void }) {
  const t = useT();
  const client = useQueryClient();
  const retry = onRetry ?? (() => void client.refetchQueries({ type: 'active' }));

  return (
    <div role="alert">
      <EmptyState
        icon="cloud-off"
        title={t('states.errorTitle')}
        text={t('states.errorText')}
        action={
          <button className="btn btn-secondary" type="button" onClick={retry}>
            {t('states.retry')}
          </button>
        }
      />
    </div>
  );
}
