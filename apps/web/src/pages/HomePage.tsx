import { useState } from 'react';
import { can, type InsightScope, type Task } from '@daybook/domain';
import { Modal } from '@/modules/core/components/Modal';
import { translate } from '@/modules/core/i18n/i18n';
import { useCurrentDay } from '@/modules/core/hooks/use-current-day';
import { DayPanel } from '@/modules/home/components/DayPanel';
import { FirstTask } from '@/modules/home/components/FirstTask';
import { FlowPanel } from '@/modules/home/components/FlowPanel';
import { GetStarted } from '@/modules/home/components/GetStarted';
import { HomeHeader } from '@/modules/home/components/HomeHeader';
import { HomeSkeleton } from '@/modules/home/components/HomeSkeleton';
import { PacePanel } from '@/modules/home/components/PacePanel';
import { RecentActivityPanel } from '@/modules/home/components/RecentActivityPanel';
import { TeamPanel } from '@/modules/home/components/TeamPanel';
import { useHomeScope } from '@/modules/home/hooks/use-home-scope';
import { useInsights } from '@/modules/home/services/queries';
import { SafeBlock } from '@/modules/core/components/ErrorBoundary';
import { InviteForm } from '@/modules/members/components/InviteForm';
import { useTasks } from '@/modules/tasks/services/queries';
import { useTaskUi } from '@/modules/tasks/states/task-ui-store';
import { useBootstrap, type Bootstrap } from '@/modules/workspace/services/queries';

function InsightsFallback({ failed, onRetry }: { failed: boolean; onRetry: () => void }) {
  if (!failed) return ['day', 'pace', 'flow', 'team'].map(area => <div key={area} className={`panel home-${area} home-skel`} aria-hidden="true" />);
  return (
    <div className="panel home-day block-error" role="alert">
      <p className="block-error-title">{translate('home.insightsFailed')}</p>
      <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
        {translate('states.retry')}
      </button>
    </div>
  );
}

interface DashboardProps {
  insights: ReturnType<typeof useInsights>;
  bootstrap: Bootstrap;
  tasks: Task[];
  scope: InsightScope;
  onNewTask: () => void;
  onInvite?: () => void;
}

function HomeDashboard({ insights, bootstrap, tasks, scope, onNewTask, onInvite }: DashboardProps) {
  const { me, members, activity } = bootstrap;
  return (
    <div className="home-grid" aria-busy={insights.isPlaceholderData || undefined}>
      {insights.data ? (
        <>
          <SafeBlock name="home-day">
            <DayPanel insights={insights.data} scope={scope} meId={me.id} onNewTask={onNewTask} />
          </SafeBlock>
          <SafeBlock name="home-pace">
            <PacePanel pace={insights.data.pace} />
          </SafeBlock>
          <SafeBlock name="home-flow">
            <FlowPanel flow={insights.data.flow} scope={scope} meId={me.id} />
          </SafeBlock>
          <SafeBlock name="home-team">
            <TeamPanel team={insights.data.team} members={members} onInvite={onInvite} />
          </SafeBlock>
        </>
      ) : (
        <InsightsFallback failed={insights.isError} onRetry={() => void insights.refetch()} />
      )}
      <SafeBlock name="home-activity">
        <RecentActivityPanel activity={activity} members={members} tasks={tasks} meId={me.id} />
      </SafeBlock>
    </div>
  );
}

export function HomePage() {
  const { data } = useBootstrap();
  const { data: tasks } = useTasks();
  const openComposer = useTaskUi(state => state.openComposer);
  const [scope, setScope] = useHomeScope();
  const [inviteOpen, setInviteOpen] = useState(false);
  const insights = useInsights(scope);
  useCurrentDay();
  if (!data || !tasks) return <HomeSkeleton />;

  const canInvite = can(data.me.role, 'workspace:manage');
  const invite = canInvite ? () => setInviteOpen(true) : undefined;
  const newTask = () => openComposer(scope === 'me' ? { assigneeId: data.me.id } : {});

  return (
    <div className="page home">
      <HomeHeader name={data.me.name} workspace={data.workspace.name} scope={scope} onScope={setScope} onInvite={invite} onNewTask={newTask} />
      <GetStarted bootstrap={data} taskCount={tasks.length} onNewTask={newTask} onInvite={() => setInviteOpen(true)} />
      {tasks.length === 0 ? (
        <FirstTask onNewTask={newTask} />
      ) : (
        <HomeDashboard insights={insights} bootstrap={data} tasks={tasks} scope={scope} onNewTask={newTask} onInvite={invite} />
      )}
      <Modal open={inviteOpen} onClose={() => setInviteOpen(false)} title={translate('home.inviteTitle')}>
        <InviteForm />
      </Modal>
    </div>
  );
}
