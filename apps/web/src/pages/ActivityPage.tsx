import { useState } from 'react';
import type { Activity } from '@daybook/domain';
import { announce } from '@/modules/core/components/Announcer';
import { EmptyState } from '@/modules/core/components/EmptyState';
import { PageHeader } from '@/modules/core/components/PageHeader';
import { ErrorState, ViewSkeleton } from '@/modules/core/components/ViewState';
import { translate } from '@/modules/core/i18n/i18n';
import { ActivityFeedBody } from '@/modules/activity/components/ActivityFeedBody';
import { ActivityFilters } from '@/modules/activity/components/ActivityFilters';
import { LoadMore } from '@/modules/activity/components/LoadMore';
import { useActivityFeed, type ActivityFilter } from '@/modules/activity/services/queries';
import { useMembers } from '@/modules/members/services/queries';
import { useTasks } from '@/modules/tasks/services/queries';
import { useBootstrap } from '@/modules/workspace/services/queries';

const ALL: ActivityFilter = { kind: 'all', actorId: null };

function EmptyFeed({ filtered }: { filtered: boolean }) {
  return filtered ? (
    <EmptyState icon="filter-x" title={translate('activity.emptyFilteredTitle')} text={translate('activity.emptyFilteredText')} />
  ) : (
    <EmptyState icon="activity" title={translate('activity.emptyTitle')} text={translate('activity.emptyText')} />
  );
}

function MoreSkeleton() {
  return (
    <div className="feed-skel" aria-hidden="true">
      {[70, 55, 62].map(width => (
        <div key={width} className="feed-skel-row">
          <span className="skel skel-circle" />
          <span className="skel skel-line" style={{ width: `${width}%` }} />
        </div>
      ))}
    </div>
  );
}

type Feed = ReturnType<typeof useActivityFeed>;

function useLoadMore(feed: Feed) {
  return () => {
    if (!feed.hasNextPage || feed.isFetchingNextPage) return;
    feed.fetchNextPage({ cancelRefetch: false }).then(result => {
      const count = result.data?.pages.at(-1)?.items.length ?? 0;
      if (count) announce(translate('activity.loaded', { count }));
    });
  };
}

function FeedList({ feed, activity }: { feed: Feed; activity: Activity[] }) {
  const { data: members = [] } = useMembers();
  const { data: tasks = [] } = useTasks();
  const { data: bootstrap } = useBootstrap();
  const loadMore = useLoadMore(feed);
  const busy = feed.isFetchingNextPage || feed.isPlaceholderData;

  return (
    <div className={feed.isPlaceholderData ? 'feed-stale' : undefined} aria-busy={busy}>
      <p className="feed-keys" aria-hidden="true">
        {translate('activity.keysHint')}
      </p>
      <ActivityFeedBody activity={activity} members={members} tasks={tasks} meId={bootstrap?.me.id} />
      {feed.isFetchingNextPage && <MoreSkeleton />}
      <LoadMore hasMore={feed.hasNextPage} loading={feed.isFetchingNextPage} onLoad={loadMore} />
    </div>
  );
}

export function ActivityPage() {
  const [filter, setFilter] = useState<ActivityFilter>(ALL);
  const feed = useActivityFeed(filter);
  const { data: members = [] } = useMembers();
  const activity = feed.data?.pages.flatMap(page => page.items) ?? [];
  const filtered = filter.kind !== 'all' || filter.actorId !== null;

  return (
    <div className="page feed-page">
      <PageHeader title={translate('activity.title')} subtitle={translate('activity.subtitle')} />
      <ActivityFilters filter={filter} members={members} onChange={setFilter} />
      {feed.isPending && <ViewSkeleton variant="feed" />}
      {feed.isError && <ErrorState />}
      {feed.isSuccess && activity.length === 0 && <EmptyFeed filtered={filtered} />}
      {activity.length > 0 && <FeedList feed={feed} activity={activity} />}
    </div>
  );
}
