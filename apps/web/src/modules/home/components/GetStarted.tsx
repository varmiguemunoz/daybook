import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { can } from '@daybook/domain';
import { Icon } from '../../core/components/Icon';
import { useNoteIndex } from '../../notes/services/queries';
import type { Bootstrap } from '../../workspace/services/queries';
import { translate } from '@/modules/core/i18n/i18n';

interface Step {
  id: string;
  title: string;
  text: string;
  done: boolean;
  action: string;
  onAction: () => void;
}

interface GetStartedProps {
  bootstrap: Bootstrap;
  taskCount: number;
  onNewTask: () => void;
  onInvite: () => void;
}

// Per person and workspace, so hiding it in one organization keeps it in the next one.
function useHidden(key: string) {
  const [hidden, setHidden] = useState(() => {
    try {
      return localStorage.getItem(key) === '1';
    } catch {
      return false;
    }
  });

  function hide() {
    setHidden(true);
    try {
      localStorage.setItem(key, '1');
    } catch {
      // Storage can be blocked; the list stays hidden for this visit.
    }
  }

  return { hidden, hide };
}

function useSteps({ bootstrap, taskCount, onNewTask, onInvite }: GetStartedProps): Step[] | null {
  const navigate = useNavigate();
  const { data: notes } = useNoteIndex();
  if (!notes) return null;

  const { workspace, me, members } = bootstrap;
  const steps: Step[] = [
    {
      id: 'task',
      title: translate('home.stepTask'),
      text: translate('home.stepTaskText'),
      done: taskCount > 0,
      action: translate('home.newTask'),
      onAction: onNewTask,
    },
    {
      id: 'note',
      title: translate('home.stepNote'),
      text: translate('home.stepNoteText'),
      done: notes.length > 0,
      action: translate('home.stepNoteAction'),
      onAction: () => navigate('/notes'),
    },
  ];
  if (can(me.role, 'workspace:manage')) {
    const active = members.filter(member => member.status === 'active').length;
    steps.push({
      id: 'invite',
      title: translate('home.stepInvite'),
      text: translate('home.stepInviteText', { name: workspace.name }),
      done: active > 1,
      action: translate('home.invite'),
      onAction: onInvite,
    });
  }
  return steps;
}

function StepRow({ step }: { step: Step }) {
  return (
    <li className={`gs-step ${step.done ? 'done' : ''}`.trim()}>
      <span className="gs-mark">
        <Icon name={step.done ? 'circle-check' : 'circle'} size={16} />
      </span>
      <span className="gs-copy">
        <span className="gs-title">{step.title}</span>
        <span className="gs-text">{step.text}</span>
      </span>
      {step.done ? (
        <span className="gs-state">{translate('home.setupDone')}</span>
      ) : (
        <button className="btn btn-secondary btn-sm" type="button" onClick={step.onAction}>
          {step.action}
        </button>
      )}
    </li>
  );
}

export function GetStarted(props: GetStartedProps) {
  const { workspace, me } = props.bootstrap;
  const { hidden, hide } = useHidden(`daybook-get-started-hidden:v1:${workspace.id}:${me.id}`);
  const steps = useSteps(props);
  const done = steps?.filter(step => step.done).length ?? 0;
  if (hidden || !steps || done === steps.length) return null;

  return (
    <section className="panel get-started" aria-labelledby="h-get-started">
      <div className="panel-h">
        <h2 id="h-get-started">{translate('home.setupTitle', { name: workspace.name })}</h2>
        <span className="gs-count">
          {translate('home.setupCount', { done, total: steps.length })}
        </span>
        <div className="acts">
          <button className="ibtn ibtn-sm" type="button" data-tip={translate('home.setupHide')} aria-label={translate('home.setupHide')} onClick={hide}>
            <Icon name="x" size={15} />
          </button>
        </div>
      </div>
      <ol className="gs-list">
        {steps.map(step => (
          <StepRow key={step.id} step={step} />
        ))}
      </ol>
    </section>
  );
}
