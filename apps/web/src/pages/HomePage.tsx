import { useState } from 'react';
import { can } from '@daybook/domain';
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
import { scopedTasks } from '@/modules/home/lib/insights';
import { InviteForm } from '@/modules/members/components/InviteForm';
import { useTasks } from '@/modules/tasks/services/queries';
import { useTaskUi } from '@/modules/tasks/states/task-ui-store';
import { useBootstrap } from '@/modules/workspace/services/queries';

export function HomePage() {
  const { data } = useBootstrap();
  const { data: tasks } = useTasks();
  const openComposer = useTaskUi(state => state.openComposer);
  const [scope, setScope] = useHomeScope();
  const [inviteOpen, setInviteOpen] = useState(false);
  useCurrentDay();
  if (!data || !tasks) return <HomeSkeleton />;

  const canInvite = can(data.me.role, 'workspace:manage');
  const invite = canInvite ? () => setInviteOpen(true) : undefined;
  const newTask = () => openComposer(scope === 'me' ? { assigneeId: data.me.id } : {});
  const mine = scopedTasks(tasks, scope, data.me.id);

  return (
    <div className="page home">
      <HomeHeader name={data.me.name} workspace={data.workspace.name} scope={scope} onScope={setScope} onInvite={invite} onNewTask={newTask} />
      <GetStarted bootstrap={data} taskCount={tasks.length} onNewTask={newTask} onInvite={() => setInviteOpen(true)} />
      {tasks.length === 0 ? (
        <FirstTask onNewTask={newTask} />
      ) : (
        <div className="home-grid">
          <DayPanel tasks={mine} scope={scope} meId={data.me.id} onNewTask={newTask} />
          <PacePanel tasks={mine} />
          <FlowPanel tasks={mine} scope={scope} meId={data.me.id} />
          <TeamPanel tasks={tasks} members={data.members} onInvite={invite} />
          <RecentActivityPanel activity={data.activity} members={data.members} tasks={tasks} meId={data.me.id} />
        </div>
      )}
      <Modal open={inviteOpen} onClose={() => setInviteOpen(false)} title={translate('home.inviteTitle')}>
        <InviteForm />
      </Modal>
    </div>
  );
}
